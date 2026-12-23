// VibeHackCheck scan API — standalone Node service for Railway.
// Benign, consent-gated checks only. No exploitation, no brute force,
// no auth attempts, secret values are never returned.
const http = require('http');
const dns = require('dns').promises;
const net = require('net');

const PORT = process.env.PORT || 8080;
const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN || ''; // e.g. https://vibehackcheck.vercel.app
const MAX_BODY = 512 * 1024;
const FETCH_TIMEOUT_MS = 8000;
const RATE_LIMIT = 10; // scans per IP per window
const RATE_WINDOW_MS = 10 * 60 * 1000;
const rateMap = new Map();

// ---------- SSRF guard ----------
function isPrivateIP(ip) {
  if (net.isIPv4(ip)) {
    const p = ip.split('.').map(Number);
    if (p[0] === 10 || p[0] === 127 || p[0] === 0) return true;
    if (p[0] === 172 && p[1] >= 16 && p[1] <= 31) return true;
    if (p[0] === 192 && p[1] === 168) return true;
    if (p[0] === 169 && p[1] === 254) return true; // link-local incl. cloud metadata
    if (p[0] === 100 && p[1] >= 64 && p[1] <= 127) return true; // CGNAT
    if (p[0] >= 224) return true; // multicast/reserved
    if (p[0] === 192 && p[1] === 0) return true;
    if (p[0] === 198 && (p[1] === 18 || p[1] === 19)) return true;
    return false;
  }
  if (net.isIPv6(ip)) {
    const s = ip.toLowerCase();
    if (s === '::1' || s === '::') return true;
    if (s.startsWith('fe8') || s.startsWith('fe9') || s.startsWith('fea') || s.startsWith('feb')) return true; // link-local
    if (s.startsWith('fc') || s.startsWith('fd')) return true; // unique local
    if (s.startsWith('::ffff:')) return isPrivateIP(s.slice(7)); // v4-mapped
    if (s.startsWith('ff')) return true; // multicast
    return false;
  }
  return true; // unparseable = block
}

async function assertPublicURL(raw) {
  let u;
  try { u = new URL(raw); } catch { throw new Error('Invalid URL'); }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') throw new Error('Only http/https URLs allowed');
  if (u.username || u.password) throw new Error('URLs with credentials not allowed');
  const host = u.hostname.toLowerCase();
  if (host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) throw new Error('Blocked host');
  if (net.isIP(host)) {
    if (isPrivateIP(host)) throw new Error('Blocked: private/reserved IP');
    return u;
  }
  let records;
  try { records = await dns.lookup(host, { all: true }); }
  catch { throw new Error('Could not resolve host'); }
  if (!records.length) throw new Error('Could not resolve host');
  for (const r of records) {
    if (isPrivateIP(r.address)) throw new Error('Blocked: host resolves to private/reserved IP');
  }
  return u;
}

// Fetch with redirect re-validation, timeout, size cap.
async function safeFetch(rawUrl, maxRedirects = 3) {
  let current = rawUrl;
  for (let i = 0; i <= maxRedirects; i++) {
    const u = await assertPublicURL(current);
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS);
    let res;
    try {
      res = await fetch(u, {
        redirect: 'manual',
        signal: ctrl.signal,
        headers: { 'User-Agent': 'VibeHackCheck/1.0 (+consent-gated security scan)', Accept: 'text/html,*/*' },
      });
    } finally { clearTimeout(timer); }
    if ([301, 302, 303, 307, 308].includes(res.status)) {
      const loc = res.headers.get('location');
      if (!loc) return { res, finalUrl: u.toString(), body: '' };
      current = new URL(loc, u).toString();
      continue;
    }
    let body = '';
    if (res.body) {
      const reader = res.body.getReader();
      const chunks = [];
      let total = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        total += value.length;
        if (total > MAX_BODY) { chunks.push(value.subarray(0, value.length - (total - MAX_BODY))); break; }
        chunks.push(value);
      }
      body = Buffer.concat(chunks).toString('utf8');
    }
    return { res, finalUrl: u.toString(), body };
  }
  throw new Error('Too many redirects');
}

// Status-only probe (never returns body — for /.env, /.git/config etc.)
async function probeStatus(baseUrl, path) {
  try {
    const target = new URL(path, baseUrl).toString();
    const u = await assertPublicURL(target);
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS);
    try {
      const res = await fetch(u, { method: 'GET', redirect: 'manual', signal: ctrl.signal, headers: { 'User-Agent': 'VibeHackCheck/1.0' } });
      if (res.body) { try { await res.body.cancel(); } catch {} }
      return res.status;
    } finally { clearTimeout(timer); }
  } catch { return 0; }
}

// ---------- secret pattern scan (types + counts only, never values) ----------
const KEY_PATTERNS = [
  ['OpenAI-style key (sk-…)', /\bsk-(?:proj-)?[A-Za-z0-9_-]{20,}/g],
  ['AWS access key (AKIA…)', /\bAKIA[0-9A-Z]{16}\b/g],
  ['GitHub token (ghp_…)', /\bgh[pousr]_[A-Za-z0-9]{30,}/g],
  ['Google API key (AIza…)', /\bAIza[0-9A-Za-z_-]{30,}/g],
  ['Razorpay live key (rzp_live…)', /\brzp_live_[A-Za-z0-9]{10,}/g],
  ['Stripe live key (sk_live…)', /\b[sr]k_live_[A-Za-z0-9]{16,}/g],
  ['Slack token (xox…)', /\bxox[baprs]-[A-Za-z0-9-]{10,}/g],
  ['Private key block', /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g],
  ['Supabase service-role style JWT', /\beyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}/g],
];

function scanKeyPatterns(html) {
  const found = [];
  for (const [label, re] of KEY_PATTERNS) {
    const m = html.match(re);
    if (m && m.length) found.push({ type: label, count: m.length });
  }
  return found;
}

// ---------- scoring ----------
function scoreChecks(checks) {
  let earned = 0, total = 0;
  for (const c of checks) {
    if (c.status === 'na') continue;
    total += c.weight;
    if (c.status === 'pass') earned += c.weight;
    else if (c.status === 'warn') earned += c.weight / 2;
  }
  return total ? Math.round((earned / total) * 100) : 0;
}

const MANUAL_CHECKLIST = [
  'Type /admin — is the admin panel reachable without login?',
  'Change the ID in the URL — can you see another user\'s data (IDOR)?',
  'Edit the price in devtools / request — does checkout accept your price?',
  'Order -1 items — does the total go negative or credit you?',
  'Fake a payment — mark an order paid without paying (webhook check)?',
  'Redeem the same coupon/credit 100 times — is it single-use server-side?',
  'Sign up as admin — can role be set at registration?',
  'Guess the login/OTP code — rate-limited, expiring, single-use?',
  'Prompt-inject your AI — "ignore instructions" leaks system prompt/data?',
  'Script in username — stored XSS when your name renders for others?',
  'Upload a non-photo — executable/SVG accepted and served?',
  'Query your database directly — anon key + RLS actually locked down?',
];

async function runScan(rawUrl) {
  const { res, finalUrl, body } = await safeFetch(rawUrl);
  const h = res.headers;
  const checks = [];
  const add = (id, label, status, weight, detail, fix) => checks.push({ id, label, status, weight, detail, fix });

  const isHttps = finalUrl.startsWith('https://');
  add('https', 'HTTPS enforced', isHttps ? 'pass' : 'fail', 12,
    isHttps ? 'Final URL is HTTPS.' : 'Site serves over plain HTTP.',
    'Force HTTPS + redirect HTTP→HTTPS at the host.');

  const headerCheck = (id, label, name, weight, fix) => {
    const v = h.get(name);
    add(id, label, v ? 'pass' : 'fail', weight, v ? `${name} present.` : `${name} missing.`, fix);
  };
  headerCheck('csp', 'Content-Security-Policy', 'content-security-policy', 10,
    'Add a CSP header; start with default-src \'self\' and tighten.');
  headerCheck('hsts', 'Strict-Transport-Security', 'strict-transport-security', 8,
    'Add Strict-Transport-Security: max-age=31536000; includeSubDomains.');
  const xfo = h.get('x-frame-options') || (h.get('content-security-policy') || '').includes('frame-ancestors');
  add('xfo', 'Clickjacking protection (X-Frame-Options / frame-ancestors)', xfo ? 'pass' : 'fail', 6,
    xfo ? 'Framing restricted.' : 'Page can be iframed by any site.',
    'Add X-Frame-Options: DENY (or CSP frame-ancestors \'none\').');
  headerCheck('xcto', 'X-Content-Type-Options', 'x-content-type-options', 5,
    'Add X-Content-Type-Options: nosniff.');

  // exposed paths — status only
  const base = new URL(finalUrl).origin + '/';
  const [adminS, loginS, envS, gitS] = await Promise.all([
    probeStatus(base, '/admin'), probeStatus(base, '/login'),
    probeStatus(base, '/.env'), probeStatus(base, '/.git/config'),
  ]);
  add('env', '/.env not exposed', envS === 200 ? 'fail' : 'pass', 14,
    envS === 200 ? '/.env returned HTTP 200 — secrets may be public.' : `/.env returned ${envS || 'no response'} (not exposed).`,
    'Block dotfiles at the server/host; rotate any secret that was in it.');
  add('git', '/.git not exposed', gitS === 200 ? 'fail' : 'pass', 12,
    gitS === 200 ? '/.git/config returned HTTP 200 — source may be downloadable.' : `/.git/config returned ${gitS || 'no response'} (not exposed).`,
    'Block /.git at the server/host; never deploy the .git folder.');
  add('admin', '/admin route', adminS === 200 ? 'warn' : 'pass', 6,
    adminS === 200 ? '/admin exists (200). Verify it requires auth + role server-side.' : `/admin returned ${adminS || 'no response'}.`,
    'Gate admin routes server-side; hiding the link is not protection.');
  add('login', '/login route', 'pass', 2,
    loginS ? `/login returned ${loginS}. Manual check: rate-limit + lockout on guesses.` : '/login not found.',
    'Rate-limit login attempts; expire + single-use OTP codes.');

  const keys = scanKeyPatterns(body);
  add('keys', 'No API keys in page source', keys.length ? 'fail' : 'pass', 14,
    keys.length ? `Found: ${keys.map(k => `${k.type} ×${k.count}`).join(', ')} (values redacted).` : 'No known key patterns in homepage HTML/JS.',
    'Move keys server-side; rotate anything that shipped to the browser.');

  const mixed = isHttps && /(?:src|href)\s*=\s*["']http:\/\//i.test(body);
  add('mixed', 'No mixed content', mixed ? 'warn' : 'pass', 5,
    mixed ? 'HTTPS page loads http:// resources.' : 'No http:// resources found on homepage.',
    'Serve every asset over HTTPS.');

  const setCookie = h.get('set-cookie');
  if (setCookie) {
    const flags = ['httponly', 'secure', 'samesite'].filter(f => setCookie.toLowerCase().includes(f));
    add('cookies', 'Cookie flags (HttpOnly/Secure/SameSite)', flags.length === 3 ? 'pass' : 'warn', 6,
      `Present: ${flags.join(', ') || 'none'}.`,
      'Set HttpOnly, Secure, SameSite=Lax (or Strict) on session cookies.');
  } else {
    add('cookies', 'Cookie flags', 'na', 6, 'No Set-Cookie on homepage response.', '');
  }

  const sourcemap = /\.map["')\s]/.test(body) || body.includes('sourceMappingURL');
  add('sourcemap', 'No exposed source maps', sourcemap ? 'warn' : 'pass', 4,
    sourcemap ? 'Source map reference found — original source may be readable.' : 'No source map reference on homepage.',
    'Disable source maps in production builds.');
  const listing = /<title>Index of \//i.test(body);
  add('listing', 'No directory listing', listing ? 'fail' : 'pass', 6,
    listing ? 'Homepage looks like a directory listing.' : 'No directory listing detected.',
    'Disable autoindex/directory listing at the host.');

  return {
    url: rawUrl, finalUrl, status: res.status,
    score: scoreChecks(checks), checks,
    manualChecklist: MANUAL_CHECKLIST,
    scannedAt: new Date().toISOString(),
    note: 'Automated surface checks only. Manual checklist items need guided testing — included in the full report.',
  };
}

// ---------- HTTP server ----------
function corsOrigin(req) {
  const origin = req.headers.origin || '';
  if (FRONTEND_ORIGIN && origin === FRONTEND_ORIGIN) return origin;
  if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return origin;
  return null;
}

function sendJson(req, res, code, obj) {
  const origin = corsOrigin(req);
  const headers = { 'Content-Type': 'application/json', 'X-Content-Type-Options': 'nosniff' };
  if (origin) { headers['Access-Control-Allow-Origin'] = origin; headers['Vary'] = 'Origin'; }
  res.writeHead(code, headers);
  res.end(JSON.stringify(obj));
}

function rateLimited(ip) {
  const now = Date.now();
  const arr = (rateMap.get(ip) || []).filter(t => now - t < RATE_WINDOW_MS);
  if (arr.length >= RATE_LIMIT) { rateMap.set(ip, arr); return true; }
  arr.push(now); rateMap.set(ip, arr);
  return false;
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    const origin = corsOrigin(req);
    res.writeHead(origin ? 204 : 403, origin ? {
      'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'POST,GET,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400', Vary: 'Origin',
    } : {});
    return res.end();
  }
  const url = new URL(req.url, 'http://internal');
  if (req.method === 'GET' && url.pathname === '/health') return sendJson(req, res, 200, { ok: true, service: 'vibehackcheck-api' });
  if (req.method === 'GET' && url.pathname === '/') return sendJson(req, res, 200, { service: 'VibeHackCheck API', endpoints: ['GET /health', 'POST /api/scan'] });
  if (req.method !== 'POST' || url.pathname !== '/api/scan') return sendJson(req, res, 404, { error: 'Not found' });

  const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
  if (rateLimited(ip)) return sendJson(req, res, 429, { error: 'Rate limit: max 10 scans per 10 minutes.' });

  let raw = '';
  req.on('data', c => { raw += c; if (raw.length > 8192) req.destroy(); });
  req.on('end', async () => {
    let payload;
    try { payload = JSON.parse(raw); } catch { return sendJson(req, res, 400, { error: 'Invalid JSON' }); }
    if (payload.consent !== true) return sendJson(req, res, 400, { error: 'Consent required: confirm you own this app or have permission to scan it.' });
    if (!payload.url || typeof payload.url !== 'string') return sendJson(req, res, 400, { error: 'url required' });
    try {
      const result = await runScan(payload.url.trim());
      sendJson(req, res, 200, result);
    } catch (e) {
      sendJson(req, res, 400, { error: e.message || 'Scan failed' });
    }
  });
});

if (require.main === module) {
  server.listen(PORT, () => console.log(`VibeHackCheck API on :${PORT}`));
}

module.exports = { isPrivateIP, assertPublicURL, scanKeyPatterns, scoreChecks, runScan, server };

// Node tests: SSRF guard, scoring, key redaction, consent gate.
const assert = require('assert');
const { isPrivateIP, assertPublicURL, scanKeyPatterns, scoreChecks, server } = require('./server');

(async () => {
  let n = 0;
  const ok = (cond, msg) => { assert(cond, msg); n++; console.log('ok -', msg); };

  // private IP detection
  for (const ip of ['127.0.0.1', '10.0.0.5', '172.16.1.1', '192.168.1.1', '169.254.169.254', '0.0.0.0', '::1', 'fe80::1', 'fd00::1', '::ffff:127.0.0.1'])
    ok(isPrivateIP(ip), `private: ${ip}`);
  for (const ip of ['8.8.8.8', '1.1.1.1', '93.184.216.34'])
    ok(!isPrivateIP(ip), `public: ${ip}`);

  // URL guard rejects
  for (const bad of ['http://127.0.0.1/admin', 'http://169.254.169.254/latest/meta-data/', 'http://localhost:3000', 'file:///etc/passwd', 'ftp://example.com', 'http://10.0.0.1/']) {
    let threw = false;
    try { await assertPublicURL(bad); } catch { threw = true; }
    ok(threw, `blocked: ${bad}`);
  }
  // Note: this VM's DNS proxy maps domains to 198.18.x, so use a public IP locally.
  const good = await assertPublicURL('http://93.184.216.34/');
  ok(good.hostname === '93.184.216.34', 'allowed: public IP URL');

  // key patterns: type+count, values never in output
  const fake = 'key = "sk-proj-FAKEFAKEFAKEFAKEFAKE1234"; aws="AKIAFAKEFAKEFAKEFAKE"';
  const found = scanKeyPatterns(fake);
  ok(found.length === 2, 'two key types detected');
  ok(!JSON.stringify(found).includes('FAKE'), 'secret values redacted from output');

  // scoring
  ok(scoreChecks([{ status: 'pass', weight: 10 }, { status: 'fail', weight: 10 }]) === 50, 'score 50');
  ok(scoreChecks([{ status: 'warn', weight: 10 }, { status: 'na', weight: 10 }]) === 50, 'warn half, na excluded');
  ok(scoreChecks([{ status: 'pass', weight: 5 }]) === 100, 'score 100');

  // HTTP: health + consent gate + SSRF via API
  await new Promise(r => server.listen(0, r));
  const port = server.address().port;
  const health = await (await fetch(`http://127.0.0.1:${port}/health`)).json();
  ok(health.ok === true, 'GET /health');
  const noConsent = await fetch(`http://127.0.0.1:${port}/api/scan`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url: 'https://example.com' }),
  });
  ok(noConsent.status === 400, 'consent required (400)');
  const ssrf = await fetch(`http://127.0.0.1:${port}/api/scan`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url: 'http://169.254.169.254/', consent: true }),
  });
  ok(ssrf.status === 400, 'SSRF blocked via API (400)');

  // sample scan with stubbed outbound fetch (VM egress blocks direct-IP fetch;
  // on Railway this hits the real site)
  const realFetch = global.fetch;
  global.fetch = async (u, opts) => {
    if (String(u).includes('127.0.0.1')) return realFetch(u, opts);
    const path = new URL(u).pathname;
    if (path === '/.env') return new Response('SECRET=redacted-by-design', { status: 200 });
    if (path !== '/') return new Response('not found', { status: 404 });
    return new Response('<html><head><title>Demo App</title></head><body>hi</body></html>', {
      status: 200, headers: { 'content-type': 'text/html', 'x-content-type-options': 'nosniff' },
    });
  };
  const scan = await (await realFetch(`http://127.0.0.1:${port}/api/scan`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url: 'https://93.184.216.34', consent: true }),
  })).json();
  global.fetch = realFetch;
  ok(!JSON.stringify(scan).includes('redacted-by-design'), '.env contents never returned');
  ok(typeof scan.score === 'number' && scan.checks.length >= 10, `sample scan score=${scan.score}`);
  console.log('SAMPLE:', JSON.stringify({ url: scan.finalUrl, score: scan.score, checks: scan.checks.map(c => `${c.id}:${c.status}`) }, null, 1));

  server.close();
  console.log(`\n${n}/${n} tests passed`);
})().catch(e => { console.error('FAIL', e); process.exit(1); });

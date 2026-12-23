# VibeHackCheck

Can a hacker break your vibe-coded app? Free consent-gated surface scan, score /100, exact fixes. Full report ₹1,499 / $19 (guided manual checklist).

## Architecture
- `frontend/`: static site, deploy on **Vercel** (root directory = `frontend`)
- `server.js`: scan API, standalone Node (no deps), deploy on **Railway** (Dockerfile + railway.json included)
- Frontend calls `window.API_BASE` (set in `frontend/index.html` after Railway deploy)

## Deploy order
1. Railway: new service from this folder (Dockerfile). Env: `FRONTEND_ORIGIN=https://<vercel-domain>`. Note the public URL.
2. Set `window.API_BASE` in `frontend/index.html` to the Railway URL.
3. Vercel: import, root directory `frontend`, deploy. Note the domain.
4. Update Railway `FRONTEND_ORIGIN` to the exact Vercel domain (CORS allowlist; localhost always allowed).
5. Verify: `GET <railway>/health`, demo scan on the live frontend.

## API
- `GET /health` → `{ok:true}`
- `POST /api/scan` `{url, consent:true}` → score, checks (pass/warn/fail/na + fix), manual checklist
- SSRF guard: http/https only, private/loopback/reserved IPs blocked incl. DNS + redirect re-validation (max 3), 8s timeout, 512KB cap, 10 scans/IP/10min
- Secret values never returned (pattern type + count only); /.env and /.git probed status-only

## Local
```
node server.js        # API on :8080
node test.js          # 30 tests
```
Serve `frontend/index.html` with any static server; localhost CORS is allowed.

## TODO before selling
- Razorpay payment link → `PAYMENT_LINK_TODO` in frontend/index.html
- Report delivery mechanism (manual PDF/email at first is fine)

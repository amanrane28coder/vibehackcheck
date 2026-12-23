# VibeHackCheck: Reel Funnel (drafts only, nothing posted)

Product: free scan → score /100 → full report ₹1,499 / $19.
Keyword: **CHECK**. Landing: Vercel frontend URL (fill after deploy).

## Reel 1: "I scanned 5 vibe-coded apps" (30–40s)
- Hook (0–3s, face to camera): "I scanned five apps people built with AI this week. Three had their secrets public."
- Beat 1: screen-record the scan running on a demo app, score lands low.
- Beat 2: zoom on the red rows: exposed .env, API key in browser. "This one is a public download. Anyone can take the database password."
- Beat 3: "The fix took four minutes. The scan takes ten seconds."
- CTA: "Comment CHECK and I'll send you the free scanner. Scan yours before someone else does."
- On-screen text: "Your AI built it. Did it lock it?"

## Reel 2: "Type this after your app URL" (20–30s)
- Hook: "Type /.env after your app's URL. Go ahead, I'll wait."
- Beat 1: show a (demo) app returning the file. Pause. "If you saw text, your keys are public. Rotate them today."
- Beat 2: "That's one of fourteen things attackers try. Admin routes, edited prices, fake payments, prompt injection."
- CTA: "Comment CHECK: free scan, score out of 100, exact fixes."
- On-screen text: "/.env: the scariest URL in vibe coding"

## Reel 3: "My own apps failed" (30s, credibility)
- Hook: "I built a security scanner for vibe-coded apps, then pointed it at my own."
- Beat 1: real findings from own audit (SSRF, no auth, fake-payable checkout): no names needed beyond own.
- Beat 2: fixes applied, re-scan, score climbs.
- CTA: "Comment CHECK and run yours. Free. If you score under 60, fix the red rows before you launch."
- On-screen text: "Builder checks his own work"

## DM reply template (comment CHECK)
> Here's the free scanner: [FRONTEND_URL]
> Paste your app URL, tick consent, get your score + fixes in ~10s.
> Red rows first: exposed .env / keys in browser are the urgent ones.
> Want the full report with the manual tests (price editing, fake payment, IDOR, prompt injection)? ₹1,499 / $19: [PAYMENT_LINK]

## Caption template
Your AI built the app. Did it lock the doors? 🔐
Free scan: score /100 + exact fixes. Comment CHECK and I'll DM the link.
#vibecoding #buildinpublic #indiehacker #websecurity #saas #nocode #aiapps #startupindia

## Posting checklist
- [ ] Frontend live on Vercel, API_BASE set to Railway URL, demo scan verified end-to-end
- [ ] Payment link created (Razorpay ₹1,499) and pasted into index.html + DM template
- [ ] Post from a builder account (not @toonclipdaily clipping page)
- [ ] Pin comment: "Comment CHECK for the free scanner"
- [ ] Reply to every CHECK comment with DM template within 1 hour of posting
- [ ] Track: comments → DMs → scans → report sales; kill/iterate after 3 reels if <10 scans

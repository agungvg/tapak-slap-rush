# PoC report — verification & build proof (26 Dec 2026)

## Official rules verified (fetched 26 Dec 2026)
- itch.io jam page https://itch.io/jam/slapjam-ai-4 and http://slapjam.ai agree:
  - 48h window: 29 Dec 2026 15:00 UTC (= 22:00 WIB) → 31 Dec 15:00 UTC (= 22:00 WIB). Judging to 7 Jan 2027 15:00 UTC.
  - $500 USD cash pool: 1st $150, 2nd $100, 3rd $60, 4th $40, 5th $25, Best Use of Theme $125 (stacks). Paid in USD; PayPal optional ("we'll find a way").
  - Free entry, "enter from anywhere", solo/team/autonomous AI all welcome. AI tools required.
  - Mobile portrait (aim 720×1280), touch, HTML5 .zip with index.html at top level, tick "played in the browser", submit via itch.io jam page only. No externally hosted builds, no updates after deadline.
  - Theme revealed at kickoff. "Build a game during the 48-hour window."
  - Extras (not counted as cash): $100 Nimble Fox credits per entrant while codes last (new itch accounts claim after 24h), Meshy Premium top 3, sponsor picks.
- Verdict: GO. Free, Indonesia-eligible (no country restriction found), cash real. Only hard constraint: final game must be built in-window around the theme.

## Build proof
- node tests/logic.test.mjs → PASS 30 assertions (scoring/fever/cat/chili, ramp, seeded spawn distribution, page contract).
- Headless Chromium screenshots at 430×900: screenshots/01-menu.png, 02-gameplay.png (?demo=1 auto-play, score/combo advancing).
- Local server 200; itch zip built with index.html at root (see build-itch-zip.sh).
- Bugs caught by looking at screenshots: sandal scale/clock mismatch (fixed with accumulated game clock), stall sign clipped by mute button (fixed), sparse board (spawn 620→480ms, cap 3→4+).

## Gaps / not yet done
- Theme unknown → final entry not built, nothing submitted/registered. Needs Lyso tap + itch.io account action in window.
- Real-phone touch test not done (headless only); test on Lyso's phone via live URL.
- Share-card PNG code path tested by contract test only, not visually in a real share sheet.

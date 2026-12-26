# TAPAK! Slap Rush

![TAPAK! Slap Rush logo](assets/logo.png)

30 seconds. One sandal. Pests are stealing tonight's satay from Warung Sate Mak Iyah — slap them back into their crates, spare the cat, and whatever you do, don't slap the chili bomb.

**Play:** open `index.html` in any phone browser, or the live build linked in the repo description. No install, no account, no download. First slap lands within a second of tapping SLAP TO START.

![Menu](screenshots/01-menu.png) ![Gameplay](screenshots/02-gameplay.png)

## How it plays

- Pests pop out of 12 crates on the stall shelves. Tap (or click, or keys `1 2 3 / Q W E / A S D / Z X C`) to slap.
- Rat +10, roach +15, fly +20, golden rat +50. Chained hits build a combo multiplier up to ×5; at 10 combo, FEVER doubles everything.
- The cat is innocent. Slapping her kills your combo. The chili bomb costs 3 seconds and your dignity.
- Spawns tighten from every 480 ms to every 260 ms; up to 6 targets share the stall by the final seconds.
- End screen: rank (Satay Tourist → Sandal Sniper), best score saved on-device, and a shareable PNG score card.

Sound is synthesized in-browser (no audio files), with a mute toggle. Vibration on Android, reduced-motion respected, portrait-first layout that also fits desktop.

## Status — read this before judging it as a jam entry

This is a **pre-jam prototype built 26 Dec 2026**, before Slapjam #4 starts. Slapjam requires the entry game to be built during the 48-hour window (29 Dec 15:00 UTC – 31 Dec 15:00 UTC) around a theme revealed at kickoff. So this build is the tested engine/template: scoring, spawning, input, share card and the itch.io zip pipeline are proven here, and the final entry will be built/re-themed inside the window (see `THEME-PIVOT.md`). It is not submitted anywhere yet.

## Run / test / package

```bash
python3 -m http.server 8000        # then open http://localhost:8000 on a phone-sized viewport
node tests/logic.test.mjs          # 30 assertions: scoring, fever, ramp, spawn mix, page contract
./build-itch-zip.sh                # dist/tapak-slap-rush-itch.zip, index.html at zip root
```

`?demo=1` auto-plays (used for screenshots and previews).

## Files

| File | What |
|---|---|
| `index.html` / `style.css` | Portrait shell, HUD, menu and end screens |
| `game.js` | Canvas rendering (all characters drawn in code), input, sound, share card |
| `logic.js` | Pure rules + `THEME` config — the Dec 29 pivot touches this first |
| `tests/logic.test.mjs` | Node test suite, no dependencies |
| `assets/logo.png` | Glossy logo (PIL-drawn) |

## Credits

Made with AI tools (coding agent for code/art, synthesized audio) by Agung Premana (Lyso), Indonesia. No external assets, fonts, or libraries.

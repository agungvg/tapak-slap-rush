import assert from "node:assert";
import { scoreHit, multiplierForCombo, isFever, spawnIntervalMs, lifeScale,
  maxActive, pickType, rankFor, THEME, ROUND_SECONDS } from "../logic.js";
import { readFileSync, existsSync } from "node:fs";

let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };

// scoring
ok(scoreHit("rat", 0).points === 10, "rat base");
ok(scoreHit("golden", 0).points === 50, "golden base");
ok(scoreHit("fly", 3).points === 40, "combo 4 => x2");
ok(scoreHit("rat", 9).points === 60, "combo 10 fever x2, mult x3 => 10*3*2");
ok(scoreHit("cat", 12).combo === 0 && scoreHit("cat", 12).points === 0, "cat kills combo");
ok(scoreHit("chili", 5).timeDelta === -3, "chili -3s");
assert.throws(() => scoreHit("dragon", 0)); n++;
// multiplier ladder
ok([0,4,8,12,16].map(multiplierForCombo).join() === "1,2,3,4,5", "ladder");
ok(isFever(10) && !isFever(9), "fever threshold");
// difficulty ramp monotonic
ok(spawnIntervalMs(0) > spawnIntervalMs(15) && spawnIntervalMs(15) >= spawnIntervalMs(30), "spawn tightens");
ok(spawnIntervalMs(99) === 260, "spawn floor");
ok(lifeScale(0) === 1 && lifeScale(30) < 0.7 && lifeScale(99) === 0.62, "life shrinks, floored");
ok(maxActive(0) === 4 && maxActive(30) === 6, "active cap grows");
// spawn distribution sanity (seeded LCG)
let seed = 42; const rand = () => (seed = (seed * 1103515245 + 12345) % 2**31) / 2**31;
const counts = {}; for (let i = 0; i < 20000; i++) { const t = pickType(rand, 15); counts[t] = (counts[t] || 0) + 1; }
ok(counts.rat > counts.roach && counts.roach > counts.fly, "common pests dominate");
ok(counts.golden > 200 && counts.golden < 1400, "golden rare but reachable: " + counts.golden);
ok(counts.cat > 0 && counts.chili > 0, "traps spawn");
// ranks
ok(rankFor(0) === "Satay Tourist" && rankFor(2000) === "Sandal Sniper", "rank ends");
ok(ROUND_SECONDS === 30, "30s round");
// page contract: portrait, touch, share, honest prototype label
const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
for (const s of ["viewport", "SLAP TO START", "SHARE SCORE CARD", "Pre-jam prototype", "assets/logo.png"])
  ok(html.includes(s), "html has " + s);
const game = readFileSync(new URL("../game.js", import.meta.url), "utf8");
for (const s of ["pointerdown", "navigator.vibrate", "toBlob", "image/png", "localStorage"])
  ok(game.includes(s), "game has " + s);
ok(existsSync(new URL("../assets/logo.png", import.meta.url)), "logo exists");
ok(Object.keys(THEME.targets).length === 6, "six target types");
console.log(`PASS ${n} assertions`, counts);

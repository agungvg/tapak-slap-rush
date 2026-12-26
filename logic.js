// Pure rules for TAPAK! Slap Rush. Kept separate so tests run without a browser,
// and so the Dec 29 theme pivot only touches THEME + drawing, not scoring.
export const ROUND_SECONDS = 30;

export const THEME = {
  // THEME PIVOT SLOT: rename/re-skin these on Dec 29 when Slapjam reveals the theme.
  title: "TAPAK!",
  subtitle: "Slap Rush — save the satay stall",
  stall: "WARUNG SATE MAK IYAH",
  targets: {
    rat:    { label: "Rat",       points: 10, life: 1150, weight: 42 },
    roach:  { label: "Roach",     points: 15, life: 950,  weight: 26 },
    fly:    { label: "Fly",       points: 20, life: 800,  weight: 18 },
    golden: { label: "Golden rat",points: 50, life: 700,  weight: 4 },
    cat:    { label: "Cat — don't slap!", points: 0, life: 1200, weight: 7 },
    chili:  { label: "Chili bomb", points: 0, life: 1100, weight: 3 },
  },
};

export function multiplierForCombo(combo) {
  if (combo >= 16) return 5;
  if (combo >= 12) return 4;
  if (combo >= 8) return 3;
  if (combo >= 4) return 2;
  return 1;
}

export function isFever(combo) { return combo >= 10; }

export function scoreHit(type, comboBefore) {
  const t = THEME.targets[type];
  if (!t) throw new Error("unknown target " + type);
  if (type === "cat") return { points: 0, combo: 0, timeDelta: 0, penalty: "cat" };
  if (type === "chili") return { points: 0, combo: 0, timeDelta: -3, penalty: "chili" };
  const combo = comboBefore + 1;
  const fever = isFever(combo) ? 2 : 1;
  return { points: t.points * multiplierForCombo(combo) * fever, combo, timeDelta: 0, penalty: null };
}

export function spawnIntervalMs(elapsedSec) {
  // 480ms at the bell, tightening to 260ms by the final seconds.
  return Math.max(260, Math.round(480 - elapsedSec * 8));
}
export function lifeScale(elapsedSec) {
  return Math.max(0.62, 1 - elapsedSec * 0.013);
}
export function maxActive(elapsedSec) {
  return elapsedSec < 8 ? 4 : elapsedSec < 20 ? 5 : 6;
}

export function pickType(rand, elapsedSec) {
  const entries = Object.entries(THEME.targets).map(([k, v]) => {
    let w = v.weight;
    if (elapsedSec > 18 && (k === "cat" || k === "chili")) w *= 1.6; // late-round traps
    if (elapsedSec < 5 && (k === "cat" || k === "chili")) w *= 0.4; // gentle open
    return [k, w];
  });
  const total = entries.reduce((s, [, w]) => s + w, 0);
  let roll = rand() * total;
  for (const [k, w] of entries) { roll -= w; if (roll <= 0) return k; }
  return "rat";
}

export function rankFor(score) {
  if (score >= 1400) return "Sandal Sniper";
  if (score >= 1000) return "Warung Guardian";
  if (score >= 650) return "Fast Hands";
  if (score >= 350) return "Stall Helper";
  return "Satay Tourist";
}

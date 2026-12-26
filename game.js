import { THEME, ROUND_SECONDS, scoreHit, multiplierForCombo, isFever,
  spawnIntervalMs, lifeScale, maxActive, pickType, rankFor } from "./logic.js";

const W = 720, H = 980, COLS = 3, ROWS = 4;
const canvas = document.getElementById("board");
const ctx = canvas.getContext("2d");
const $ = id => document.getElementById(id);
let clock = 0; // accumulated game time (ms); immune to tab-switch / wall-clock jumps
const nowMs = () => clock;
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

let state = "menu"; // menu | playing | ended
let score = 0, combo = 0, bestCombo = 0, hits = 0, misses = 0, cats = 0;
let timeLeft = ROUND_SECONDS, lastTs = 0, spawnIn = 0, shake = 0;
let targets = [], particles = [], floaters = [], slaps = [];
let muted = localStorage.getItem("tapak-muted") === "1";
let best = Number(localStorage.getItem("tapak-best") || 0);
let audio = null;

const cellW = W / COLS, cellH = H / ROWS;
const cellCenter = i => ({ x: (i % COLS) * cellW + cellW / 2, y: Math.floor(i / COLS) * cellH + cellH / 2 + 18 });

function beep(freq, dur = 0.08, type = "square", gain = 0.05) {
  if (muted) return;
  try {
    audio ??= new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(), g = audio.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(gain, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + dur);
    o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + dur);
  } catch { /* sound is decoration, never a blocker */ }
}
const slapSound = comboNow => { beep(180 + comboNow * 22, 0.07, "square", 0.07); beep(90, 0.1, "triangle", 0.09); };

function toast(text) {
  const el = $("toast"); el.textContent = text; el.style.opacity = 1;
  clearTimeout(toast.t); toast.t = setTimeout(() => el.style.opacity = 0, 650);
}

function spawn(elapsed) {
  const free = [...Array(COLS * ROWS).keys()].filter(i => !targets.some(t => t.cell === i));
  if (!free.length) return;
  const type = pickType(Math.random, elapsed);
  targets.push({ cell: free[Math.floor(Math.random() * free.length)], type,
    born: nowMs(), life: THEME.targets[type].life * lifeScale(elapsed), hitAt: 0 });
}

function burst(x, y, color, n = 14) {
  if (reduced) n = 4;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = 2 + Math.random() * 6;
    particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2, life: 1, color, r: 4 + Math.random() * 7 });
  }
}

function slapAt(x, y) {
  slaps.push({ x, y, born: nowMs() });
  if (state !== "playing") return;
  const col = Math.min(COLS - 1, Math.max(0, Math.floor(x / cellW)));
  const row = Math.min(ROWS - 1, Math.max(0, Math.floor(y / cellH)));
  const cell = row * COLS + col;
  const t = targets.find(t => t.cell === cell && !t.hitAt);
  const c = cellCenter(cell);
  if (!t) {
    misses++; combo = 0; beep(140, 0.06, "sine", 0.04);
    floaters.push({ x, y, text: "MISS", color: "#8a6a45", born: nowMs() });
    syncHud(); return;
  }
  t.hitAt = nowMs();
  const res = scoreHit(t.type, combo);
  combo = res.combo; bestCombo = Math.max(bestCombo, combo);
  score += res.points; timeLeft = Math.max(0, timeLeft + res.timeDelta);
  if (res.penalty === "cat") { cats++; toast("NOT THE CAT!"); beep(660, 0.16, "sawtooth", 0.05); navigator.vibrate?.(90); }
  else if (res.penalty === "chili") { toast("CHILI BOMB −3s"); shake = reduced ? 0 : 14; beep(110, 0.3, "sawtooth", 0.08); burst(c.x, c.y, "#d93a2b", 26); navigator.vibrate?.([60, 40, 90]); }
  else {
    hits++; slapSound(combo); navigator.vibrate?.(18);
    burst(c.x, c.y - 20, t.type === "golden" ? "#f5c518" : "#f59b23");
    floaters.push({ x: c.x, y: c.y - 86, text: "+" + res.points, color: t.type === "golden" ? "#b8860b" : "#0e7c6b", born: nowMs() });
    if (combo === 10) toast("FEVER TIME!");
  }
  targets = targets.filter(o => o !== t);
  syncHud();
}

function syncHud() {
  $("score").textContent = score;
  $("combo").textContent = "×" + multiplierForCombo(combo) + (combo > 1 ? ` (${combo})` : "");
  $("timer").textContent = timeLeft.toFixed(1);
  $("timer-bar").style.transform = `scaleX(${Math.max(0, timeLeft / ROUND_SECONDS)})`;
  $("timer-wrap").classList.toggle("low", timeLeft <= 6);
  $("fever").hidden = !(state === "playing" && isFever(combo));
}

function start() {
  score = combo = bestCombo = hits = misses = cats = 0;
  timeLeft = ROUND_SECONDS; targets = []; particles = []; floaters = []; spawnIn = 0;
  state = "playing";
  $("overlay").hidden = true; $("end").hidden = true;
  const elapsed = 0;
  spawn(elapsed); spawn(elapsed); spawn(elapsed); // fun in the first second, per Slapjam's own tip
  syncHud(); beep(523, 0.09); setTimeout(() => beep(784, 0.12), 90);
}

function end() {
  state = "ended"; targets = [];
  const isBest = score > best;
  if (isBest) { best = score; localStorage.setItem("tapak-best", String(best)); }
  $("rank").textContent = rankFor(score);
  $("final-score").textContent = score;
  $("end-stats").innerHTML = `${hits} pests slapped · best combo ${bestCombo}<br>${misses} wild swings · ${cats} cat${cats === 1 ? "" : "s"} offended · best ${best}`;
  $("new-best").hidden = !isBest;
  $("end").hidden = false; syncHud();
  beep(392, 0.14); setTimeout(() => beep(523, 0.14), 140); setTimeout(() => beep(659, 0.22), 280);
}

// ---------- drawing ----------
function roundRect(x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function crate(x, y) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = "#c98a4b"; roundRect(-94, 30, 188, 82, 8); ctx.fill();
  ctx.lineWidth = 5; ctx.strokeStyle = "#221610"; ctx.stroke();
  ctx.fillStyle = "#a96f35";
  for (const dx of [-62, -21, 21, 62]) ctx.fillRect(dx - 3, 34, 6, 74);
  ctx.fillRect(-94, 62, 188, 9);
  ctx.fillStyle = "#7c4f22";
  for (const dx of [-80, 80]) for (const dy of [44, 98]) { ctx.beginPath(); ctx.arc(dx, dy, 4, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = "#3d2412"; ctx.beginPath(); ctx.ellipse(0, 32, 90, 18, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#221610"; ctx.lineWidth = 4; ctx.stroke();
  ctx.restore();
}
function eyes(x, y, gap, r = 7, dizzy = false) {
  for (const s of [-1, 1]) {
    if (dizzy) {
      ctx.strokeStyle = "#221610"; ctx.lineWidth = 4; ctx.beginPath();
      ctx.moveTo(x + s * gap - 7, y - 7); ctx.lineTo(x + s * gap + 7, y + 7);
      ctx.moveTo(x + s * gap + 7, y - 7); ctx.lineTo(x + s * gap - 7, y + 7); ctx.stroke();
    } else {
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(x + s * gap, y, r + 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#221610"; ctx.beginPath(); ctx.arc(x + s * gap, y + 1, r - 2, 0, Math.PI * 2); ctx.fill();
    }
  }
}
function drawTarget(t, now) {
  const c = cellCenter(t.cell);
  const age = now - t.born, remain = 1 - age / t.life;
  const pop = Math.min(1, age / 130), sink = remain < 0.18 ? remain / 0.18 : 1;
  const lift = (1 - Math.pow(1 - pop, 3)) * sink;
  const bob = reduced ? 0 : Math.sin(now / 160 + t.cell) * 4;
  const y = c.y + 46 - lift * 78 + bob, x = c.x;
  ctx.save();
  ctx.beginPath(); ctx.rect(c.x - 110, c.y - 118, 220, 158); ctx.clip(); // hides body below crate rim
  ctx.lineWidth = 5; ctx.strokeStyle = "#221610";
  if (t.type === "rat" || t.type === "golden") {
    const fur = t.type === "golden" ? "#f5c518" : "#9a8f85";
    for (const s of [-1, 1]) { ctx.fillStyle = fur; ctx.beginPath(); ctx.arc(x + s * 42, y - 46, 24, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#f2a7b8"; ctx.beginPath(); ctx.arc(x + s * 42, y - 46, 12, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = fur; ctx.beginPath(); ctx.ellipse(x, y, 56, 62, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#f6e3d3"; ctx.beginPath(); ctx.ellipse(x, y + 22, 30, 34, 0, 0, Math.PI * 2); ctx.fill();
    eyes(x, y - 18, 22);
    ctx.fillStyle = "#e56b8c"; ctx.beginPath(); ctx.ellipse(x, y + 4, 9, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.fillRect(x - 9, y + 14, 18, 16); ctx.strokeRect(x - 9, y + 14, 18, 16);
    if (t.type === "golden") { ctx.fillStyle = "#fff3d6"; ctx.font = "900 26px Verdana"; ctx.textAlign = "center"; ctx.fillText("★", x, y - 78); }
  } else if (t.type === "roach") {
    ctx.strokeStyle = "#4a2c14"; ctx.lineWidth = 6;
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(x + s * 40, y - 6 + i * 22);
      ctx.lineTo(x + s * 78, y - 22 + i * 26); ctx.stroke(); }
    ctx.strokeStyle = "#221610"; ctx.lineWidth = 5;
    ctx.fillStyle = "#7a4a21"; ctx.beginPath(); ctx.ellipse(x, y + 8, 46, 60, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#96602f"; ctx.beginPath(); ctx.ellipse(x, y - 34, 34, 28, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "#4a2c14"; ctx.lineWidth = 4;
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x + s * 12, y - 56); ctx.quadraticCurveTo(x + s * 46, y - 96, x + s * 66, y - 88); ctx.stroke(); }
    eyes(x, y - 38, 15, 6);
  } else if (t.type === "fly") {
    ctx.fillStyle = "rgba(190,230,240,.85)";
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(x + s * 44, y - 30, 36, 17, s * -0.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
    ctx.fillStyle = "#3d5a66"; ctx.beginPath(); ctx.ellipse(x, y + 6, 38, 48, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#d93a2b";
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(x + s * 17, y - 24, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
    ctx.strokeStyle = "#221610"; ctx.beginPath(); ctx.arc(x, y + 22, 14, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  } else if (t.type === "cat") {
    for (const s of [-1, 1]) { ctx.fillStyle = "#f59b23"; ctx.beginPath();
      ctx.moveTo(x + s * 52, y - 30); ctx.lineTo(x + s * 40, y - 82); ctx.lineTo(x + s * 8, y - 52); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#f2a7b8"; ctx.beginPath(); ctx.moveTo(x + s * 42, y - 42); ctx.lineTo(x + s * 37, y - 68); ctx.lineTo(x + s * 20, y - 50); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = "#f59b23"; ctx.beginPath(); ctx.ellipse(x, y, 58, 56, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "#c96f0e"; ctx.lineWidth = 6;
    for (const dx of [-22, 0, 22]) { ctx.beginPath(); ctx.moveTo(x + dx, y - 54); ctx.lineTo(x + dx, y - 36); ctx.stroke(); }
    eyes(x, y - 12, 23, 7);
    ctx.fillStyle = "#e56b8c"; ctx.beginPath(); ctx.moveTo(x - 8, y + 8); ctx.lineTo(x + 8, y + 8); ctx.lineTo(x, y + 17); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#221610"; ctx.lineWidth = 3;
    for (const s of [-1, 1]) for (const dy of [8, 18]) { ctx.beginPath(); ctx.moveTo(x + s * 30, y + dy); ctx.lineTo(x + s * 66, y + dy - 4); ctx.stroke(); }
    ctx.fillStyle = "#0e7c6b"; roundRect(x - 30, y + 42, 60, 18, 9); ctx.fill(); ctx.stroke();
  } else if (t.type === "chili") {
    ctx.fillStyle = "#d93a2b"; ctx.beginPath();
    ctx.moveTo(x - 14, y - 44); ctx.quadraticCurveTo(x + 62, y - 10, x + 30, y + 62);
    ctx.quadraticCurveTo(x + 16, y + 82, x - 2, y + 58); ctx.quadraticCurveTo(x - 44, y + 6, x - 14, y - 44);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#0e7c6b"; ctx.beginPath(); ctx.ellipse(x - 8, y - 48, 26, 13, -0.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "#0e7c6b"; ctx.lineWidth = 7; ctx.beginPath();
    ctx.moveTo(x - 4, y - 56); ctx.quadraticCurveTo(x + 8, y - 84, x + 30, y - 86); ctx.stroke();
    eyes(x + 2, y - 2, 16, 6);
    ctx.strokeStyle = "#221610"; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x + 2, y + 34, 13, 1.15 * Math.PI, 1.85 * Math.PI); ctx.stroke();
  }
  ctx.restore();
  // satay skewer the pest was after
  ctx.save(); ctx.translate(c.x + 74, c.y + 30); ctx.rotate(0.5);
  ctx.strokeStyle = "#8a5a2b"; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, 34); ctx.lineTo(0, -34); ctx.stroke();
  ctx.fillStyle = "#a85b24";
  for (let i = 0; i < 3; i++) { roundRect(-13, -34 + i * 20, 26, 17, 6); ctx.fill(); }
  ctx.restore();
}
function drawSandal(s, now) {
  const age = (now - s.born) / 1000; if (age > 0.28) return false;
  const k = Math.min(1, Math.max(0, age / 0.28)), scale = 1.2 - k * 0.45, alpha = 1 - k;
  ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(-0.5 + k * 0.25); ctx.scale(scale, scale); ctx.globalAlpha = alpha;
  ctx.fillStyle = "#0e7c6b"; ctx.beginPath(); ctx.ellipse(0, 0, 34, 58, 0, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 5; ctx.strokeStyle = "#221610"; ctx.stroke();
  ctx.strokeStyle = "#fff3d6"; ctx.lineWidth = 9; ctx.beginPath();
  ctx.moveTo(0, -34); ctx.lineTo(-22, 6); ctx.moveTo(0, -34); ctx.lineTo(22, 6); ctx.stroke();
  ctx.restore(); return true;
}
function draw(now) {
  ctx.clearRect(0, 0, W, H);
  ctx.save();
  if (shake > 0) { ctx.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake); shake *= 0.82; if (shake < .5) shake = 0; }
  // awning stripes
  for (let i = 0; i < 8; i++) { ctx.fillStyle = i % 2 ? "#fffaf0" : "#d93a2b";
    ctx.beginPath(); ctx.moveTo(i * 90, 0); ctx.lineTo(i * 90 + 90, 0); ctx.lineTo(i * 90 + 72, 44);
    ctx.arc(i * 90 + 45, 44, 27, 0, Math.PI); ctx.lineTo(i * 90 + 18, 44); ctx.closePath(); ctx.fill(); }
  // shelf planks + string lights fill the stall wall between rows
  for (let r = 0; r < ROWS; r++) {
    const sy = r * cellH + cellH / 2 + 138;
    ctx.fillStyle = "#8a5a2b"; ctx.fillRect(14, sy, W - 28, 14);
    ctx.fillStyle = "#6e451f"; ctx.fillRect(14, sy + 14, W - 28, 6);
  }
  ctx.strokeStyle = "#221610"; ctx.lineWidth = 3; ctx.beginPath();
  ctx.moveTo(0, 58); ctx.quadraticCurveTo(W / 2, 104, W, 58); ctx.stroke();
  for (let i = 0; i < 9; i++) {
    const lx = 45 + i * 79, ly = 66 + Math.sin(i / 8 * Math.PI) * 26;
    ctx.fillStyle = ["#f59b23", "#d93a2b", "#0e7c6b"][i % 3];
    ctx.beginPath(); ctx.arc(lx, ly + 12, 10, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#221610"; ctx.lineWidth = 3; ctx.stroke();
  }
  for (let i = 0; i < COLS * ROWS; i++) {
    const c = cellCenter(i);
    const t = targets.find(t => t.cell === i);
    if (t) drawTarget(t, now);
    crate(c.x, c.y);
  }
  particles = particles.filter(p => p.life > 0);
  for (const p of particles) { p.x += p.vx; p.y += p.vy; p.vy += 0.35; p.life -= 0.035;
    ctx.globalAlpha = Math.max(0, p.life); ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill(); }
  ctx.globalAlpha = 1;
  floaters = floaters.filter(f => now - f.born < 750);
  ctx.textAlign = "center"; ctx.font = "900 40px Verdana";
  for (const f of floaters) { const k = (now - f.born) / 750;
    ctx.globalAlpha = 1 - k; ctx.lineWidth = 7; ctx.strokeStyle = "#fffaf0";
    ctx.strokeText(f.text, f.x, f.y - k * 56); ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y - k * 56); }
  ctx.globalAlpha = 1;
  slaps = slaps.filter(s => drawSandal(s, now));
  ctx.restore();
}

function frame(ts) {
  const dt = Math.min(0.05, (ts - lastTs) / 1000 || 0); lastTs = ts; clock += dt * 1000;
  if (state === "playing") {
    timeLeft -= dt;
    const elapsed = ROUND_SECONDS - timeLeft;
    spawnIn -= dt * 1000;
    if (spawnIn <= 0 && targets.length < maxActive(elapsed)) { spawn(elapsed); spawnIn = spawnIntervalMs(elapsed); }
    targets = targets.filter(t => clock - t.born < t.life);
    if (timeLeft <= 0) { timeLeft = 0; end(); }
    syncHud();
  }
  draw(clock);
  requestAnimationFrame(frame);
}

// ---------- share card ----------
async function shareCard() {
  const c = document.createElement("canvas"); c.width = 1080; c.height = 1350;
  const g = c.getContext("2d");
  g.fillStyle = "#fff3d6"; g.fillRect(0, 0, 1080, 1350);
  g.fillStyle = "#e8cf9e";
  for (let x = 30; x < 1080; x += 54) for (let y = 30; y < 1350; y += 54) { g.beginPath(); g.arc(x, y, 5, 0, Math.PI * 2); g.fill(); }
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "#fffaf0" : "#d93a2b"; g.fillRect(i * 135, 0, 135, 90); }
  g.textAlign = "center"; g.fillStyle = "#d93a2b"; g.font = "900 150px Verdana";
  g.fillText("TAPAK!", 540, 300);
  g.fillStyle = "#221610"; g.font = "700 44px Verdana"; g.fillText("SLAP RUSH — SAVE THE SATAY", 540, 368);
  g.font = "900 300px Verdana"; g.fillText(String(score), 540, 700);
  g.font = "700 40px Verdana"; g.fillStyle = "#8a6a45"; g.fillText("POINTS IN 30 SECONDS", 540, 766);
  g.fillStyle = "#0e7c6b"; g.font = "900 74px Verdana"; g.fillText(rankFor(score), 540, 890);
  g.fillStyle = "#221610"; g.font = "400 42px Verdana";
  g.fillText(`${hits} pests slapped · best combo ${bestCombo}`, 540, 980);
  g.fillText("Can your sandal do better?", 540, 1060);
  g.font = "700 36px Verdana"; g.fillStyle = "#8a6a45";
  g.fillText("TAPAK! Slap Rush · by Agung Premana", 540, 1240);
  const blob = await new Promise(r => c.toBlob(r, "image/png"));
  const file = new File([blob], "tapak-score.png", { type: "image/png" });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: "TAPAK! Slap Rush", text: `I scored ${score} — ${rankFor(score)}!` }); return; }
    catch { /* fall through to download */ }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = "tapak-score.png"; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

// ---------- input ----------
function boardPos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H };
}
canvas.addEventListener("pointerdown", e => { e.preventDefault(); const p = boardPos(e); slapAt(p.x, p.y); });
const KEYMAP = "123qweasdzxc".split(""); // 3x4 grid, left hand friendly + numpad row
addEventListener("keydown", e => {
  if (e.code === "Space" || e.code === "Enter") {
    if (state !== "playing") { e.preventDefault(); start(); } return;
  }
  const i = KEYMAP.indexOf(e.key.toLowerCase());
  if (i >= 0 && state === "playing") { const c = cellCenter(i); slapAt(c.x, c.y - 20); }
});
$("play").addEventListener("click", start);
$("again").addEventListener("click", start);
$("share").addEventListener("click", shareCard);
function syncMute() { $("mute").textContent = muted ? "SOUND OFF" : "SOUND ON"; }
$("mute").addEventListener("click", () => { muted = !muted; localStorage.setItem("tapak-muted", muted ? "1" : "0"); syncMute(); });
syncMute();
if (best) $("best-line").textContent = `Your best: ${best} — ${rankFor(best)}`;

// idle menu scene: a few pests peeking so the stall feels alive behind the overlay
for (const [cell, type] of [[1, "rat"], [4, "cat"], [7, "fly"], [10, "roach"]])
  targets.push({ cell, type, born: nowMs(), life: 1e9, hitAt: 0 });
syncHud();
requestAnimationFrame(frame);

// ?demo=1 auto-plays (screenshots / judges' preview); never on by default
if (new URLSearchParams(location.search).has("demo")) {
  setTimeout(start, 300);
  setInterval(() => {
    const t = targets.find(t => t.type !== "cat" && t.type !== "chili");
    if (t && state === "playing") { const c = cellCenter(t.cell); slapAt(c.x, c.y - 20); }
  }, 1500);
}

// test hook (harmless in production)
window.__tapak = { start, slapAt, cellCenter, get state() { return state; },
  get score() { return score; }, get targets() { return targets; } };

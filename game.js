const canvas = document.getElementById("arena");
const ctx = canvas.getContext("2d");
const STORAGE_KEY = "skyline_reflex_booth_v1";
const channel = "BroadcastChannel" in window ? new BroadcastChannel("skyline_booth_sync") : null;

const ui = {
  mode: document.getElementById("modeSelect"),
  soundBtn: document.getElementById("soundBtn"),
  monitorBtn: document.getElementById("monitorBtn"),
  resetBoothBtn: document.getElementById("resetBoothBtn"),
  time: document.getElementById("timeVal"),
  score: document.getElementById("scoreVal"),
  streak: document.getElementById("streakVal"),
  react: document.getElementById("reactVal"),
  acc: document.getElementById("accVal"),
  overlay: document.getElementById("overlay"),
  overlayTitle: document.getElementById("overlayTitle"),
  overlaySub: document.getElementById("overlaySub"),
  summary: document.getElementById("summaryCard"),
  saveRow: document.getElementById("saveRow"),
  playerTag: document.getElementById("playerTag"),
  saveScoreBtn: document.getElementById("saveScoreBtn"),
  startBtn: document.getElementById("startBtn"),
  board: document.getElementById("leaderboardList"),
  exportCsvBtn: document.getElementById("exportCsvBtn")
};

let soundOn = true;
let audioCtx = null;
let state = { running: false, timeLeft: 45, score: 0, streak: 0, maxStreak: 0, hits: 0, shots: 0, reactions: [], targets: [], particles: [], lastFrame: 0 };

if (new URLSearchParams(location.search).get("display") === "leaderboard") {
document.body.classList.add("monitor-only");
}
function beep(freq, dur = 0.07, type = "triangle") {
if (!soundOn) return;
if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
const osc = audioCtx.createOscillator();
const gain = audioCtx.createGain();
osc.type = type;
osc.frequency.value = freq;
gain.gain.setValueAtTime(0.12, audioCtx.currentTime);
gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
osc.connect(gain);
gain.connect(audioCtx.destination);
osc.start();
osc.stop(audioCtx.currentTime + dur);
}
function loadScores() {
try {
const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
if (Array.isArray(raw) && raw.length) return raw;
} catch {}
return [
{ tag: "C9_BLABER", mode: "flick", score: 4850, avgMs: 268, acc: 96, rank: "S+" },
{ tag: "JETBRAINS_DEV", mode: "strafe", score: 4120, avgMs: 305, acc: 92, rank: "S" },
{ tag: "SKYLINE_ACE", mode: "clutch", score: 3690, avgMs: 322, acc: 90, rank: "A" }
];
}
function saveScores(list) {
localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
if (channel) channel.postMessage({ type: "refresh" });
renderBoard();
}
function renderBoard() {
const list = loadScores().sort((a, b) => b.score - a.score).slice(0, 12);
ui.board.innerHTML = list.map((row, idx) =>
<li><span><strong>#${idx + 1} ${row.tag}</strong> · ${row.mode.toUpperCase()} (${row.rank})</span><span><strong>${row.score}</strong> · ${row.avgMs}ms</span></li>
).join("");
}
function spawnTarget(isDecoy = false) {
const r = isDecoy ? 26 : 24 + Math.random() * 10;
const mode = ui.mode.value;
const speed = mode === "strafe" ? (130 + Math.random() * 140) * (Math.random() < 0.5 ? -1 : 1) : 0;
state.targets.push({
x: r + 30 + Math.random() * (canvas.width - 2 * r - 60),
y: r + 30 + Math.random() * (canvas.height - 2 * r - 60),
r,
vx: speed,
vy: mode === "strafe" ? (Math.random() - 0.5) * 120 : 0,
decoy: isDecoy,
born: performance.now(),
ttl: isDecoy ? 2200 : 3200
});
}
function refillTargets() {
const activeGood = state.targets.filter(t => !t.decoy).length;
while (activeGood + state.targets.filter(t => !t.decoy).length < 3) {
spawnTarget(false);
break;
}
while (state.targets.filter(t => !t.decoy).length < 3) spawnTarget(false);
if (ui.mode.value === "clutch" && state.targets.filter(t => t.decoy).length < 2) spawnTarget(true);
}
function addBurst(x, y, color) {
for (let i = 0; i < 12; i++) {
const a = (Math.PI * 2 * i) / 12;
state.particles.push({ x, y, vx: Math.cos(a) * 180, vy: Math.sin(a) * 180, life: 0.35, color });
}
}
function startRun() {
state = { running: true, timeLeft: 45, score: 0, streak: 0, maxStreak: 0, hits: 0, shots: 0, reactions: [], targets: [], particles: [], lastFrame: performance.now() };
ui.overlay.classList.add("hidden");
ui.summary.classList.add("hidden");
ui.saveRow.classList.add("hidden");
refillTargets();
updateHud();
beep(520, 0.09);
requestAnimationFrame(loop);
}
function finishRun() {
state.running = false;
const avgMs = state.reactions.length ? Math.round(state.reactions.reduce((a, b) => a + b, 0) / state.reactions.length) : 0;
const acc = state.shots ? Math.round((state.hits / state.shots) * 100) : 100;
const rank = state.score >= 4500 ? "S+" : state.score >= 3400 ? "S" : state.score >= 2200 ? "A" : "B";
ui.overlayTitle.textContent = RUN COMPLETE — RANK ${rank};
ui.overlaySub.textContent = "Enter your player tag to lock your score onto the offline booth leaderboard.";
ui.summary.innerHTML = Score: <strong>${state.score}</strong> | Avg Reaction: <strong>${avgMs || "--"} ms</strong> | Accuracy: <strong>${acc}%</strong> | Max Streak: <strong>${state.maxStreak}x</strong>;
ui.summary.classList.remove("hidden");
ui.saveRow.classList.remove("hidden");
ui.startBtn.textContent = "PLAY AGAIN (45s)";
ui.overlay.classList.remove("hidden");
beep(660, 0.16);
}
function updateHud() {
const avgMs = state.reactions.length ? Math.round(state.reactions.reduce((a, b) => a + b, 0) / state.reactions.length) : null;
const acc = state.shots ? Math.round((state.hits / state.shots) * 100) : 100;
ui.time.textContent = ${Math.max(0, state.timeLeft).toFixed(1)}s;
ui.score.textContent = state.score;
ui.streak.textContent = ${state.streak}x;
ui.react.textContent = avgMs ? ${avgMs} ms : "-- ms";
ui.acc.textContent = ${acc}%;
}
function loop(now) {
if (!state.running) return;
const dt = (now - state.lastFrame) / 1000;
state.lastFrame = now;
state.timeLeft -= dt;
if (state.timeLeft <= 0) {
state.timeLeft = 0;
updateHud();
finishRun();
return;
}
ctx.clearRect(0, 0, canvas.width, canvas.height);
ctx.strokeStyle = "rgba(56, 189, 248, 0.08)";
for (let gx = 0; gx < canvas.width; gx += 45) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, canvas.height); ctx.stroke(); }
for (let gy = 0; gy < canvas.height; gy += 45) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(canvas.width, gy); ctx.stroke(); }
state.targets = state.targets.filter(t => now - t.born < t.ttl);
refillTargets();
for (const t of state.targets) {
t.x += t.vx * dt;
t.y += t.vy * dt;
if (t.x < t.r + 12 || t.x > canvas.width - t.r - 12) t.vx *= -1;
if (t.y < t.r + 12 || t.y > canvas.height - t.r - 12) t.vy *= -1;
ctx.beginPath();
ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
ctx.fillStyle = t.decoy ? "rgba(239, 68, 68, 0.85)" : "rgba(0, 174, 239, 0.88)";
ctx.fill();
ctx.lineWidth = 3;
ctx.strokeStyle = t.decoy ? "#fecaca" : "#e0f2fe";
ctx.stroke();
ctx.beginPath();
ctx.arc(t.x, t.y, t.r * 0.35, 0, Math.PI * 2);
ctx.fillStyle = "#ffffff";
ctx.fill();
}
state.particles = state.particles.filter(p => (p.life -= dt) > 0);
for (const p of state.particles) {
p.x += p.vx * dt;
p.y += p.vy * dt;
ctx.fillStyle = p.color;
ctx.fillRect(p.x, p.y, 4, 4);
}
updateHud();
requestAnimationFrame(loop);
}
canvas.addEventListener("pointerdown", (e) => {
if (!state.running) return;
const rect = canvas.getBoundingClientRect();
const mx = ((e.clientX - rect.left) / rect.width) * canvas.width;
const my = ((e.clientY - rect.top) / rect.height) * canvas.height;
state.shots++;
for (let i = state.targets.length - 1; i >= 0; i--) {
const t = state.targets[i];
if (Math.hypot(mx - t.x, my - t.y) <= t.r) {
state.targets.splice(i, 1);
if (t.decoy) {
state.streak = 0;
state.score = Math.max(0, state.score - 200);
addBurst(t.x, t.y, "#ef4444");
beep(160, 0.14, "sawtooth");
} else {
const reactMs = Math.max(90, Math.round(performance.now() - t.born));
state.reactions.push(reactMs);
state.hits++;
state.streak++;
state.maxStreak = Math.max(state.maxStreak, state.streak);
const speedBonus = Math.max(40, 260 - Math.floor(reactMs / 6));
state.score += speedBonus + Math.min(150, state.streak * 10);
addBurst(t.x, t.y, "#38bdf8");
beep(440 + Math.min(400, state.streak * 20), 0.06);
}
refillTargets();
updateHud();
return;
}
}
state.streak = 0;
beep(210, 0.05, "sine");
updateHud();
});
ui.startBtn.addEventListener("click", startRun);
ui.resetBoothBtn.addEventListener("click", () => {
state.running = false;
ui.overlayTitle.textContent = "READY FOR NEXT CHALLENGER";
ui.overlaySub.textContent = "Clean booth session reset. Click START 45s RUN when player is ready.";
ui.summary.classList.add("hidden");
ui.saveRow.classList.add("hidden");
ui.startBtn.textContent = "START 45s RUN";
ui.overlay.classList.remove("hidden");
});
ui.soundBtn.addEventListener("click", () => {
soundOn = !soundOn;
ui.soundBtn.textContent = Sound: ${soundOn ? "ON" : "OFF"};
});
ui.monitorBtn.addEventListener("click", () => window.open("?display=leaderboard", "_blank"));
ui.saveScoreBtn.addEventListener("click", () => {
const tag = (ui.playerTag.value.trim() || "BOOTH_GUEST").toUpperCase();
const avgMs = state.reactions.length ? Math.round(state.reactions.reduce((a, b) => a + b, 0) / state.reactions.length) : 300;
const acc = state.shots ? Math.round((state.hits / state.shots) * 100) : 100;
const rank = state.score >= 4500 ? "S+" : state.score >= 3400 ? "S" : state.score >= 2200 ? "A" : "B";
const list = loadScores();
list.push({ tag, mode: ui.mode.value, score: state.score, avgMs, acc, rank });
saveScores(list);
ui.saveRow.classList.add("hidden");
ui.playerTag.value = "";
});
ui.exportCsvBtn.addEventListener("click", () => {
const rows = [["Rank", "Player", "Mode", "Score", "AvgReactionMs", "AccuracyPct"]];
loadScores().sort((a, b) => b.score - a.score).forEach((r, i) => rows.push([i + 1, r.tag, r.mode, r.score, r.avgMs, r.acc]));
const blob = new Blob([rows.map(r => r.join(",")).join("\n")], { type: "text/csv" });
const a = document.createElement("a");
a.href = URL.createObjectURL(blob);
a.download = "skyline-booth-leaderboard.csv";
a.click();
});
if (channel) channel.onmessage = renderBoard;
renderBoard();

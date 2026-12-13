"use strict";
/* Senja di Dermaga — Dawnlight Angler.
   A complete dawn-to-dusk fishing day on a hand-drawn canvas lake:
   aim + power cast -> bobber watch -> strike timing -> tension reel fight
   -> catch card, logbook, upgrade shop, day target. No assets, no network. */

const W = 1280, H = 720, WATER_Y = 392;
const canvas = document.getElementById("lake");
const ctx = canvas.getContext("2d");

/* ---------- deterministic RNG (seeded for screenshots) ---------- */
const params = new URLSearchParams(location.search);
let rngState = (parseInt(params.get("seed") || "7", 10) >>> 0) || 7;
function rnd() { // mulberry32
  rngState |= 0; rngState = (rngState + 0x6D2B79F5) | 0;
  let t = Math.imul(rngState ^ (rngState >>> 15), 1 | rngState);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const rr = (a, b) => a + rnd() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;

/* ---------- game state ---------- */
const DAY_LEN = 180;               // seconds, dawn -> dusk
const G = {
  mode: "title",                   // title|aim|charge|fly|wait|bite|reel|caught|log|help|pause|dayend
  prevMode: "aim",
  t: 0, dayT: 0, day: 1,
  coins: 0, score: 0, target: 900, streak: 0, bestStreak: 0,
  casts: 0, caught: 0, escaped: 0,
  log: [],                         // {species, kg, coins, score}
  upgrades: { rod: 0, bait: 0, line: 0 },
  power: 0, powerDir: 1, aimX: 880,
  bobber: null,                    // {x,y,vx,vy,landed}
  fishOn: null,                    // hooked / approaching fish
  waitT: 0, biteAt: 0, biteWindow: 0, nibbles: 0,
  tension: 0.45, reelDist: 1, fishEnergy: 1, surge: 0, surgeT: 0,
  holding: false, message: "", messageT: 0, messageColor: "#fff",
  card: null, cardT: 0,
  ripples: [], particles: [], floaters: [],
  ambient: [], birds: [], clouds: [], stars: [],
  shake: 0, flash: 0,
};
const SHOP = [
  { key:"rod",  name:"Carbon Rod", icon:"🎣",
    desc:"Reel faster, calmer tension", costs:[120, 300, 650] },
  { key:"bait", name:"Glow Bait", icon:"✨",
    desc:"Bites sooner, rarer fish", costs:[100, 260, 560] },
  { key:"line", name:"Braided Line", icon:"🧵",
    desc:"Wider green zone, fewer snaps", costs:[110, 280, 600] },
];

/* ambient life, seeded so screenshots are stable */
for (let i = 0; i < 90; i++) G.stars.push({ x: rnd() * W, y: rnd() * 210, r: rr(0.6, 1.8), p: rr(0, 6.28) });
for (let i = 0; i < 7; i++) G.clouds.push({ x: rnd() * W, y: rr(104, 196), s: rr(0.55, 1.25), v: rr(2, 7) });
for (let i = 0; i < 5; i++) G.birds.push({ x: rr(80, 1180), y: rr(70, 200), v: rr(14, 30), p: rr(0, 6.28), s: rr(0.7, 1.2) });
for (let i = 0; i < 14; i++) {
  const sp = SPECIES[(rnd() * 7) | 0];
  G.ambient.push({ sp, x: rr(420, 1240), y: rr(WATER_Y + 46, 660),
    dir: rnd() < 0.5 ? -1 : 1, v: rr(14, 38), s: rr(0.5, 1.15), p: rr(0, 6.28) });
}

function say(msg, color, dur) {
  G.message = msg; G.messageColor = color || "#fff"; G.messageT = dur || 2.4;
}
function addRipple(x, y, big) {
  G.ripples.push({ x, y, r: big ? 10 : 5, max: big ? 90 : 52, a: 0.75 });
}
function splash(x, y, n, color) {
  for (let i = 0; i < n; i++)
    G.particles.push({ x, y, vx: rr(-90, 90), vy: rr(-260, -60),
      g: 620, life: rr(0.35, 0.8), t: 0, r: rr(1.6, 4.2),
      color: color || "rgba(220,245,255,0.95)" });
}
function sparkle(x, y, n, color) {
  for (let i = 0; i < n; i++)
    G.particles.push({ x: x + rr(-40, 40), y: y + rr(-30, 30),
      vx: rr(-26, 26), vy: rr(-70, -18), g: -30, life: rr(0.6, 1.3), t: 0,
      r: rr(1.8, 4.6), color: color || "#ffd166", star: true });
}
function floater(x, y, text, color) {
  G.floaters.push({ x, y, text, color: color || "#ffd166", t: 0 });
}

/* ---------- fish picking: deeper cast + better bait = rarer ---------- */
function pickFish(depth01) {
  const luck = depth01 * 0.75 + G.upgrades.bait * 0.16 + rnd() * 0.55;
  const weights = SPECIES.map(sp => {
    const rarityW = [26, 26, 15, 15, 8, 8, 3.4, 2.6, 0.9, 0.55][SPECIES.indexOf(sp)];
    const depthFit = 1 - Math.abs(sp.depth - depth01) * 0.85;
    const luckBoost = sp.rarity >= 3 ? (0.25 + luck * 1.5) : 1;
    return Math.max(0.05, rarityW * depthFit * luckBoost);
  });
  let sum = weights.reduce((a, b) => a + b, 0), roll = rnd() * sum, idx = 0;
  while (roll > weights[idx]) { roll -= weights[idx]; idx++; }
  const sp = SPECIES[idx];
  const kg = +(sp.kg[0] + Math.pow(rnd(), 1.6) * (sp.kg[1] - sp.kg[0])).toFixed(2);
  const coins = Math.max(3, Math.round(kg * sp.value * (1 + sp.rarity * 0.12)));
  return { sp, kg, coins, score: coins * 2 + sp.rarity * 40 };
}

/* ---------- flow ---------- */
function startDay() {
  G.mode = "aim"; G.dayT = 0; G.score = 0; G.streak = 0; G.casts = 0;
  G.caught = 0; G.escaped = 0; G.log = []; G.bobber = null; G.fishOn = null;
  G.card = null; G.target = 700 + G.day * 200;
  say("Dawn breaks over Lake Senja — target " + G.target + " pts. Hold to cast!", "#ffe9b8", 3.2);
}
function beginCharge() {
  if (G.mode !== "aim") return;
  G.mode = "charge"; G.power = 0; G.powerDir = 1;
}
function releaseCast() {
  if (G.mode !== "charge") return;
  const p = G.power;
  G.casts++;
  const tx = 470 + p * 740;                       // landing x by power
  const sx = rodTip().x, sy = rodTip().y;
  const flight = 0.85 + p * 0.55;
  G.bobber = { x: sx, y: sy, vx: (tx - sx) / flight,
    vy: (WATER_Y + 14 - sy) / flight - 0.5 * 900 * flight, landed: false, tx };
  G.mode = "fly";
  LakeAudio.cast();
}
function landBobber() {
  const b = G.bobber;
  b.landed = true; b.y = WATER_Y + 14;
  addRipple(b.x, b.y, true); splash(b.x, b.y, 16);
  LakeAudio.splash(false);
  const depth01 = clamp((b.x - 470) / 740, 0, 1);
  G.fishOn = pickFish(depth01);
  G.fishOn.x = b.x + rr(150, 260) * (rnd() < 0.5 ? -1 : 1);
  G.fishOn.y = WATER_Y + rr(70, 150);
  G.fishOn.depth01 = depth01;
  G.waitT = 0; G.nibbles = 0;
  G.biteAt = rr(2.6, 5.6) / (1 + G.upgrades.bait * 0.35);
  G.mode = "wait";
  say(depth01 > 0.75 ? "Deep water… something big lives out there."
      : depth01 > 0.4 ? "A good cast. Watch the bobber…"
      : "Shallow cast — small fish, quick bites.", "#d8ecff", 2.2);
}
function startBite() {
  G.mode = "bite";
  G.biteWindow = 0.95 - G.fishOn.sp.rarity * 0.07;
  addRipple(G.bobber.x, G.bobber.y, true);
  splash(G.bobber.x, G.bobber.y, 22);
  LakeAudio.bite();
}
function strike() {
  if (G.mode === "bite") {
    G.mode = "reel";
    G.tension = 0.5; G.reelDist = 1; G.fishEnergy = 1;
    G.surge = 0; G.surgeT = rr(0.8, 1.6);
    splash(G.bobber.x, G.bobber.y, 30);
    LakeAudio.hook(); LakeAudio.splash(true);
    say("HOOKED! " + G.fishOn.sp.name + " — hold to reel, ease off in the red!", "#ffd166", 2.6);
  } else if (G.mode === "wait") {
    scareFish("Too soon! You yanked the bait away.");
  }
}
function scareFish(msg) {
  G.escaped++; G.streak = 0;
  if (G.bobber) { splash(G.bobber.x, G.bobber.y, 12); }
  G.bobber = null; G.fishOn = null; G.mode = "aim";
  LakeAudio.escape();
  say(msg, "#ffb3a0", 2.4);
}
function landFish() {
  const f = G.fishOn;
  G.streak++; G.bestStreak = Math.max(G.bestStreak, G.streak);
  const comboBonus = Math.min(0.5, (G.streak - 1) * 0.1);
  const coins = Math.round(f.coins * (1 + comboBonus));
  const score = Math.round(f.score * (1 + comboBonus));
  G.coins += coins; G.score += score; G.caught++;
  G.log.unshift({ species: f.sp, kg: f.kg, coins, score });
  G.card = { fish: f, coins, score, combo: G.streak };
  G.cardT = 0; G.mode = "caught";
  G.bobber = null;
  splash(430, WATER_Y + 10, 42);
  sparkle(430, WATER_Y - 90, f.sp.rarity >= 3 ? 46 : 22,
          RARITY[f.sp.rarity].color);
  floater(430, WATER_Y - 170, "+" + coins + " coins", "#ffd166");
  if (G.streak >= 2) floater(430, WATER_Y - 205, "COMBO x" + G.streak + "!", "#8fd694");
  LakeAudio.catchJingle(f.sp.rarity); LakeAudio.coin();
  G.flash = f.sp.rarity >= 3 ? 0.35 : 0.12;
}
function endDay() {
  G.mode = "dayend"; G.bobber = null; G.fishOn = null;
  LakeAudio.dayEnd(G.score >= G.target);
}

/* ---------- update ---------- */
function update(dt) {
  G.t += dt;
  if (G.messageT > 0) G.messageT -= dt;
  if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 2.2);
  if (G.flash > 0) G.flash = Math.max(0, G.flash - dt);
  for (const c of G.clouds) { c.x += c.v * dt; if (c.x > W + 220) c.x = -220; }
  for (const b of G.birds) { b.x += b.v * dt; b.y += Math.sin(G.t * 1.4 + b.p) * 9 * dt;
    if (b.x > W + 60) { b.x = -60; b.y = rr(70, 200); } }
  for (const a of G.ambient) {
    a.x += a.dir * a.v * dt;
    if (a.x > 1260) a.dir = -1; if (a.x < 400) a.dir = 1;
  }
  G.ripples = G.ripples.filter(r => (r.r += dt * 62) < r.max);
  G.particles = G.particles.filter(p => {
    p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt;
    return p.t < p.life;
  });
  G.floaters = G.floaters.filter(f => (f.t += dt) < 1.9);

  const fishing = ["aim","charge","fly","wait","bite","reel","caught"].includes(G.mode);
  if (fishing) {
    G.dayT += dt;
    if (G.dayT >= DAY_LEN && G.mode !== "caught") { endDay(); return; }
  }

  if (G.mode === "charge") {
    G.power += G.powerDir * dt * 0.95;
    if (G.power >= 1) { G.power = 1; G.powerDir = -1; }
    if (G.power <= 0) { G.power = 0; G.powerDir = 1; }
  }
  if (G.mode === "fly" && G.bobber) {
    const b = G.bobber;
    b.vy += 900 * dt; b.x += b.vx * dt; b.y += b.vy * dt;
    if (b.y >= WATER_Y + 14 && b.vy > 0) landBobber();
  }
  if ((G.mode === "wait" || G.mode === "bite") && G.fishOn && G.bobber) {
    const f = G.fishOn;
    const tx = G.bobber.x + Math.sin(G.t * 2.1) * 26;
    f.x = lerp(f.x, tx, dt * (G.mode === "bite" ? 4 : 0.55));
    f.y = lerp(f.y, WATER_Y + 58 + Math.sin(G.t * 3) * 7, dt * 1.4);
    if (rnd() < dt * 0.7) addRipple(G.bobber.x + rr(-30, 30), WATER_Y + 14, false);
  }
  if (G.mode === "wait") {
    G.waitT += dt;
    const nibbleAt = G.biteAt * (0.45 + G.nibbles * 0.22);
    if (G.waitT > nibbleAt && G.nibbles < 2) {
      G.nibbles++; addRipple(G.bobber.x, G.bobber.y, false);
      LakeAudio.nibble(); say("…a nibble. Wait for the plunge!", "#cfe6ff", 1.1);
    }
    if (G.waitT >= G.biteAt) startBite();
  }
  if (G.mode === "bite") {
    G.biteWindow -= dt;
    if (G.biteWindow <= 0) scareFish("It spat the hook — strike faster next time!");
  }
  if (G.mode === "reel" && G.fishOn) updateReel(dt);
  if (G.mode === "caught") {
    G.cardT += dt;
    if (rnd() < dt * 6) sparkle(430 + rr(-90, 90), WATER_Y - rr(40, 190), 3,
                                 RARITY[G.card.fish.sp.rarity].color);
  }
}

function updateReel(dt) {
  const f = G.fishOn, fight = f.sp.fight;
  G.surgeT -= dt;
  if (G.surgeT <= 0) {
    G.surge = rnd() < 0.62 ? rr(0.5, 1) * fight : -rr(0.2, 0.55);
    G.surgeT = rr(0.7, 1.7) / (0.7 + fight * 0.4);
    if (G.surge > 0.7) { splash(f.x, WATER_Y + 12, 14); LakeAudio.splash(false); }
  }
  const rodCalm = 1 - G.upgrades.rod * 0.16;
  if (G.holding) {
    G.tension += dt * (0.52 + G.surge * 0.55) * rodCalm;
    G.reelDist -= dt * (0.165 + G.upgrades.rod * 0.035) *
      (G.tension > 0.82 ? 0.35 : 1);
    if (rnd() < dt * 14) LakeAudio.reel();
  } else {
    G.tension -= dt * (0.62 - G.surge * 0.3);
    G.reelDist += dt * 0.02 * fight;             // fish takes line back
  }
  G.tension = clamp(G.tension, 0, 1.08);
  G.reelDist = clamp(G.reelDist, 0, 1);
  const greenLo = 0.30 - G.upgrades.line * 0.045;
  const greenHi = 0.78 + G.upgrades.line * 0.05;
  if (G.tension >= 1) {
    G.shake = 0.7; LakeAudio.snap();
    scareFish("SNAP! The line broke under the strain.");
    return;
  }
  if (G.tension <= 0.02 && G.reelDist > 0.12) {
    scareFish("Too much slack — the hook slipped free.");
    return;
  }
  if (G.tension > greenHi && rnd() < dt * 5) LakeAudio.strain();
  G.fishEnergy = clamp(G.reelDist, 0, 1);
  const targetX = lerp(452, G.bobber ? G.bobber.x : 900, G.reelDist);
  f.x = lerp(f.x, targetX + Math.sin(G.t * 6.5) * 34 * fight, dt * 3.2);
  f.y = WATER_Y + 34 + Math.abs(Math.sin(G.t * 4.2)) * -26 +
        Math.sin(G.t * 7) * 9;
  if (rnd() < dt * (2 + fight * 3)) {
    splash(f.x, WATER_Y + 10, 8); addRipple(f.x, WATER_Y + 14, false);
  }
  if (G.reelDist <= 0.015) landFish();
}

/* ---------- main draw ---------- */
function draw() {
  ctx.save();
  if (G.shake > 0)
    ctx.translate((rnd() - 0.5) * G.shake * 16, (rnd() - 0.5) * G.shake * 12);
  drawSky();
  drawWater();
  drawAmbientFish();
  drawDock();
  drawHookedFish();
  drawAngler();
  drawLineAndBobber();
  drawEffects();
  ctx.restore();
  if (G.mode !== "title") drawHUD();
  drawPowerMeter();
  drawTensionMeter();
  drawCatchCard();
  drawLogShop();
  drawTitle();
  drawHelp();
  drawDayEnd();
}

/* ---------- input ---------- */
function press() {
  LakeAudio.unlock();
  if (G.mode === "title") { startDay(); return; }
  if (G.mode === "dayend") { G.day++; startDay(); return; }
  if (G.mode === "help" || G.mode === "pause") { G.mode = G.prevMode; return; }
  if (G.mode === "caught") { G.card = null; G.fishOn = null; G.mode = "aim"; return; }
  if (G.mode === "aim") { beginCharge(); return; }
  if (G.mode === "wait" || G.mode === "bite") { strike(); return; }
  if (G.mode === "reel") G.holding = true;
}
function release() {
  if (G.mode === "charge") releaseCast();
  G.holding = false;
}
function canvasPos(ev) {
  const r = canvas.getBoundingClientRect();
  return { x: (ev.clientX - r.left) / r.width * W,
           y: (ev.clientY - r.top) / r.height * H };
}
canvas.addEventListener("pointerdown", ev => {
  ev.preventDefault();
  const p = canvasPos(ev);
  if (G.mode === "log") {
    for (const s of shopRects) {
      if (p.x >= s.x && p.x <= s.x + s.w && p.y >= s.y && p.y <= s.y + s.h) {
        buyUpgrade(s.item); return;
      }
    }
    if (p.x < 96 || p.x > 1184 || p.y < 84 || p.y > 636) G.mode = G.prevMode;
    return;
  }
  press();
});
window.addEventListener("pointerup", release);
canvas.addEventListener("pointermove", ev => { G.aimX = canvasPos(ev).x; });
window.addEventListener("keydown", ev => {
  if (ev.repeat) return;
  const k = ev.key.toLowerCase();
  if (k === " " || k === "enter") { ev.preventDefault(); press(); }
  else if (k === "l") toggleLog();
  else if (k === "h") {
    if (G.mode === "help") G.mode = G.prevMode;
    else if (!["title","dayend","log"].includes(G.mode)) { G.prevMode = G.mode; G.mode = "help"; }
  }
  else if (k === "p") {
    if (G.mode === "pause") G.mode = G.prevMode;
    else if (!["title","dayend","log","help"].includes(G.mode)) { G.prevMode = G.mode; G.mode = "pause"; }
  }
  else if (k === "m") { LakeAudio.unlock(); LakeAudio.toggleMute(); }
  else if (k === "escape") {
    if (["log","help","pause"].includes(G.mode)) G.mode = G.prevMode;
  }
});
window.addEventListener("keyup", ev => {
  if (ev.key === " ") { ev.preventDefault(); release(); }
});
function toggleLog() {
  if (G.mode === "log") { G.mode = G.prevMode; return; }
  if (["title","dayend","help","pause"].includes(G.mode)) return;
  G.prevMode = G.mode === "caught" ? "aim" : G.mode;
  if (G.mode === "caught") { G.card = null; G.fishOn = null; }
  G.mode = "log";
}
function buyUpgrade(item) {
  const lvl = G.upgrades[item.key];
  if (lvl >= 3) { LakeAudio.denied(); return; }
  const cost = item.costs[lvl];
  if (G.coins < cost) {
    LakeAudio.denied();
    say("Not enough coins — catch more fish first!", "#ffb3a0", 2);
    return;
  }
  G.coins -= cost; G.upgrades[item.key]++;
  LakeAudio.buy();
  sparkle(920, 300, 26, "#8fd694");
  say(item.name + " equipped! (Lv " + G.upgrades[item.key] + ")",
      "#8fd694", 2.4);
}

/* ---------- deterministic screenshot states (?shot=...&seed=n) ---------- */
function seedDemoDay() {
  G.coins = 486; G.score = 1240; G.target = 900; G.streak = 3; G.bestStreak = 4;
  G.casts = 9; G.caught = 6; G.escaped = 1; G.dayT = 74;
  G.upgrades = { rod: 1, bait: 1, line: 1 };
  const demo = [[5,2.84],[3,1.92],[6,2.35],[1,0.86],[4,2.61],[2,1.18]];
  G.log = demo.map(([i, kg]) => {
    const sp = SPECIES[i];
    const coins = Math.round(kg * sp.value * (1 + sp.rarity * 0.12));
    return { species: sp, kg, coins, score: coins * 2 + sp.rarity * 40 };
  });
}
function applyShot(name) {
  seedDemoDay();
  if (name === "cast") {
    G.mode = "wait";
    G.bobber = { x: 1015, y: WATER_Y + 14, landed: true };
    G.fishOn = { sp: SPECIES[6], kg: 3.42, coins: 455, score: 1030,
                 x: 905, y: WATER_Y + 66, depth01: 0.74 };
    G.nibbles = 1;
    for (let i = 0; i < 5; i++) addRipple(1015, WATER_Y + 14, i === 0);
    say("Deep water… a Lantern Koi circles the bobber!", "#ffe9b8", 99);
  } else if (name === "hooked") {
    G.mode = "reel"; G.holding = true;
    G.bobber = { x: 980, y: WATER_Y + 14, landed: true };
    G.fishOn = { sp: SPECIES[9], kg: 4.87, coins: 1860, score: 3880,
                 x: 852, y: WATER_Y + 30, depth01: 0.92 };
    G.tension = 0.63; G.reelDist = 0.46;
    splash(852, WATER_Y + 8, 30); addRipple(852, WATER_Y + 14, true);
    say("HOOKED! Moonwhisker Koi — keep tension in the green!", "#ffd166", 99);
  } else if (name === "catch") {
    G.mode = "caught";
    const f = { sp: SPECIES[6], kg: 3.42, coins: 455, score: 1030 };
    G.fishOn = f;
    G.card = { fish: f, coins: 546, score: 1236, combo: 3 };
    G.cardT = 0.9; G.score = 1786; G.coins = 1032; G.caught = 7;
    G.log.unshift({ species: f.sp, kg: f.kg, coins: 546, score: 1236 });
    splash(468, WATER_Y + 8, 34);
    sparkle(468, WATER_Y - 150, 30, "#c792ff");
    floater(468, WATER_Y - 230, "+546 coins", "#ffd166");
    floater(468, WATER_Y - 264, "COMBO x3!", "#8fd694");
  } else if (name === "log") {
    G.prevMode = "aim"; G.mode = "log";
    G.bobber = null; G.fishOn = null;
  } else {
    G.mode = "title";
  }
}

/* ---------- boot + loop ---------- */
const shotName = params.get("shot");
if (shotName) applyShot(shotName);
let lastTs = performance.now();
function frame(ts) {
  const dt = Math.min(0.05, (ts - lastTs) / 1000);
  lastTs = ts;
  if (!["pause","help","log"].includes(G.mode)) update(dt);
  else { G.t += dt; if (G.messageT > 0) G.messageT -= dt; }
  // screenshot states hold their pose: pin the demo values each frame
  if (shotName === "hooked") { G.tension = 0.63; G.reelDist = 0.46;
    if (G.fishOn) { G.fishOn.x = 852 + Math.sin(G.t * 6.5) * 20; } }
  if (shotName === "cast" && G.fishOn) {
    G.fishOn.x = 905 + Math.sin(G.t * 1.8) * 34;
    G.fishOn.y = WATER_Y + 66 + Math.sin(G.t * 2.6) * 8;
    G.waitT = 0; G.biteAt = 999;
  }
  if (shotName === "catch") G.cardT = Math.min(G.cardT, 1.15);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

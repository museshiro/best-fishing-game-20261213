"use strict";
/* Dawnlight Angler — line & bobber, HUD, meters, catch card,
   logbook + shop, title / help / pause / day-end overlays. */

function drawLineAndBobber() {
  const tip = rodTip();
  let end = null;
  if (G.mode === "reel" && G.fishOn) end = { x: G.fishOn.x + 30, y: G.fishOn.y - 6 };
  else if (G.bobber) end = { x: G.bobber.x, y: G.bobber.y - 6 };
  else if (["aim","charge","title"].includes(G.mode))
    end = { x: tip.x + 16, y: tip.y + 74 + Math.sin(G.t * 2) * 5 };
  if (!end) return;
  const taut = G.mode === "reel" ? clamp(G.tension, 0, 1) : 0;
  const sag = lerp(90, 6, taut) + Math.abs(end.x - tip.x) * 0.1 * (1 - taut);
  ctx.strokeStyle = G.mode === "reel" && G.tension > 0.82
    ? "rgba(255,120,90,0.95)" : "rgba(245,250,255,0.85)";
  ctx.lineWidth = G.mode === "reel" ? 2.2 : 1.6;
  ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + end.x) / 2, Math.max(tip.y, end.y) + sag * 0.4, end.x, end.y);
  ctx.stroke();

  if (G.bobber && G.mode !== "reel") {
    const b = G.bobber;
    const dip = G.mode === "bite" ? 13 + Math.sin(G.t * 26) * 3
      : G.mode === "wait" && G.nibbles > 0 ? Math.max(0, Math.sin(G.t * 5)) * 4 : 0;
    const by = b.y + (b.landed ? Math.sin(G.t * 2.6) * 3 + dip : 0);
    ctx.save(); ctx.translate(b.x, by);
    if (b.landed) { ctx.fillStyle = "rgba(12,40,58,0.3)";
      ctx.beginPath(); ctx.ellipse(2, 9, 15, 4, 0, 0, 6.29); ctx.fill(); }
    ctx.fillStyle = "#f4f1e8";
    ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI); ctx.fill();
    ctx.fillStyle = "#e84f35";
    ctx.beginPath(); ctx.arc(0, 0, 11, Math.PI, 0); ctx.fill();
    ctx.fillStyle = "#ffd166"; ctx.fillRect(-1.8, -24, 3.6, 15);
    ctx.beginPath(); ctx.arc(0, -26, 4.4, 0, 6.29); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    ctx.beginPath(); ctx.arc(-4, -5, 3.4, 0, 6.29); ctx.fill();
    ctx.restore();
    if (G.mode === "bite") {
      const pop = 1 + Math.sin(G.t * 18) * 0.12;
      ctx.save(); ctx.translate(b.x, by - 74); ctx.scale(pop, pop);
      ctx.fillStyle = "#e84f35";
      ctx.beginPath(); ctx.arc(0, 0, 27, 0, 6.29); ctx.fill();
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 3.4; ctx.stroke();
      text("!", 0, 2, 40, "#fff", "center", "900", "Arial, sans-serif");
      ctx.restore();
      textShadow("STRIKE!", b.x, by - 122, 25, "#ffd166", "center", "900");
    }
  }
  // aim guide while charging / aiming
  if (G.mode === "aim" || G.mode === "charge") {
    const p = G.mode === "charge" ? G.power : 0.45;
    const tx = 470 + p * 740;
    ctx.fillStyle = "rgba(255,255,255,0.8)";
    for (let i = 1; i <= 9; i++) {
      const t = i / 10;
      const x = lerp(tip.x, tx, t);
      const y = lerp(tip.y, WATER_Y + 14, t) - Math.sin(t * Math.PI) * (120 + p * 130);
      ctx.globalAlpha = 0.75 - t * 0.45;
      ctx.beginPath(); ctx.arc(x, y, 3.6 - t * 1.4, 0, 6.29); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = "rgba(255,209,102,0.9)"; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(tx, WATER_Y + 16, 34 + Math.sin(G.t * 4) * 5, 9, 0, 0, 6.29); ctx.stroke();
    textShadow(p > 0.75 ? "deep water — rare fish" : p > 0.4 ? "mid water" : "shallows",
               tx, WATER_Y + 44, 16, "#ffe9b8", "center", "700");
  }
}

function drawHookedFish() {
  if (!G.fishOn) return;
  const f = G.fishOn;
  const len = 92 + f.kg * 26;
  if (G.mode === "wait" || G.mode === "bite") {
    const dir = G.bobber && f.x < G.bobber.x ? 1 : -1;
    drawFish(f.sp, f.x, f.y, len, dir, { alpha: 0.92, phase: 1.3 });
    ctx.fillStyle = "rgba(10,32,48,0.25)";
    ctx.beginPath(); ctx.ellipse(f.x, f.y + 34, len * 0.42, 9, 0, 0, 6.29); ctx.fill();
  } else if (G.mode === "reel") {
    const leap = Math.max(0, Math.sin(G.t * 4.2)) * (f.sp.rarity >= 2 ? 1 : 0.55);
    drawFish(f.sp, f.x, f.y - leap * 46, len, -1,
             { thrash: true, angle: Math.sin(G.t * 9) * 0.3 - leap * 0.35, phase: 0.6 });
    if (f.sp.rarity >= 3) sparkleTrail(f);
  }
}
function sparkleTrail(f) {
  ctx.fillStyle = RARITY[f.sp.rarity].color;
  for (let i = 0; i < 5; i++) {
    ctx.globalAlpha = 0.5 - i * 0.09;
    ctx.beginPath();
    ctx.arc(f.x + 40 + i * 22, f.y + Math.sin(G.t * 8 + i * 1.8) * 16, 3.4 - i * 0.4, 0, 6.29);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawEffects() {
  for (const r of G.ripples) {
    ctx.strokeStyle = "rgba(225,248,255," + r.a * (1 - r.r / r.max) + ")";
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.26, 0, 0, 6.29); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r * 0.62, r.r * 0.16, 0, 0, 6.29); ctx.stroke();
  }
  for (const p of G.particles) {
    ctx.globalAlpha = 1 - p.t / p.life;
    ctx.fillStyle = p.color;
    if (p.star) {
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(G.t * 4 + p.x);
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4, rad = i % 2 ? p.r * 0.45 : p.r * 1.5;
        ctx[i ? "lineTo" : "moveTo"](Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath(); ctx.fill(); ctx.restore();
    } else {
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.29); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  for (const f of G.floaters) {
    ctx.globalAlpha = 1 - f.t / 1.9;
    textShadow(f.text, f.x, f.y - f.t * 46, 27, f.color, "center", "900");
  }
  ctx.globalAlpha = 1;
  if (G.flash > 0) {
    ctx.fillStyle = "rgba(255,230,170," + G.flash * 0.55 + ")";
    ctx.fillRect(0, 0, W, H);
  }
}

/* ---------- HUD ---------- */
function drawHUD() {
  // top bar
  const g = ctx.createLinearGradient(0, 0, 0, 66);
  g.addColorStop(0, "rgba(13,22,42,0.96)"); g.addColorStop(1, "rgba(13,22,42,0.9)");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, 64);
  ctx.fillStyle = "rgba(255,209,102,0.5)"; ctx.fillRect(0, 64, W, 2);
  text("🌅 Dawnlight Angler", 22, 33, 23, "#ffe9b8", "left", "800");
  text("Day " + G.day, 268, 33, 19, "#a9c6d4", "left", "700");
  // sun clock
  const frac = clamp(G.dayT / DAY_LEN, 0, 1);
  roundRect(348, 24, 210, 17, 9); ctx.fillStyle = "rgba(255,255,255,0.16)"; ctx.fill();
  const sg = ctx.createLinearGradient(348, 0, 558, 0);
  sg.addColorStop(0, "#ffd166"); sg.addColorStop(1, "#e8763a");
  roundRect(348, 24, 210 * frac, 17, 9); ctx.fillStyle = sg; ctx.fill();
  text("☀", 348 + 210 * frac, 33, 19, "#fff3cf", "center", "900");
  const left = Math.max(0, DAY_LEN - G.dayT);
  text(Math.floor(left / 60) + ":" + String(Math.floor(left % 60)).padStart(2, "0"),
       578, 33, 19, "#fff", "left", "800");
  // score vs target
  text("Score", 668, 22, 14, "#a9c6d4", "left", "700");
  text(G.score + " / " + G.target, 668, 45, 22,
       G.score >= G.target ? "#8fd694" : "#fff", "left", "900");
  roundRect(668, 56, 150, 5, 3); ctx.fillStyle = "rgba(255,255,255,0.18)"; ctx.fill();
  roundRect(668, 56, 150 * clamp(G.score / G.target, 0, 1), 5, 3);
  ctx.fillStyle = "#8fd694"; ctx.fill();
  // coins / streak / catches
  text("🪙 " + G.coins, 852, 33, 23, "#ffd166", "left", "900");
  text("🔥 x" + G.streak, 972, 33, 21, G.streak >= 2 ? "#ffb35c" : "#8fa3bd", "left", "900");
  text("🐟 " + G.caught, 1062, 33, 21, "#d8ecff", "left", "900");
  text(LakeAudio.muted ? "🔇 M" : "🔊 M", 1216, 33, 18, "#a9c6d4", "center", "700");
  // bottom hint
  const hints = {
    aim: "HOLD mouse / Space to charge your cast — deeper water, rarer fish · L logbook & shop · H help",
    charge: "Release to cast! Full power reaches the deep water where legends sleep…",
    fly: "…", wait: "Watch the bobber. Nibbles are lies — strike only on the plunge!",
    bite: "STRIKE NOW — click or Space!", reel: "HOLD to reel · RELEASE to give line · keep tension in the GREEN",
    caught: "Click / Enter to keep fishing · L to open the logbook & shop",
    title: "", log: "Click a shop card to buy · L / Esc to close", dayend: "",
  };
  if (hints[G.mode]) {
    ctx.fillStyle = "rgba(13,22,42,0.72)"; ctx.fillRect(0, H - 42, W, 42);
    text(hints[G.mode], W / 2, H - 20, 18.5, "#ffe9b8", "center", "700");
  }
  if (G.messageT > 0 && G.mode !== "title") {
    ctx.globalAlpha = clamp(G.messageT, 0, 1);
    textShadow(G.message, W / 2, 96, 25, G.messageColor, "center", "800");
    ctx.globalAlpha = 1;
  }
}

function drawPowerMeter() {
  if (G.mode !== "charge") return;
  const x = 452, y = 300, h = 220;
  panel(x - 14, y - 44, 64, h + 92, "rgba(13,22,42,0.85)");
  text("POWER", x + 18, y - 24, 15, "#ffe9b8", "center", "900");
  roundRect(x, y, 36, h, 10); ctx.fillStyle = "rgba(255,255,255,0.14)"; ctx.fill();
  const ph = h * G.power;
  const g = ctx.createLinearGradient(0, y + h, 0, y);
  g.addColorStop(0, "#8fd694"); g.addColorStop(0.6, "#ffd166"); g.addColorStop(1, "#e84f35");
  roundRect(x, y + h - ph, 36, ph, 10); ctx.fillStyle = g; ctx.fill();
  for (const [f, label] of [[0.33,"mid"],[0.72,"deep"],[0.97,"LEGEND"]]) {
    ctx.fillStyle = "rgba(255,255,255,0.65)";
    ctx.fillRect(x - 4, y + h - h * f, 44, 2);
    text(label, x + 18, y + h - h * f - 12, 11.5, "#d8ecff", "center", "800");
  }
}

function drawTensionMeter() {
  if (G.mode !== "reel" || !G.fishOn) return;
  const x = 340, y = 612, w = 600, h = 30;
  panel(x - 26, y - 52, w + 52, 118, "rgba(13,22,42,0.88)");
  text("LINE TENSION", x, y - 30, 16, "#ffe9b8", "left", "900");
  text(G.fishOn.sp.name + " · " + G.fishOn.kg.toFixed(2) + " kg",
       x + w, y - 30, 16, RARITY[G.fishOn.sp.rarity].color, "right", "800");
  const lo = 0.30 - G.upgrades.line * 0.045, hi = 0.78 + G.upgrades.line * 0.05;
  roundRect(x, y, w, h, 12);
  ctx.fillStyle = "#5b7d9e"; ctx.fill();                                  // slack
  ctx.fillStyle = "#57b368"; ctx.fillRect(x + w * lo, y, w * (hi - lo), h); // green
  ctx.fillStyle = "#e84f35"; ctx.fillRect(x + w * hi, y, w * (1 - hi), h);  // danger
  ctx.save(); roundRect(x, y, w, h, 12); ctx.clip();
  ctx.fillStyle = "rgba(255,255,255,0.16)"; ctx.fillRect(x, y, w, h * 0.42);
  ctx.restore();
  text("SLACK", x + w * lo / 2, y + h / 2 + 1, 13, "#eaf6ff", "center", "900");
  text("GREEN ZONE", x + w * (lo + hi) / 2, y + h / 2 + 1, 14, "#eaffea", "center", "900");
  text("SNAP!", x + w * (hi + 1) / 2, y + h / 2 + 1, 13, "#fff", "center", "900");
  const nx = x + w * clamp(G.tension, 0, 1);
  ctx.fillStyle = "#fff";
  ctx.beginPath(); ctx.moveTo(nx, y - 10); ctx.lineTo(nx - 9, y - 24);
  ctx.lineTo(nx + 9, y - 24); ctx.closePath(); ctx.fill();
  ctx.fillRect(nx - 2.4, y - 6, 4.8, h + 12);
  // distance-to-dock progress
  text("fish → dock", x, y + 48, 13.5, "#a9c6d4", "left", "700");
  roundRect(x + 104, y + 41, w - 104, 13, 7);
  ctx.fillStyle = "rgba(255,255,255,0.16)"; ctx.fill();
  roundRect(x + 104, y + 41, (w - 104) * (1 - G.reelDist), 13, 7);
  ctx.fillStyle = "#ffd166"; ctx.fill();
  text("🐟", x + 104 + (w - 104) * (1 - G.reelDist), y + 48, 17, "#fff", "center");
}

/* ---------- catch card ---------- */
function drawCatchCard() {
  if (G.mode !== "caught" || !G.card) return;
  const { fish, coins, score, combo } = G.card;
  const pop = clamp(G.cardT * 3.2, 0, 1);
  const ease = 1 - Math.pow(1 - pop, 3);
  // leaping fish beside the dock
  const leapY = WATER_Y - 96 - Math.sin(clamp(G.cardT * 1.5, 0, Math.PI)) * 44;
  drawFish(fish.sp, 408, leapY, 118 + fish.kg * 16, 1,
           { angle: -0.5 + G.cardT * 0.55, phase: 0.4 });
  ctx.save();
  ctx.translate(838, 330); ctx.scale(0.82 + ease * 0.18, 0.82 + ease * 0.18);
  ctx.globalAlpha = ease;
  panel(-262, -218, 524, 436, "rgba(15,25,47,0.95)");
  const rar = RARITY[fish.sp.rarity];
  ctx.fillStyle = rar.color; roundRect(-262, -218, 524, 10, 5); ctx.fill();
  text("✦  CATCH!  ✦", 0, -182, 21, "#ffd166", "center", "900");
  // portrait pool
  const pg = ctx.createRadialGradient(0, -78, 12, 0, -78, 190);
  pg.addColorStop(0, "#3d7a96"); pg.addColorStop(1, "#1d4258");
  roundRect(-226, -158, 452, 158, 14); ctx.fillStyle = pg; ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.25)"; ctx.lineWidth = 1.6; ctx.stroke();
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = "rgba(220,245,255,0.5)";
    ctx.beginPath();
    ctx.arc(-200 + ((i * 83) % 400), -20 - ((i * 37 + G.t * 26) % 128),
            2 + (i % 3), 0, 6.29); ctx.fill();
  }
  drawFish(fish.sp, 0, -78, Math.min(330, 190 + fish.kg * 30), 1, { phase: 0.9 });
  text(fish.sp.name, 0, 34, 37, "#fff", "center", "900");
  text("★".repeat(rar.stars) + "  " + rar.label, 0, 70, 21, rar.color, "center", "900");
  const rows = [
    ["Weight", fish.kg.toFixed(2) + " kg"],
    ["Coins earned", "+" + coins + " 🪙" + (combo >= 2 ? "  (combo x" + combo + ")" : "")],
    ["Score", "+" + score + " pts"],
    ["Day total", G.score + " / " + G.target + " pts · " + G.caught + " fish"],
  ];
  rows.forEach(([k, v], i) => {
    const y = 100 + i * 27;
    if (i % 2 === 0) { ctx.fillStyle = "rgba(255,255,255,0.06)";
      roundRect(-226, y - 14, 452, 28, 7); ctx.fill(); }
    text(k, -208, y, 18, "#a9c6d4", "left", "700");
    text(v, 208, y, 19, "#ffe9b8", "right", "900");
  });
  if (Math.sin(G.t * 4) > -0.2)
    text("Click / Enter — cast again      L — logbook & shop", 0, 198, 16.5, "#d8ecff", "center", "700");
  ctx.restore();
}

/* ---------- logbook + shop ---------- */
const shopRects = [];
function drawLogShop() {
  if (G.mode !== "log") return;
  ctx.fillStyle = "rgba(8,14,28,0.55)"; ctx.fillRect(0, 0, W, H);
  panel(96, 84, 1088, 552, "rgba(14,24,45,0.97)");
  text("📖  Day " + G.day + " Logbook", 140, 126, 30, "#ffe9b8", "left", "900");
  text("🪙 " + G.coins + " coins", 1140, 126, 25, "#ffd166", "right", "900");
  ctx.fillStyle = "rgba(255,209,102,0.5)"; ctx.fillRect(140, 150, 500, 2);
  // log table
  text("Species", 146, 176, 16, "#a9c6d4", "left", "800");
  text("Weight", 428, 176, 16, "#a9c6d4", "right", "800");
  text("Value", 548, 176, 16, "#a9c6d4", "right", "800");
  text("Score", 636, 176, 16, "#a9c6d4", "right", "800");
  const rows = G.log.slice(0, 9);
  if (!rows.length)
    text("No fish yet today — the lake is waiting…", 146, 222, 19, "#8fa3bd", "left", "600");
  rows.forEach((e, i) => {
    const y = 208 + i * 36;
    if (i % 2 === 0) { ctx.fillStyle = "rgba(255,255,255,0.055)";
      roundRect(136, y - 16, 516, 32, 8); ctx.fill(); }
    drawFish(e.species, 178, y, 52, 1, { phase: i });
    text(e.species.name, 216, y, e.species.name.length > 15 ? 15.5 : 18.5,
         RARITY[e.species.rarity].color, "left", "800");
    text(e.kg.toFixed(2) + " kg", 428, y, 18, "#fff", "right", "700");
    text(e.coins + " 🪙", 548, y, 18, "#ffd166", "right", "800");
    text("+" + e.score, 636, y, 18, "#8fd694", "right", "800");
  });
  const totalCoins = G.log.reduce((a, e) => a + e.coins, 0);
  const totalKg = G.log.reduce((a, e) => a + e.kg, 0);
  ctx.fillStyle = "rgba(255,209,102,0.5)"; ctx.fillRect(140, 540, 500, 2);
  text("TODAY: " + G.caught + " fish · " + totalKg.toFixed(2) + " kg · " +
       totalCoins + " coins · " + G.score + "/" + G.target + " pts",
       146, 568, 19.5, "#ffe9b8", "left", "900");
  text("Best streak 🔥 x" + G.bestStreak + " · casts " + G.casts +
       " · escaped " + G.escaped, 146, 600, 16.5, "#a9c6d4", "left", "700");
  // shop
  text("🛒  Tackle Shop", 700, 176, 24, "#ffe9b8", "left", "900");
  shopRects.length = 0;
  SHOP.forEach((item, i) => {
    const x = 700, y = 200 + i * 128, w = 440, h = 112;
    const lvl = G.upgrades[item.key];
    const maxed = lvl >= 3, cost = maxed ? null : item.costs[lvl];
    const afford = !maxed && G.coins >= cost;
    shopRects.push({ x, y, w, h, item });
    roundRect(x, y, w, h, 14);
    ctx.fillStyle = afford ? "rgba(46,84,64,0.85)" : "rgba(255,255,255,0.07)";
    ctx.fill();
    ctx.strokeStyle = afford ? "#8fd694" : "rgba(255,255,255,0.22)";
    ctx.lineWidth = 1.8; ctx.stroke();
    text(item.icon, x + 36, y + 40, 34, "#fff", "center");
    text(item.name, x + 74, y + 32, 19.5, "#fff", "left", "900");
    text(item.desc, x + 74, y + 60, 16, "#a9c6d4", "left", "600");
    for (let p = 0; p < 3; p++) {
      ctx.fillStyle = p < lvl ? "#ffd166" : "rgba(255,255,255,0.2)";
      ctx.beginPath(); ctx.arc(x + 84 + p * 26, y + 88, 8, 0, 6.29); ctx.fill();
    }
    text("Lv " + lvl + "/3", x + 168, y + 88, 15, "#d8ecff", "left", "800");
    if (maxed) text("MAX ✓", x + w - 22, y + 56, 22, "#8fd694", "right", "900");
    else {
      roundRect(x + w - 132, y + 34, 110, 44, 11);
      ctx.fillStyle = afford ? "#ffd166" : "rgba(255,255,255,0.14)"; ctx.fill();
      text(cost + " 🪙", x + w - 77, y + 57, 20,
           afford ? "#5a3a10" : "#8fa3bd", "center", "900");
    }
  });
  text("Upgrades last all season · L / Esc / click outside to close",
       920, 604, 15.5, "#8fa3bd", "center", "600");
}

/* ---------- overlays ---------- */
function drawTitle() {
  if (G.mode !== "title") return;
  ctx.fillStyle = "rgba(10,18,36,0.34)"; ctx.fillRect(0, 0, W, H);
  panel(318, 108, 644, 452, "rgba(14,24,45,0.9)");
  text("🌅", 640, 168, 44, "#fff", "center");
  text("SENJA DI DERMAGA", 640, 222, 47, "#ffe9b8", "center", "900");
  text("— Dawnlight Angler —", 640, 262, 23, "#a9c6d4", "center", "700");
  const lines = [
    "One lake, one day, ten species — from Puddle Minnow",
    "to the legendary Moonwhisker Koi.",
    "",
    "🎣  HOLD to charge the cast, RELEASE to throw",
    "❗  Strike the instant the bobber plunges",
    "🧵  Reel while keeping tension in the GREEN zone",
    "📖  Log every catch, upgrade your tackle, beat the target",
  ];
  lines.forEach((l, i) =>
    text(l, 640, 306 + i * 31, 19.5, i < 2 ? "#d8ecff" : "#ffe9b8", "center", "700"));
  const pulse = 1 + Math.sin(G.t * 4) * 0.03;
  ctx.save(); ctx.translate(640, 512); ctx.scale(pulse, pulse);
  roundRect(-150, -27, 300, 54, 27); ctx.fillStyle = "#e8763a"; ctx.fill();
  ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 2.4; ctx.stroke();
  text("▶  START THE DAY", 0, 1, 23, "#fff", "center", "900");
  ctx.restore();
}
function drawHelp() {
  if (G.mode !== "help" && G.mode !== "pause") return;
  ctx.fillStyle = "rgba(8,14,28,0.6)"; ctx.fillRect(0, 0, W, H);
  panel(330, 120, 620, 470, "rgba(14,24,45,0.97)");
  text(G.mode === "pause" ? "⏸  Paused" : "🎣  How to fish", 640, 168, 34, "#ffe9b8", "center", "900");
  const rows = [
    ["Hold mouse / Space", "charge the cast (aim for deep water)"],
    ["Release", "throw the bobber"],
    ["Click / Space on ❗", "strike — too early or late loses the fish"],
    ["Hold / release", "reel in / give line — stay in the green"],
    ["L", "logbook & tackle shop"],
    ["P · H · M", "pause · help · mute"],
    ["Enter", "confirm / next cast"],
  ];
  rows.forEach(([k, v], i) => {
    const y = 226 + i * 42;
    if (i % 2 === 0) { ctx.fillStyle = "rgba(255,255,255,0.055)";
      roundRect(372, y - 18, 536, 36, 8); ctx.fill(); }
    text(k, 392, y, 18.5, "#ffd166", "left", "900");
    text(v, 888, y, 17.5, "#d8ecff", "right", "600");
  });
  text("Rarer fish fight harder and pay more. Streaks multiply coins!",
       640, 538, 17.5, "#8fd694", "center", "800");
}
function drawDayEnd() {
  if (G.mode !== "dayend") return;
  ctx.fillStyle = "rgba(16,18,44,0.52)"; ctx.fillRect(0, 0, W, H);
  panel(308, 104, 664, 492, "rgba(14,24,45,0.95)");
  const win = G.score >= G.target;
  text(win ? "🏆  A LEGENDARY DAY!" : "🌇  Dusk settles on the lake",
       640, 162, 36, win ? "#ffd166" : "#ffe9b8", "center", "900");
  text(win ? "You beat the target — the dock sings your name."
           : "The target slipped away with the light. Tomorrow, angler.",
       640, 202, 19, "#d8ecff", "center", "700");
  const best = G.log.slice().sort((a, b) => b.coins - a.coins)[0];
  const rows = [
    ["Final score", G.score + " / " + G.target + " pts"],
    ["Fish landed", G.caught + " of " + G.casts + " casts"],
    ["Total weight", G.log.reduce((a, e) => a + e.kg, 0).toFixed(2) + " kg"],
    ["Coins in purse", G.coins + " 🪙"],
    ["Best streak", "🔥 x" + G.bestStreak],
    ["Finest catch", best ? best.species.name + " · " + best.kg.toFixed(2) + " kg" : "—"],
  ];
  rows.forEach(([k, v], i) => {
    const y = 252 + i * 40;
    if (i % 2 === 0) { ctx.fillStyle = "rgba(255,255,255,0.055)";
      roundRect(372, y - 17, 536, 34, 8); ctx.fill(); }
    text(k, 396, y, 19, "#a9c6d4", "left", "700");
    text(v, 884, y, 20, "#ffe9b8", "right", "900");
  });
  if (best) drawFish(best.species, 640, 512, 170, 1, { phase: 2.2 });
  const pulse = 1 + Math.sin(G.t * 4) * 0.03;
  ctx.save(); ctx.translate(640, 556); ctx.scale(pulse, pulse);
  roundRect(-168, -25, 336, 50, 25); ctx.fillStyle = "#e8763a"; ctx.fill();
  ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 2.4; ctx.stroke();
  text("▶  DAY " + (G.day + 1) + " — CAST AGAIN", 0, 1, 21, "#fff", "center", "900");
  ctx.restore();
}

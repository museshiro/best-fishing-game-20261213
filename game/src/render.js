"use strict";
/* Dawnlight Angler — all drawing. Layered dawn scene, dock + angler,
   fish shapes per species, HUD, meters, cards, logbook/shop overlays. */

function rodTip() {
  const bend = G.mode === "charge" ? G.power * 26
    : G.mode === "reel" ? 18 + G.tension * 46
    : G.mode === "bite" ? 30
    : (G.mode === "wait" || G.mode === "fly") ? 10 : 0;
  const sway = Math.sin(G.t * 1.6) * 3;
  return { x: 428 + sway, y: 268 + bend };
}
function anglerHand() { return { x: 322, y: 372 }; }

function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function panel(x, y, w, h, fill) {
  ctx.save();
  ctx.shadowColor = "rgba(10,16,34,0.45)"; ctx.shadowBlur = 22; ctx.shadowOffsetY = 6;
  roundRect(x, y, w, h, 16); ctx.fillStyle = fill || "rgba(16,26,48,0.92)"; ctx.fill();
  ctx.shadowBlur = 0; ctx.strokeStyle = "rgba(255,209,102,0.55)"; ctx.lineWidth = 1.6;
  ctx.stroke(); ctx.restore();
}
function text(str, x, y, size, color, align, weight, font) {
  ctx.font = (weight || "600") + " " + size + "px " + (font || "Georgia, serif");
  ctx.textAlign = align || "left"; ctx.textBaseline = "middle";
  ctx.fillStyle = color || "#fff"; ctx.fillText(str, x, y);
}
function textShadow(str, x, y, size, color, align, weight) {
  ctx.save(); ctx.shadowColor = "rgba(8,12,26,0.75)"; ctx.shadowBlur = 6; ctx.shadowOffsetY = 2;
  text(str, x, y, size, color, align, weight); ctx.restore();
}

/* ---------- scenery ---------- */
function drawSky() {
  const dayFrac = clamp(G.dayT / DAY_LEN, 0, 1);
  const g = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  g.addColorStop(0, dayFrac > 0.8 ? "#3a4a7e" : "#4a6fa5");
  g.addColorStop(0.45, "#e8956d");
  g.addColorStop(0.78, "#f7c98b");
  g.addColorStop(1, "#ffe3ae");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, WATER_Y + 2);
  // fading stars
  ctx.fillStyle = "#fff";
  for (const s of G.stars) {
    ctx.globalAlpha = clamp(0.55 - dayFrac * 1.4, 0, 0.55) *
      (0.6 + 0.4 * Math.sin(G.t * 2 + s.p));
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // sun rising then sinking across the day
  const sunX = lerp(880, 1060, dayFrac);
  const sunY = WATER_Y - 58 - Math.sin(dayFrac * Math.PI) * 150;
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 240);
  glow.addColorStop(0, "rgba(255,236,180,0.95)");
  glow.addColorStop(0.25, "rgba(255,190,110,0.5)");
  glow.addColorStop(1, "rgba(255,170,90,0)");
  ctx.fillStyle = glow; ctx.fillRect(sunX - 260, sunY - 260, 520, 520);
  ctx.fillStyle = "#ffdf9e";
  ctx.beginPath(); ctx.arc(sunX, sunY, 38, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#fff0c4";
  ctx.beginPath(); ctx.arc(sunX, sunY, 32, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#fff9e0";
  ctx.beginPath(); ctx.arc(sunX - 7, sunY - 8, 17, 0, 6.29); ctx.fill();
  G._sunX = sunX;
  // clouds
  for (const c of G.clouds) {
    ctx.fillStyle = "rgba(255,226,196,0.75)";
    for (const [dx, dy, r] of [[0,0,34],[36,6,26],[-38,8,24],[12,-14,26]]) {
      ctx.beginPath();
      ctx.ellipse(c.x + dx * c.s, c.y + dy * c.s, r * c.s * 1.5, r * c.s * 0.52, 0, 0, 6.29);
      ctx.fill();
    }
  }
  // birds
  ctx.strokeStyle = "rgba(43,52,84,0.85)"; ctx.lineWidth = 2.4; ctx.lineCap = "round";
  for (const b of G.birds) {
    const flap = Math.sin(G.t * 7 + b.p) * 6 * b.s;
    ctx.beginPath();
    ctx.moveTo(b.x - 13 * b.s, b.y + flap);
    ctx.quadraticCurveTo(b.x - 4 * b.s, b.y - 5 * b.s, b.x, b.y);
    ctx.quadraticCurveTo(b.x + 4 * b.s, b.y - 5 * b.s, b.x + 13 * b.s, b.y + flap);
    ctx.stroke();
  }
  // mountain layers
  ridge([[0,330],[150,215],[300,300],[470,180],[640,295],[820,205],[990,310],[1140,225],[1280,300]],
        "#7d84ad");
  ridge([[0,368],[190,268],[360,345],[560,248],[760,350],[950,272],[1120,352],[1280,292]],
        "#55648c");
  // snow caps
  ctx.fillStyle = "rgba(255,244,224,0.9)";
  for (const [x, y] of [[470,180],[820,205],[560,248],[950,272]]) {
    ctx.beginPath(); ctx.moveTo(x - 26, y + 30); ctx.lineTo(x, y);
    ctx.lineTo(x + 26, y + 30); ctx.lineTo(x + 9, y + 20);
    ctx.lineTo(x, y + 30); ctx.lineTo(x - 10, y + 19); ctx.closePath(); ctx.fill();
  }
  // pine shore silhouette
  ctx.fillStyle = "#2e4a4a";
  ctx.beginPath(); ctx.moveTo(0, WATER_Y + 2);
  for (let x = 0; x <= W; x += 64) ctx.lineTo(x, WATER_Y - 12 - Math.abs(Math.sin(x * 0.011)) * 26);
  ctx.lineTo(W, WATER_Y + 2); ctx.closePath(); ctx.fill();
  for (let i = 0; i < 46; i++) {
    const x = (i * 173) % W + 12, base = WATER_Y - 6 - Math.abs(Math.sin(x * 0.011)) * 22;
    const hgt = 30 + ((i * 37) % 30);
    pine(x, base, hgt, i % 3 ? "#24403e" : "#2e4f47");
  }
}
function ridge(points, color) {
  ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, WATER_Y + 2);
  for (const [x, y] of points) ctx.lineTo(x, y);
  ctx.lineTo(W, WATER_Y + 2); ctx.closePath(); ctx.fill();
}
function pine(x, base, hgt, color) {
  ctx.fillStyle = color;
  for (let i = 0; i < 3; i++) {
    const wdt = hgt * (0.52 - i * 0.13), y = base - hgt * i * 0.3;
    ctx.beginPath(); ctx.moveTo(x - wdt / 2, y); ctx.lineTo(x, y - hgt * 0.52);
    ctx.lineTo(x + wdt / 2, y); ctx.closePath(); ctx.fill();
  }
  ctx.fillRect(x - 2, base - 4, 4, 7);
}

function drawWater() {
  const g = ctx.createLinearGradient(0, WATER_Y, 0, H);
  g.addColorStop(0, "#e8a56f");
  g.addColorStop(0.14, "#5e8fa3");
  g.addColorStop(0.45, "#2c5f78");
  g.addColorStop(1, "#173d57");
  ctx.fillStyle = g; ctx.fillRect(0, WATER_Y, W, H - WATER_Y);
  // sun glitter path
  const sunX = G._sunX || 880;
  for (let i = 0; i < 70; i++) {
    const y = WATER_Y + 8 + ((i * 47) % 300);
    const spread = 26 + (y - WATER_Y) * 0.55;
    const x = sunX + Math.sin(i * 12.9898 + G.t * 1.7) * spread;
    const len = 14 + ((i * 29) % 44) * (0.4 + (y - WATER_Y) / 320);
    ctx.strokeStyle = "rgba(255,214,140," + (0.5 - (y - WATER_Y) / 700) + ")";
    ctx.lineWidth = 2.4; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(x - len / 2, y); ctx.lineTo(x + len / 2, y); ctx.stroke();
  }
  // moving ripple strokes
  ctx.lineWidth = 2;
  for (let i = 0; i < 46; i++) {
    const y = WATER_Y + 18 + ((i * 61) % 290);
    const x = ((i * 271 + G.t * (9 + (i % 5) * 4)) % (W + 160)) - 80;
    ctx.strokeStyle = "rgba(210,240,250," + (0.16 + (i % 4) * 0.05) + ")";
    ctx.beginPath(); ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 26, y - 3.5, x + 54, y); ctx.stroke();
  }
  // underwater light rays
  ctx.save(); ctx.globalAlpha = 0.07; ctx.fillStyle = "#ffe9b8";
  for (let i = 0; i < 5; i++) {
    const x = 560 + i * 150 + Math.sin(G.t * 0.4 + i) * 22;
    ctx.beginPath(); ctx.moveTo(x, WATER_Y); ctx.lineTo(x + 60, WATER_Y);
    ctx.lineTo(x + 170, H); ctx.lineTo(x + 40, H); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // lily pads + reeds right side
  for (const [x, y, r] of [[1168,560,30],[1218,606,38],[1128,632,26],[1188,668,32]]) {
    ctx.fillStyle = "#3d7a52";
    ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.34, 0, 0.4, 5.9); ctx.fill();
    ctx.fillStyle = "#4c9266";
    ctx.beginPath(); ctx.ellipse(x - 3, y - 3, r * 0.8, r * 0.26, 0, 0.4, 5.9); ctx.fill();
  }
  ctx.fillStyle = "#f6a8c1";
  ctx.beginPath(); ctx.arc(1218, 596, 8, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#ffd166";
  ctx.beginPath(); ctx.arc(1218, 596, 3.4, 0, 6.29); ctx.fill();
  drawReeds(1252, 690); drawReeds(38, 700);
  // surface line
  ctx.fillStyle = "rgba(255,235,200,0.65)"; ctx.fillRect(0, WATER_Y, W, 2.4);
}
function drawReeds(x, baseY) {
  ctx.strokeStyle = "#2f6b4c"; ctx.lineWidth = 3.4; ctx.lineCap = "round";
  for (let i = -3; i <= 3; i++) {
    const sway = Math.sin(G.t * 1.3 + i * 1.7 + x) * 7;
    ctx.beginPath(); ctx.moveTo(x + i * 9, baseY);
    ctx.quadraticCurveTo(x + i * 11, baseY - 90, x + i * 15 + sway, baseY - 150 - Math.abs(i) * -12);
    ctx.stroke();
    ctx.fillStyle = "#7a5230";
    ctx.beginPath(); ctx.ellipse(x + i * 15 + sway, baseY - 158 + Math.abs(i) * 12, 4, 13, 0.15 * i, 0, 6.29);
    ctx.fill();
  }
}

/* ---------- fish drawing ---------- */
function drawFish(sp, x, y, len, dir, opts) {
  opts = opts || {};
  const wag = Math.sin(G.t * (opts.thrash ? 17 : 6) + (opts.phase || 0)) *
              (opts.thrash ? 0.34 : 0.14);
  ctx.save(); ctx.translate(x, y); ctx.scale(dir || 1, 1);
  if (opts.angle) ctx.rotate(opts.angle);
  if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
  const hgt = len * (sp.shape === "deep" ? 0.52 : sp.shape === "eel" ? 0.2
    : sp.shape === "pike" ? 0.3 : 0.4);
  // tail
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.38, 0);
  ctx.quadraticCurveTo(-len * 0.62, -hgt * 0.75 + wag * len * 0.3, -len * 0.66, -hgt * 0.62 + wag * len * 0.42);
  ctx.quadraticCurveTo(-len * 0.52, wag * len * 0.3, -len * 0.66, hgt * 0.62 + wag * len * 0.42);
  ctx.quadraticCurveTo(-len * 0.6, hgt * 0.7 + wag * len * 0.3, -len * 0.38, 0);
  ctx.fill();
  // body
  const bg = ctx.createLinearGradient(0, -hgt / 2, 0, hgt / 2);
  bg.addColorStop(0, sp.body); bg.addColorStop(0.62, sp.body); bg.addColorStop(1, sp.belly);
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.moveTo(-len * 0.44, 0);
  ctx.quadraticCurveTo(-len * 0.1, -hgt * 0.62, len * 0.3, -hgt * 0.34);
  ctx.quadraticCurveTo(len * 0.52, -hgt * 0.1, len * 0.52, 0);
  ctx.quadraticCurveTo(len * 0.52, hgt * 0.12, len * 0.3, hgt * 0.36);
  ctx.quadraticCurveTo(-len * 0.1, hgt * 0.62, -len * 0.44, 0);
  ctx.fill();
  // markings
  ctx.save(); ctx.clip();
  ctx.fillStyle = sp.stripe;
  if (sp.shape === "koi") {
    for (const [cx, cy, r] of [[-0.18,-0.1,0.2],[0.12,0.12,0.16],[0.34,-0.14,0.13]]) {
      ctx.beginPath(); ctx.ellipse(len * cx, hgt * cy, len * r, hgt * r * 1.5, 0.5, 0, 6.29); ctx.fill();
    }
  } else if (sp.shape === "trout" || sp.shape === "pike") {
    ctx.globalAlpha *= 0.75;
    for (let i = 0; i < 9; i++) {
      ctx.beginPath();
      ctx.arc(len * (-0.3 + i * 0.085), hgt * Math.sin(i * 2.4) * 0.26, len * 0.032, 0, 6.29);
      ctx.fill();
    }
    ctx.globalAlpha /= 0.75;
  } else {
    ctx.globalAlpha *= 0.55;
    for (let i = 0; i < 4; i++)
      ctx.fillRect(len * (-0.26 + i * 0.17), -hgt * 0.62, len * 0.07, hgt * 1.24);
    ctx.globalAlpha /= 0.55;
  }
  // sheen
  ctx.fillStyle = "rgba(255,255,255,0.28)";
  ctx.beginPath(); ctx.ellipse(len * 0.05, -hgt * 0.3, len * 0.3, hgt * 0.14, -0.12, 0, 6.29); ctx.fill();
  ctx.restore();
  // dorsal + pectoral fins
  ctx.fillStyle = sp.fin;
  ctx.beginPath(); ctx.moveTo(-len * 0.16, -hgt * 0.44);
  ctx.quadraticCurveTo(len * 0.02, -hgt * 0.86, len * 0.2, -hgt * 0.4);
  ctx.quadraticCurveTo(len * 0.02, -hgt * 0.34, -len * 0.16, -hgt * 0.44); ctx.fill();
  ctx.beginPath(); ctx.moveTo(len * 0.16, hgt * 0.18);
  ctx.quadraticCurveTo(len * 0.02, hgt * 0.52, -len * 0.08, hgt * 0.44);
  ctx.quadraticCurveTo(len * 0.04, hgt * 0.2, len * 0.16, hgt * 0.18); ctx.fill();
  if (sp.shape === "sturgeon") {           // back scutes
    ctx.fillStyle = sp.stripe;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc(len * (-0.32 + i * 0.13), -hgt * (0.4 - Math.abs(i - 2.5) * 0.045), len * 0.035, 0, 6.29);
      ctx.fill();
    }
  }
  if (sp.shape === "cat" || sp.id === "moonkoi") {   // whiskers
    ctx.strokeStyle = sp.stripe; ctx.lineWidth = Math.max(1.6, len * 0.016); ctx.lineCap = "round";
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(len * 0.48, hgt * 0.08 * s);
      ctx.quadraticCurveTo(len * 0.68, hgt * 0.3 * s, len * 0.8, hgt * 0.18 * s + wag * 8);
      ctx.stroke();
    }
  }
  // gill + eye + mouth
  ctx.strokeStyle = "rgba(20,30,40,0.35)"; ctx.lineWidth = Math.max(1.4, len * 0.014);
  ctx.beginPath(); ctx.arc(len * 0.24, 0, hgt * 0.34, -1.1, 1.1); ctx.stroke();
  ctx.fillStyle = "#fff";
  ctx.beginPath(); ctx.arc(len * 0.38, -hgt * 0.13, len * 0.045, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#16222e";
  ctx.beginPath(); ctx.arc(len * 0.395, -hgt * 0.13, len * 0.026, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.beginPath(); ctx.arc(len * 0.405, -hgt * 0.17, len * 0.01, 0, 6.29); ctx.fill();
  ctx.strokeStyle = "rgba(20,30,40,0.55)"; ctx.lineWidth = Math.max(1.4, len * 0.015);
  ctx.beginPath();
  if (opts.thrash) ctx.arc(len * 0.47, hgt * 0.08, len * 0.045, 0, 6.29);
  else { ctx.moveTo(len * 0.44, hgt * 0.1); ctx.quadraticCurveTo(len * 0.5, hgt * 0.05, len * 0.52, 0); }
  ctx.stroke();
  ctx.restore();
}

function drawAmbientFish() {
  for (const a of G.ambient) {
    const bobY = a.y + Math.sin(G.t * 1.1 + a.p) * 9;
    drawFish(a.sp, a.x, bobY, 62 * a.s + 26, a.dir,
             { alpha: 0.5, phase: a.p });
    // soft shadow blob beneath
    ctx.fillStyle = "rgba(10,32,48,0.22)";
    ctx.beginPath(); ctx.ellipse(a.x, bobY + 30 * a.s, 44 * a.s, 8, 0, 0, 6.29); ctx.fill();
  }
}

/* ---------- dock + angler ---------- */
function drawDock() {
  // posts into water
  ctx.fillStyle = "#4c3421";
  for (const x of [66, 196, 326, 402]) {
    ctx.fillRect(x, 486, 17, 190);
    ctx.fillStyle = "rgba(20,50,66,0.4)"; ctx.fillRect(x, 560, 17, 116);
    ctx.fillStyle = "#4c3421";
  }
  // deck planks
  for (let i = 0; i < 9; i++) {
    const x = -10 + i * 52;
    ctx.fillStyle = i % 2 ? "#8a5f38" : "#9a6c40";
    ctx.fillRect(x, 468, 49, 20);
    ctx.fillStyle = "rgba(60,36,18,0.55)";
    ctx.fillRect(x, 484, 49, 4);
    ctx.beginPath(); ctx.arc(x + 8, 478, 2.2, 0, 6.29);
    ctx.arc(x + 41, 478, 2.2, 0, 6.29); ctx.fill();
  }
  ctx.fillStyle = "#6e4a2a"; ctx.fillRect(-10, 488, 472, 13);
  // crate, bucket, lantern, tackle box
  ctx.fillStyle = "#a3743f"; ctx.fillRect(58, 416, 58, 52);
  ctx.strokeStyle = "#6e4a2a"; ctx.lineWidth = 3; ctx.strokeRect(58, 416, 58, 52);
  ctx.beginPath(); ctx.moveTo(58, 416); ctx.lineTo(116, 468);
  ctx.moveTo(116, 416); ctx.lineTo(58, 468); ctx.stroke();
  ctx.fillStyle = "#7d8b96";
  ctx.beginPath(); ctx.moveTo(150, 432); ctx.lineTo(192, 432);
  ctx.lineTo(186, 468); ctx.lineTo(156, 468); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#a9c6d4"; ctx.beginPath();
  ctx.ellipse(171, 432, 21, 5, 0, 0, 6.29); ctx.fill();
  // a caught fish tail poking out of the bucket
  drawFish(SPECIES[1], 171, 424, 46, 1, { angle: -1.9, phase: 2 });
  ctx.fillStyle = "#b84a39"; roundRect(214, 440, 52, 28, 5); ctx.fill();
  ctx.fillStyle = "#8f3527"; ctx.fillRect(214, 450, 52, 5);
  ctx.strokeStyle = "#5e241b"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(240, 440, 13, Math.PI, 0); ctx.stroke();
  // lantern post with warm glow
  ctx.fillStyle = "#3d2c1c"; ctx.fillRect(404, 356, 7, 114);
  const flick = 0.85 + Math.sin(G.t * 9) * 0.08 + Math.sin(G.t * 23) * 0.05;
  const lg = ctx.createRadialGradient(408, 344, 4, 408, 344, 92);
  lg.addColorStop(0, "rgba(255,196,96," + 0.75 * flick + ")");
  lg.addColorStop(1, "rgba(255,170,70,0)");
  ctx.fillStyle = lg; ctx.fillRect(310, 246, 196, 196);
  ctx.fillStyle = "#2c2c34"; roundRect(394, 326, 28, 38, 5); ctx.fill();
  ctx.fillStyle = "#ffca6a"; roundRect(399, 333, 18, 24, 4); ctx.fill();
  ctx.fillStyle = "#fff0c0";
  ctx.beginPath(); ctx.ellipse(408, 346, 4.5, 8.5 * flick, 0, 0, 6.29); ctx.fill();
  // coiled rope
  ctx.strokeStyle = "#c9a86a"; ctx.lineWidth = 4;
  for (const r of [17, 12, 7]) {
    ctx.beginPath(); ctx.ellipse(368, 462, r, r * 0.36, 0, 0, 6.29); ctx.stroke();
  }
}

function drawAngler() {
  const hand = anglerHand(), tip = rodTip();
  const lean = G.mode === "charge" ? -G.power * 0.14
    : G.mode === "reel" ? 0.1 + G.tension * 0.12
    : Math.sin(G.t * 1.6) * 0.02;
  ctx.save(); ctx.translate(296, 468); ctx.rotate(lean * 0.4);
  // legs + boots
  ctx.strokeStyle = "#3a4a63"; ctx.lineWidth = 15; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-4, -72); ctx.lineTo(-14, -8); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(8, -72); ctx.lineTo(24, -8); ctx.stroke();
  ctx.fillStyle = "#2c2c34";
  ctx.fillRect(-28, -12, 26, 10); ctx.fillRect(14, -12, 28, 10);
  // jacket body
  const jg = ctx.createLinearGradient(0, -168, 0, -66);
  jg.addColorStop(0, "#d96c4f"); jg.addColorStop(1, "#b84a39");
  ctx.fillStyle = jg;
  ctx.beginPath();
  ctx.moveTo(-24, -66); ctx.quadraticCurveTo(-30, -140, -14, -162);
  ctx.quadraticCurveTo(4, -174, 22, -160);
  ctx.quadraticCurveTo(32, -128, 26, -66);
  ctx.quadraticCurveTo(0, -56, -24, -66); ctx.fill();
  ctx.fillStyle = "#f2d492"; ctx.fillRect(-3, -162, 6, 96);       // zip
  ctx.fillStyle = "rgba(90,40,26,0.5)";
  ctx.fillRect(-22, -96, 16, 13); ctx.fillRect(10, -96, 16, 13);  // pockets
  // scarf
  ctx.fillStyle = "#f2c14e";
  ctx.beginPath(); ctx.ellipse(4, -164, 19, 9, 0.1, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-12, -160);
  ctx.quadraticCurveTo(-30, -128 + Math.sin(G.t * 3) * 5, -22, -108);
  ctx.quadraticCurveTo(-8, -124, -2, -156); ctx.closePath(); ctx.fill();
  // head + hat
  ctx.fillStyle = "#f0b98a";
  ctx.beginPath(); ctx.arc(6, -188, 20, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#5a3a24";                                        // hair
  ctx.beginPath(); ctx.arc(0, -194, 19, Math.PI * 0.95, Math.PI * 1.75); ctx.fill();
  ctx.fillStyle = "#2e6b6b";                                        // beanie
  ctx.beginPath(); ctx.arc(6, -196, 21, Math.PI, 0); ctx.fill();
  ctx.fillRect(-15, -200, 42, 9);
  ctx.fillStyle = "#f2c14e";
  ctx.beginPath(); ctx.arc(6, -219, 7, 0, 6.29); ctx.fill();       // pompom
  ctx.fillStyle = "#26313d";                                        // eye
  ctx.beginPath(); ctx.arc(17, -188, 2.6, 0, 6.29); ctx.fill();
  ctx.strokeStyle = "#b87a52"; ctx.lineWidth = 2.2;                 // smile
  ctx.beginPath(); ctx.arc(15, -178, 6, 0.25, 1.9); ctx.stroke();
  ctx.fillStyle = "rgba(240,130,110,0.55)";                         // cheek
  ctx.beginPath(); ctx.arc(21, -180, 4.6, 0, 6.29); ctx.fill();
  ctx.restore();
  // arms to the rod handle (drawn in world space so hands meet the rod)
  ctx.strokeStyle = "#c85a40"; ctx.lineWidth = 13; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(308, 336);
  ctx.quadraticCurveTo(322, 362, hand.x, hand.y); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(292, 342);
  ctx.quadraticCurveTo(300, 376, hand.x - 16, hand.y + 16); ctx.stroke();
  ctx.fillStyle = "#f0b98a";
  ctx.beginPath(); ctx.arc(hand.x, hand.y, 8, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(hand.x - 16, hand.y + 16, 7.5, 0, 6.29); ctx.fill();
  // rod: tapered curve from handle to tip, bending with load
  const butt = { x: hand.x - 34, y: hand.y + 34 };
  const bend = (G.mode === "reel" ? G.tension * 60 : G.mode === "charge" ? G.power * 30 : 8);
  ctx.lineCap = "round";
  for (let i = 0; i < 14; i++) {
    const t0 = i / 14, t1 = (i + 1) / 14;
    const px = t => lerp(butt.x, tip.x, t);
    const py = t => lerp(butt.y, tip.y, t) + Math.sin(t * Math.PI) * bend * 0.42 - t * t * bend * 0.35;
    ctx.strokeStyle = i < 3 ? "#5a3a24" : "#8a5f38";
    ctx.lineWidth = lerp(7, 2.2, t0);
    ctx.beginPath(); ctx.moveTo(px(t0), py(t0)); ctx.lineTo(px(t1), py(t1)); ctx.stroke();
  }
  // reel
  ctx.fillStyle = "#39434f";
  ctx.beginPath(); ctx.arc(hand.x - 8, hand.y + 24, 11, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#c9d6dd";
  ctx.beginPath(); ctx.arc(hand.x - 8, hand.y + 24, 6, 0, 6.29); ctx.fill();
  ctx.strokeStyle = "#39434f"; ctx.lineWidth = 3.4;
  const crank = G.mode === "reel" && G.holding ? G.t * 16 : 0.7;
  ctx.beginPath(); ctx.moveTo(hand.x - 8, hand.y + 24);
  ctx.lineTo(hand.x - 8 + Math.cos(crank) * 15, hand.y + 24 + Math.sin(crank) * 15);
  ctx.stroke();
}

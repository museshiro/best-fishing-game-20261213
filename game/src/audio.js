"use strict";
/* Procedural WebAudio: no files, no network. Everything is an oscillator
   or a short burst of filtered noise, created on first user gesture. */
window.LakeAudio = (() => {
  let ctx = null, master = null, muted = false;
  function ensure() {
    if (ctx) { if (ctx.state === "suspended") ctx.resume(); return true; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); master.gain.value = muted ? 0 : 0.5;
      master.connect(ctx.destination);
    } catch (e) { return false; }
    return true;
  }
  function tone(freq, dur, type, vol, slideTo, delay) {
    if (!ensure()) return;
    const t0 = ctx.currentTime + (delay || 0);
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || "sine"; o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.2, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.05);
  }
  function noise(dur, vol, filterFreq, delay) {
    if (!ensure()) return;
    const t0 = ctx.currentTime + (delay || 0);
    const len = Math.max(1, (ctx.sampleRate * dur) | 0);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const f = ctx.createBiquadFilter(); f.type = "bandpass";
    f.frequency.value = filterFreq || 900; f.Q.value = 0.8;
    const g = ctx.createGain(); g.gain.value = vol || 0.25;
    src.connect(f); f.connect(g); g.connect(master); src.start(t0);
  }
  return {
    unlock: ensure,
    get muted() { return muted; },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    cast()   { noise(0.35, 0.16, 1600); tone(520, 0.3, "sine", 0.05, 980); },
    splash(big) { noise(big ? 0.5 : 0.28, big ? 0.4 : 0.22, 700); tone(240, 0.18, "sine", 0.08, 90); },
    nibble() { tone(880, 0.09, "sine", 0.1, 660); },
    bite()   { tone(1320, 0.12, "square", 0.12); tone(1760, 0.16, "square", 0.1, null, 0.09); noise(0.2, 0.2, 900); },
    hook()   { tone(440, 0.15, "triangle", 0.2, 880); },
    reel()   { tone(1500 + Math.random() * 500, 0.03, "square", 0.035); },
    strain() { tone(180, 0.12, "sawtooth", 0.05, 140); },
    snap()   { noise(0.15, 0.35, 2400); tone(900, 0.25, "sawtooth", 0.12, 120); },
    escape() { tone(520, 0.4, "sine", 0.14, 180); noise(0.3, 0.15, 600); },
    coin()   { tone(1568, 0.09, "square", 0.08); tone(2093, 0.14, "square", 0.08, null, 0.07); },
    buy()    { [784, 988, 1319].forEach((f, i) => tone(f, 0.14, "triangle", 0.14, null, i * 0.07)); },
    denied() { tone(220, 0.18, "square", 0.1, 185); },
    catchJingle(rarity) {
      const base = [523, 587, 659, 784, 880][rarity] || 523;
      [0, 4, 7, 12].forEach((s, i) =>
        tone(base * Math.pow(2, s / 12), 0.28, "triangle", 0.18, null, i * 0.11));
      if (rarity >= 3) [16, 19, 24].forEach((s, i) =>
        tone(base * Math.pow(2, s / 12), 0.4, "sine", 0.14, null, 0.45 + i * 0.12));
    },
    dayEnd(win) {
      (win ? [523, 659, 784, 1047] : [392, 349, 311, 262])
        .forEach((f, i) => tone(f, 0.45, "triangle", 0.16, null, i * 0.22));
    },
  };
})();

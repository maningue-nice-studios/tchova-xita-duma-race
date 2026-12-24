// All sound is made here, by code: a small guitar band in the spirit of marrabenta, the street, and the noises of the race.
let ctx, out, musicBus, fxBus, noise, roll, rollGain, seaGain, timer, next = 0, beat = 0;
const plucks = {};
export const sound = { on: true, music: true };
const hz = n => 440 * 2 ** ((n - 69) / 12);
function pluck(n, bright = 0.5) { // Karplus and Strong's string
  const key = n + '/' + bright; if (plucks[key]) return plucks[key]; const sr = ctx.sampleRate, len = sr * 1.1 | 0, b = ctx.createBuffer(1, len, sr), d = b.getChannelData(0), P = Math.round(sr / hz(n)), ring = new Float32Array(P); let last = 0;
  for (let i = 0; i < P; i++) { const w = Math.random() * 2 - 1; last = ring[i] = last + (w - last) * bright; }
  for (let i = 0, k = 0; i < len; i++, k = (k + 1) % P) { const v = ring[k]; d[i] = v * Math.min(1, (len - i) / 4000); ring[k] = (v + ring[(k + 1) % P]) * 0.4975; } return plucks[key] = b;
}
export function wake() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ctx = new A();
  out = ctx.createDynamicsCompressor(); out.connect(ctx.destination); musicBus = ctx.createGain(); fxBus = ctx.createGain(); musicBus.connect(out); fxBus.connect(out);
  noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const loop = (freq, q) => { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; s.loop = true; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0; s.connect(f).connect(g).connect(fxBus); s.start(); return [g, f]; };
  [rollGain, roll] = loop(170, 0.8); [seaGain] = loop(520, 0.3); setLevels(); next = ctx.currentTime + 0.1; timer = setInterval(band, 60);
}
export function setLevels() { if (!ctx) return; musicBus.gain.value = sound.on && sound.music ? 0.34 : 0; fxBus.gain.value = sound.on ? 0.8 : 0; }
export const hush = q => { if (ctx) out && (q ? ctx.suspend() : ctx.resume()); };
const play = (buf, t, g, bus = musicBus, rate = 1, pan = 0) => { const s = ctx.createBufferSource(), v = ctx.createGain(), p = ctx.createStereoPanner(); s.buffer = buf; s.playbackRate.value = rate; v.gain.value = g; p.pan.value = pan; s.connect(v).connect(p).connect(bus); s.start(t); return s; };
function tone(t, f0, f1, len, g, type = 'sine', bus = fxBus) { const o = ctx.createOscillator(), v = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + len); v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(g, t + 0.008); v.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(v).connect(bus); o.start(t); o.stop(t + len + 0.02); }
function hiss(t, freq, len, g, bus = fxBus, q = 1, type = 'bandpass') { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), v = ctx.createGain(); s.buffer = noise; f.type = type; f.frequency.value = freq; f.Q.value = q; v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(f).connect(v).connect(bus); s.start(t, Math.random()); s.stop(t + len + 0.02); }
// Eight bars in D: I IV V I, then a lift. Numbers are steps of the scale.
const CH = [[50, [0, 4, 7]], [55, [0, 4, 7]], [57, [0, 4, 7]], [50, [0, 4, 7]], [47, [0, 3, 7]], [55, [0, 4, 7]], [57, [0, 4, 10]], [50, [0, 4, 7]]];
const LEAD = [[74, , 78, 81, , 78, 76, 74], [79, , 83, 86, , 83, 81, 79], [81, , 85, 83, , 81, 79, 76], [78, , 76, 74, , , 69, 71], [74, 74, , 78, , 81, 78, ,], [79, , 78, 76, , 74, 71, ,], [73, , 76, 79, , 78, 76, 73], [74, , , 81, , 78, 74, ,]];
export let speed = 1; export const tempo = v => { speed = v; };
function band() {
  if (!ctx || ctx.state !== 'running') return; const step = 60 / (122 * speed) / 2;
  while (next < ctx.currentTime + 0.2) { const bar = (beat >> 3) % 8, i = beat % 8, round = (beat >> 6) % 4, [root, ch] = CH[bar], t = next + (i % 2 ? step * 0.09 : 0);
    if (i === 0 || i === 3 || i === 6) play(pluck(root - 12 + (i === 6 ? 7 : 0), 0.18), t, 1.25);
    if (i % 2) for (const [k, c] of ch.entries()) play(pluck(root + 12 + c, 0.45), t + k * 0.009, 0.3, musicBus, 1, -0.45);
    const n = round === 3 ? null : LEAD[bar][i]; if (n) { play(pluck(n, 0.75), t, 0.62, musicBus, 1, 0.3); if (round === 2) play(pluck(n - 3 - (n % 2), 0.6), t, 0.3, musicBus, 1, 0.45); } else if (round === 3) play(pluck(root + 24 + ch[(i * 2) % 3], 0.6), t, 0.32, musicBus, 1, 0.3);
    hiss(t, 7500, 0.045, i % 2 ? 0.16 : 0.08, musicBus, 0.8); if (i === 0 || i === 4 || (i === 7 && bar % 2)) tone(t, 130, 45, 0.16, 0.75, 'sine', musicBus); if (i === 2 || i === 6) { hiss(t, 1900, 0.1, 0.32, musicBus, 0.7); tone(t, 240, 180, 0.07, 0.2, 'triangle', musicBus); }
    beat++; next += step; } if (next < ctx.currentTime - 0.5) next = ctx.currentTime + 0.05;
}
export function rolling(v, sea) { if (!ctx) return; const t = ctx.currentTime; rollGain.gain.setTargetAtTime(Math.min(0.34, v * 0.022), t, 0.1); roll.frequency.setTargetAtTime(110 + v * 11, t, 0.1); seaGain.gain.setTargetAtTime(sea * (0.07 + 0.045 * Math.sin(t * 0.8)), t, 0.3); }
export const fx = {
  step: g => hiss(ctx.currentTime, 420, 0.05, 0.09 * g, fxBus, 1.5), count: () => tone(ctx.currentTime, 520, 500, 0.18, 0.4, 'triangle'), go: () => { const t = ctx.currentTime; for (const [i, n] of [74, 78, 81, 86].entries()) play(pluck(n, 0.9), t + i * 0.03, 0.8, fxBus); tone(t, 780, 760, 0.45, 0.35, 'triangle'); },
  sale: () => { const t = ctx.currentTime; tone(t, 1320, 1310, 0.09, 0.22, 'triangle'); tone(t + 0.07, 1980, 1970, 0.2, 0.22, 'triangle'); }, crash: () => { const t = ctx.currentTime; tone(t, 170, 42, 0.32, 0.9); hiss(t, 900, 0.25, 0.6); for (let i = 0; i < 4; i++) tone(t + 0.08 + i * 0.075, 330 - i * 30, 190, 0.07, 0.35); },
  hole: () => { const t = ctx.currentTime; tone(t, 150, 60, 0.14, 0.7); hiss(t, 500, 0.1, 0.35); }, bump: () => tone(ctx.currentTime, 260, 130, 0.09, 0.5, 'triangle'), scrape: () => hiss(ctx.currentTime, 2600, 0.22, 0.25, fxBus, 3), drink: () => { const t = ctx.currentTime; for (let i = 0; i < 4; i++) tone(t + i * 0.11, 260 + i * 45, 520 + i * 60, 0.08, 0.32); }, tired: () => { const t = ctx.currentTime; hiss(t, 900, 0.3, 0.2, fxBus, 1); hiss(t + 0.4, 700, 0.35, 0.18, fxBus, 1); },
  horn: (pan = 0, low = 1) => { const t = ctx.currentTime; for (const k of [0, 0.16]) for (const f of [415, 523]) tone(t + k, f * low, f * low * 0.995, 0.13, 0.085, 'square'); }, place: up => { const t = ctx.currentTime; tone(t, up ? 600 : 420, up ? 900 : 300, 0.16, 0.2, 'triangle'); }, finish: win => { const t = ctx.currentTime; (win ? [74, 78, 81, 86, 81, 86, 90] : [74, 78, 81, 78, 74]).forEach((n, i) => play(pluck(n, 0.9), t + i * 0.12, 0.9, fxBus)); },
};
for (const k in fx) { const f = fx[k]; fx[k] = (...a) => { if (ctx && ctx.state === 'running' && sound.on) f(...a); }; }

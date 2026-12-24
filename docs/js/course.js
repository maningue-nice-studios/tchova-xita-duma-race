// The road, from the railway station to Costa do Sol, as a line that everything else is measured from.
// s = metres along the road, d = metres to the right of its middle. x points east, z south, y up.
// The order of places follows the real Maputo. Lengths and bends are shortened by hand for a race of about three minutes.
const PIECES = [
  // metres, degrees to the right (minus = left), slope
  [150, 0, 0], [200, 0, 0], [130, -12, 0], [110, 0, 0.005],                 // Baixa
  [130, -62, 0.045], [190, 0, 0.062], [120, 34, 0.04], [120, 0, 0.008],     // up to Polana
  [130, -28, 0], [60, 0, -0.01],                                            // the top of the hill
  [130, 52, -0.07], [120, -70, -0.08], [110, 26, -0.05],                    // down to the sea
  [170, 0, 0], [150, 16, 0], [170, -20, 0], [150, 0, 0], [110, 0, 0], [320, -14, 0], // Av. Marginal and Costa do Sol
];
export const BEFORE = 150, HALF = 8, PAVE = 12.5;
export const FINISH = 2240;
export const LIGHTS = [205, 415, 742];
export const ZONES = [
  { from: -BEFORE, id: 'baixa' }, { from: 455, id: 'polana' }, { from: 990, id: 'hill' }, { from: 1540, id: 'marginal' }, { from: 2100, id: 'costa' },
];
export const zoneAt = s => { let z = ZONES[0]; for (const q of ZONES) if (s >= q.from) z = q; return z.id; };
const N = PIECES.reduce((a, p) => a + p[0], 0);
export const END = N - BEFORE;
const smooth = (a, w) => {
  const out = new Float32Array(a.length); let sum = 0;
  for (let i = -w; i < a.length; i++) { sum += (a[Math.min(i + w, a.length - 1)] || 0); if (i - w - 1 >= 0) sum -= a[i - w - 1]; if (i >= 0) out[i] = sum / (2 * w + 1); }
  return out;
};
let turn = new Float32Array(N + 1), rise = new Float32Array(N + 1), k = 0;
for (const [len, deg, g] of PIECES) for (let i = 0; i < len; i++, k++) { turn[k] = deg * Math.PI / 180 / len; rise[k] = g; }
turn = smooth(turn, 18); rise = smooth(rise, 22);
const X = new Float32Array(N + 1), Z = new Float32Array(N + 1), Y = new Float32Array(N + 1), H = new Float32Array(N + 1);
X[0] = -BEFORE; Y[0] = 3;
for (let i = 1; i <= N; i++) {
  H[i] = H[i - 1] + turn[i - 1]; const m = (H[i] + H[i - 1]) / 2;
  X[i] = X[i - 1] + Math.cos(m); Z[i] = Z[i - 1] + Math.sin(m); Y[i] = Y[i - 1] + rise[i - 1];
}
// The slopes do not have to add up by hand: whatever is left over is taken out evenly along the hill down.
{ const a = BEFORE + 1180, b = BEFORE + 1550, off = Y[b + 40] - 2.6;
  for (let i = a; i <= N; i++) { const t = Math.min(1, (i - a) / (b - a)); Y[i] -= off * t * t * (3 - 2 * t); }
  for (let i = 0; i < N; i++) rise[i] = Y[i + 1] - Y[i]; rise = smooth(rise, 6); }
const pick = (a, s) => { const f = Math.max(0, Math.min(N - 1.001, s + BEFORE)), i = f | 0; return a[i] + (a[i + 1] - a[i]) * (f - i); };
export const heightAt = s => pick(Y, s), headingAt = s => pick(H, s), slopeAt = s => pick(rise, s), bendAt = s => pick(turn, s);
// Where (s, d) is in the world.
export function at(s, d = 0, out = {}) {
  const h = pick(H, s); out.h = h; out.y = pick(Y, s);
  out.x = pick(X, s) - Math.sin(h) * d; out.z = pick(Z, s) + Math.cos(h) * d; out.g = pick(rise, s); return out;
}
// The shape of the land beside the road, as height above the road at that s.
const ease = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
export function landAt(s, d) {
  const a = Math.abs(d); if (a <= HALF) return 0; if (a <= PAVE) return 0.16;
  const y = heightAt(s), sea = ease((s - 900) / 90) * (d > 0 ? 1 : 0);
  let h = 0.12;
  if (sea > 0) h += sea * ((-y - 1.6) * ease((d - 15) / 34));                 // the land falls to the bay
  if (d < 0 && s > 1190) h += ease((s - 1190) / 110) * (1 - ease((s - 1500) / 130)) * 15 * ease((-d - 14) / 32); // the red bank above the road
  return h;
}

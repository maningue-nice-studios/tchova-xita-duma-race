// Carts, people and cars. Forward is +x, right is +z, up is y. All the people are invented.
import { THREE, Batch, PAINT, GLOSS, board, col } from './kit.js';
const COCO = [0x6f9e36, 0x7fae3e, 0x5c8a2f, 0x8fb04a, 0xa59a48];
let cocoGeo;
export const coconut = () => cocoGeo || (cocoGeo = (() => { const b = new Batch(); b.ball(0xffffff, 0, 0, 0, 0.17, 0.155, 0.155, 1, (x) => 0.84 + 0.16 * Math.abs(x)); b.ball(0xb9a06a, 0.155, 0, 0, 0.035, 0.05, 0.05, 0); return b.geometry(); })());
// Where each coconut lies on the cart, bottom layer first.
const PILE = []; for (const [y, nx, nz] of [[0.95, 5, 3], [1.18, 3, 2], [1.4, 3, 1]]) for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) PILE.push([(i - (nx - 1) / 2) * 0.35 + 0.05, y, (j - (nz - 1) / 2) * 0.34]);

export function makeCart(who) {
  const g = new THREE.Group(), body = new THREE.Group(), b = new Batch(), wood = 0xa8794a, dark = 0x3a2f28;
  for (let i = 0; i < 6; i++) b.box(i % 2 ? wood : 0x99693d, 0.05, 0.74, -0.46 + i * 0.184, 2.0, 0.05, 0.17);
  b.box(dark, 0.05, 0.68, -0.4, 2.0, 0.08, 0.07).box(dark, 0.05, 0.68, 0.4, 2.0, 0.08, 0.07);
  for (const z of [-0.56, 0.56]) { b.box(who.paint, 0.05, 0.93, z, 2.04, 0.32, 0.05); b.box(who.trim, 0.05, 1.1, z, 2.06, 0.05, 0.08); }
  b.box(who.paint, 1.06, 0.93, 0, 0.05, 0.32, 1.12).box(who.trim, 1.06, 1.1, 0, 0.08, 0.05, 1.18).box(who.paint, -0.96, 0.9, 0, 0.05, 0.26, 1.12);
  for (const z of [-0.46, 0.46]) b.bar(0x8d8f93, [-0.8, 0.7, z], [-1.62, 1.02, z], 0.035).bar(dark, [0.8, 0.68, z], [0.8, 0.12, z], 0.03);
  b.bar(0x2a2a2c, [-1.62, 1.02, -0.52], [-1.62, 1.02, 0.52], 0.045);
  b.bar(0x55585d, [0, 0.38, -0.7], [0, 0.38, 0.7], 0.05).box(dark, 0, 0.54, -0.4, 0.3, 0.26, 0.08).box(dark, 0, 0.54, 0.4, 0.3, 0.26, 0.08);
  b.bar(0x7a5434, [0.75, 1.0, 0.2], [1.02, 1.36, 0.42], 0.03).box(0xc9ced2, 0.62, 1.03, 0.12, 0.34, 0.1, 0.02, 0.6, 0, -0.6);          // the catana that opens them
  body.add(b.mesh());
  for (const z of [-0.592, 0.592]) { const t = board(who.cart, { w: 1.8, h: 0.24, bg: '#' + col(who.paint).getHexString(), fg: '#fff8e2' }); t.position.set(0.05, 0.93, z); if (z < 0) t.rotation.y = Math.PI; body.add(t); }
  const back = board(who.cart, { w: 1.0, h: 0.2, bg: '#' + col(who.paint).getHexString(), fg: '#fff8e2' }); back.position.set(-0.99, 0.9, 0); back.rotation.y = -Math.PI / 2; body.add(back);
  const nuts = new THREE.InstancedMesh(coconut(), PAINT, PILE.length), m = new THREE.Matrix4(), q = new THREE.Quaternion();
  PILE.forEach(([x, y, z], i) => { q.setFromEuler(new THREE.Euler(i * 1.7, i * 2.3, i)); m.compose(new THREE.Vector3(x + Math.sin(i * 5) * 0.03, y, z + Math.cos(i * 3) * 0.03), q, new THREE.Vector3(1, 1, 1)); nuts.setMatrixAt(i, m); nuts.setColorAt(i, col(COCO[i % 5])); });
  nuts.castShadow = true; nuts.frustumCulled = false; body.add(nuts); g.add(body);
  const wheels = [-0.7, 0.7].map(z => { const w = new Batch(); w.tube(0x1d1d20, 0, 0, 0, 0.38, 0.17, 1, 18, Math.PI / 2).tube(0xd6d8db, 0, 0, 0, 0.21, 0.185, 1, 12, Math.PI / 2); for (let i = 0; i < 5; i++) w.box(0x74777c, Math.cos(i * 1.257) * 0.12, Math.sin(i * 1.257) * 0.12, 0, 0.09, 0.09, 0.2, 0, 0, i * 1.257); const h = new THREE.Group(); h.position.set(0, 0.38, z); const mesh = w.mesh(); h.add(mesh); g.add(h); return mesh; });
  const man = makePerson(who); man.group.position.set(-2.02, 0, 0); g.add(man.group);
  return { group: g, body, nuts, wheels, man, capacity: PILE.length };
}

// A person with joints at hip, knee, shoulder and elbow.
export function makePerson({ shirt, legs, skin, hat = 'none', hatCol = 0, skirt = false, size = 1 }) {
  const group = new THREE.Group(), hips = new THREE.Group(); group.add(hips); group.scale.setScalar(size); hips.position.y = 0.92;
  const t = new Batch(), sh = col(shirt), dark = col(skin).multiplyScalar(0.8);
  t.ball(legs, 0, 0.02, 0, 0.17, 0.15, 0.19).tube(shirt, 0, 0.3, 0, 0.165, 0.46, 1.12, 12).ball(shirt, 0, 0.52, 0, 0.185, 0.11, 0.215, 1);
  t.ball(shirt, 0, 0.5, -0.2, 0.085, 0.09, 0.08).ball(shirt, 0, 0.5, 0.2, 0.085, 0.09, 0.08);
  t.tube(skin, 0.01, 0.65, 0, 0.06, 0.14).ball(skin, 0.03, 0.82, 0, 0.125, 0.155, 0.118, 2).ball(skin, 0.05, 0.75, 0, 0.09, 0.08, 0.085, 1);
  t.ball(dark, 0.155, 0.80, 0, 0.028, 0.03, 0.03, 0).ball(dark, 0.02, 0.81, -0.12, 0.03, 0.04, 0.02, 0).ball(dark, 0.02, 0.81, 0.12, 0.03, 0.04, 0.02, 0);
  for (const z of [-0.045, 0.045]) t.ball(0xf7f2ea, 0.137, 0.845, z, 0.012, 0.015, 0.02, 0).ball(0x140d0a, 0.148, 0.845, z, 0.008, 0.013, 0.013, 0);
  t.box(0xf3ece2, 0.139, 0.758, 0, 0.012, 0.011, 0.034).box(0x2a1510, 0.143, 0.885, -0.045, 0.012, 0.009, 0.042, 0, 0.12).box(0x2a1510, 0.143, 0.885, 0.045, 0.012, 0.009, 0.042, 0, -0.12);
  if (hat === 'none') t.ball(0x17110e, 0.005, 0.875, 0, 0.133, 0.125, 0.127, 1);
  if (hat === 'cap') t.ball(hatCol, 0.005, 0.885, 0, 0.14, 0.115, 0.134, 1).box(hatCol, 0.17, 0.895, 0, 0.16, 0.02, 0.17, 0, 0, -0.1);
  if (hat === 'straw') t.tube(hatCol, 0.01, 0.9, 0, 0.29, 0.02, 1, 16).tube(hatCol, 0.01, 0.97, 0, 0.145, 0.13, 0.82, 14).tube(0x7a3b22, 0.01, 0.925, 0, 0.15, 0.03, 1, 14);
  if (hat === 'scarf') t.ball(hatCol, -0.01, 0.89, 0, 0.145, 0.125, 0.138, 1).ball(hatCol, -0.12, 0.95, 0, 0.085, 0.085, 0.085, 0).ball(col(hatCol).multiplyScalar(0.8), -0.16, 0.9, 0.04, 0.05, 0.06, 0.05, 0);
  if (hat === 'braids') { t.ball(0x17110e, 0.0, 0.88, 0, 0.138, 0.13, 0.132, 1); for (let i = 0; i < 7; i++) t.bar(0x17110e, [-0.08, 0.86, -0.12 + i * 0.04], [-0.17, 0.6, -0.13 + i * 0.043], 0.02, 0.016, 5); }
  if (skirt) { t.tube(skirt, 0, -0.3, 0, 0.27, 0.66, 0.68, 14); for (let i = 0; i < 14; i++) t.ball([0xffd23f, 0xffffff, 0x1b1b1b][i % 3], Math.cos(i * 0.9) * (0.215 + (i % 4) * 0.014), -0.1 - (i % 4) * 0.13, Math.sin(i * 0.9) * (0.215 + (i % 4) * 0.014), 0.035, 0.05, 0.035, 0); }
  hips.add(t.mesh());
  const joint = (parent, x, y, z, build) => { const j = new THREE.Group(); j.position.set(x, y, z); const q = new Batch(); build(q); j.add(q.mesh()); parent.add(j); return j; };
  const arm = z => { const a = joint(hips, 0, 0.52, z * 1.13, q => q.bar(shirt, [0, 0.02, 0], [0, -0.15, z * 0.12], 0.068, 0.06).bar(skin, [0, -0.13, z * 0.1], [0, -0.29, z * 0.12], 0.046, 0.04));
    return [a, joint(a, 0, -0.29, z * 0.12, q => q.bar(skin, [0, 0, 0], [0, -0.25, 0], 0.041, 0.032).ball(skin, 0, -0.3, 0, 0.045, 0.06, 0.04))]; };
  const leg = z => { const a = joint(hips, 0, -0.03, z, q => q.bar(legs, [0, 0.02, 0], [0, -0.43, 0], 0.09, 0.066));
    return [a, joint(a, 0, -0.43, 0, q => q.bar(legs, [0, 0.03, 0], [0, -0.2, 0], 0.066, 0.06).bar(skin, [0, -0.18, 0], [0, -0.4, 0], 0.046, 0.036).ball(0xe9e4da, 0.05, -0.42, 0, 0.125, 0.045, 0.055))]; };
  const L = arm(-0.2), Rr = arm(0.2), l = skirt ? null : leg(-0.09), r = skirt ? null : leg(0.09);
  if (skirt) { const f = new Batch(); f.bar(skin, [0, -0.6, -0.08], [0, -0.86, -0.08], 0.045).bar(skin, [0, -0.6, 0.08], [0, -0.86, 0.08], 0.045).ball(0x5a3a22, 0.05, -0.88, -0.08, 0.12, 0.04, 0.05).ball(0x5a3a22, 0.05, -0.88, 0.08, 0.12, 0.04, 0.05); hips.add(f.mesh()); }
  return { group, hips, armL: L, armR: Rr, legL: l, legR: r };
}
// Running behind the cart with both hands on the bar. phase in radians, effort 0..1.4, ride = feet up, rolling downhill.
export function pushPose(p, phase, effort, ride, sad) {
  const a = Math.min(1, effort), sw = Math.sin(phase), lean = -0.16 - 0.26 * a;
  p.hips.rotation.z = ride ? -0.12 : lean; p.hips.position.y = 0.92 - 0.05 * a + (ride ? 0.16 : Math.abs(Math.cos(phase)) * 0.07 * a); p.hips.position.x = ride ? 0.05 : -0.18 * a;
  const run = (leg, s) => { if (!leg) return; if (ride) { leg[0].rotation.z = 0.55 + s * 0.15; leg[1].rotation.z = -1.25; return; } leg[0].rotation.z = s * (0.2 + 0.75 * a) - lean * 0.9; leg[1].rotation.z = -(0.15 + Math.max(0, -Math.cos(Math.asin(s) + (s === sw ? 0 : Math.PI))) * 0.5 + (0.5 - 0.5 * s) * 1.15 * a); };
  run(p.legL, sw); run(p.legR, -sw);
  const reach = sad ? 2.5 : 0.98 - lean * 0.75;
  for (const k of ['armL', 'armR']) { p[k][0].rotation.z = reach; p[k][1].rotation.z = sad ? 0.7 : 0.35 + a * 0.12; }
}

const GLASS = 0x26343f;
function wheels(b, xs, z, r) { for (const x of xs) for (const q of [-z, z]) b.tube(0x1a1a1c, x, r, q, r, 0.22, 1, 14, Math.PI / 2).tube(0xb9bdc2, x, r, q * 1.012, r * 0.56, 0.22, 1, 10, Math.PI / 2); }
function lamps(b, f, k, y, w) { for (const z of [-w, w]) b.box(0xfff6d8, f, y, z, 0.06, 0.15, 0.28).box(0xb51f1c, -k, y + 0.04, z, 0.06, 0.18, 0.2); b.box(0xf0e9c8, f + 0.03, y - 0.27, 0, 0.03, 0.12, 0.46).box(0xf2c21a, -k - 0.03, y - 0.27, 0, 0.03, 0.12, 0.46); }
const CARS = {
  sedan(b, c) { b.slab(c, [[-2.1, 0.32], [2.1, 0.32], [2.15, 0.68], [1.9, 0.86], [1.0, 0.95], [-1.45, 0.98], [-2.1, 0.92]], 0, 1.72, 0.06);
    b.slab(GLASS, [[-1.5, 0.95], [1.0, 0.93], [0.35, 1.4], [-0.95, 1.42]], 0, 1.5, 0.05).slab(c, [[-1.0, 1.38], [0.38, 1.36], [0.28, 1.46], [-0.9, 1.48]], 0, 1.44, 0.03);
    for (const z of [-0.74, 0.74]) b.bar(c, [-0.3, 0.95, z], [-0.33, 1.42, z * 0.97], 0.04); wheels(b, [-1.3, 1.32], 0.78, 0.32); lamps(b, 2.12, 2.1, 0.68, 0.6); },
  hatch(b, c) { b.slab(c, [[-1.8, 0.32], [1.8, 0.32], [1.84, 0.7], [1.5, 0.92], [0.9, 1.0], [-1.75, 1.0]], 0, 1.64, 0.06);
    b.slab(GLASS, [[-1.7, 0.98], [0.98, 0.98], [0.3, 1.46], [-1.45, 1.5]], 0, 1.46, 0.05).slab(c, [[-1.52, 1.45], [0.34, 1.42], [0.24, 1.52], [-1.4, 1.56]], 0, 1.4, 0.03);
    for (const z of [-0.72, 0.72]) b.bar(c, [-0.35, 1, z], [-0.4, 1.48, z * 0.97], 0.04).bar(c, [-1.2, 1, z], [-1.4, 1.5, z * 0.97], 0.08); wheels(b, [-1.15, 1.18], 0.74, 0.31); lamps(b, 1.82, 1.78, 0.7, 0.56); },
  chapa(b, c) { b.slab(c, [[-2.4, 0.34], [2.4, 0.34], [2.44, 0.95], [2.1, 1.22], [1.55, 2.02], [-2.3, 2.06], [-2.42, 1.9]], 0, 1.84, 0.07);
    for (const s of [-1, 1]) { const z = s * 0.925; for (const [x0, x1] of [[-2.15, -1.15], [-1.05, -0.05], [0.05, 0.95]]) s > 0 ? b.quad(GLASS, [x0, 1.18, z], [x1, 1.18, z], [x1, 1.8, z], [x0, 1.8, z]) : b.quad(GLASS, [x1, 1.18, z], [x0, 1.18, z], [x0, 1.8, z], [x1, 1.8, z]); s > 0 ? b.quad(GLASS, [1.05, 1.18, z], [1.98, 1.18, z], [1.55, 1.8, z], [1.05, 1.8, z]) : b.quad(GLASS, [1.98, 1.18, z], [1.05, 1.18, z], [1.05, 1.8, z], [1.55, 1.8, z]);
      b.box(0x1f5fae, -0.2, 0.82, s * 0.925, 4.2, 0.13, 0.02).box(0xe23b2e, -0.2, 0.7, s * 0.925, 4.2, 0.05, 0.02); }
    b.quad(GLASS, [2.13, 1.24, 0.78], [2.13, 1.24, -0.78], [1.66, 1.95, -0.72], [1.66, 1.95, 0.72]).quad(GLASS, [-2.43, 1.2, -0.72], [-2.43, 1.2, 0.72], [-2.4, 1.85, 0.7], [-2.4, 1.85, -0.7]);
    b.box(0x55585d, -0.4, 2.13, 0, 2.6, 0.05, 1.3).box(0xc98f3c, -0.9, 2.28, 0.2, 0.9, 0.28, 0.6).box(0x3f7f5f, 0.1, 2.24, -0.2, 0.7, 0.2, 0.7); wheels(b, [-1.5, 1.6], 0.84, 0.34); lamps(b, 2.45, 2.44, 0.8, 0.66); },
  pickup(b, c) { b.slab(c, [[-2.55, 0.45], [2.55, 0.45], [2.6, 0.95], [2.3, 1.1], [1.2, 1.16], [-2.55, 1.1]], 0, 1.86, 0.06); b.box(0x26231f, -1.5, 1.13, 0, 1.95, 0.06, 1.5);
    b.slab(GLASS, [[-0.45, 1.12], [1.28, 1.12], [0.75, 1.66], [-0.3, 1.7]], 0, 1.62, 0.05).slab(c, [[-0.36, 1.65], [0.78, 1.62], [0.68, 1.73], [-0.28, 1.76]], 0, 1.56, 0.03); b.bar(c, [0.3, 1.1, 0.8], [0.25, 1.7, 0.77], 0.04).bar(c, [0.3, 1.1, -0.8], [0.25, 1.7, -0.77], 0.04);
    for (let i = 0; i < 5; i++) b.ball([0xd9c08a, 0xcdb078][i % 2], -2.1 + i * 0.32, 1.35, (i % 2 - 0.5) * 0.6, 0.34, 0.26, 0.42, 1); wheels(b, [-1.6, 1.65], 0.84, 0.4); lamps(b, 2.58, 2.56, 0.88, 0.66); },
  txopela(b, c) { b.slab(c, [[-1.3, 0.35], [0.75, 0.35], [1.2, 0.6], [1.0, 1.05], [0.45, 1.05], [0.3, 0.6], [-0.3, 0.6], [-0.42, 0.95], [-1.3, 0.95]], 0, 1.24, 0.05).slab(0xf5c518, [[-1.32, 1.72], [0.9, 1.66], [0.8, 1.8], [-1.2, 1.88]], 0, 1.3, 0.04);
    for (const z of [-0.58, 0.58]) b.bar(0x22252a, [0.95, 1, z], [0.8, 1.7, z], 0.03).bar(0x22252a, [-0.35, 0.9, z], [-0.35, 1.75, z], 0.03).bar(0x22252a, [-1.2, 0.95, z], [-1.2, 1.78, z], 0.04); b.box(0x2c2a2a, -0.75, 0.95, 0, 0.5, 0.12, 1.0).box(0x2c2a2a, -1.05, 1.25, 0, 0.1, 0.55, 1.0).quad(GLASS, [1.0, 1.06, 0.5], [1.0, 1.06, -0.5], [0.84, 1.62, -0.48], [0.84, 1.62, 0.48]).box(0x15803d, -1.34, 1.35, 0, 0.03, 0.75, 1.15);
    b.tube(0x1a1a1c, 0.95, 0.24, 0, 0.24, 0.13, 1, 12, Math.PI / 2); wheels(b, [-0.9], 0.58, 0.25); b.ball(0xfff6d8, 1.2, 0.72, 0, 0.05, 0.1, 0.1).box(0xb51f1c, -1.33, 0.75, 0.45, 0.04, 0.12, 0.14).box(0xb51f1c, -1.33, 0.75, -0.45, 0.04, 0.12, 0.14);
    b.ball(0x5a3622, 0.35, 1.36, 0.0, 0.13, 0.16, 0.13).tube(0x3d6fb5, 0.3, 1.02, 0, 0.18, 0.5, 0.9); },
  lorry(b, c) { b.slab(c, [[1.9, 0.6], [3.62, 0.6], [3.66, 1.35], [3.45, 2.4], [1.95, 2.45]], 0, 2.2, 0.08).quad(GLASS, [3.68, 1.45, 0.9], [3.68, 1.45, -0.9], [3.5, 2.2, -0.86], [3.5, 2.2, 0.86]); for (const s of [-1, 1]) b.box(GLASS, 2.75, 1.82, s * 1.1, 0.9, 0.62, 0.03);
    b.box(0x2b2b2e, 0, 0.66, 0, 7.2, 0.18, 0.9).box(0x8b5a34, -0.95, 1.05, 0, 5.4, 0.12, 2.28); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.box(i % 2 ? 0x2f7f4d : 0x3a9660, -0.95, 1.3 + i * 0.3, s * 1.13, 5.4, 0.25, 0.06); for (let i = 0; i < 3; i++) b.box(0x3a9660, -3.63, 1.3 + i * 0.3, 0, 0.06, 0.25, 2.28);
    for (let i = 0; i < 15; i++) b.box([0xe0b13a, 0xd9742e, 0xc9d7dc][i % 3], -3.1 + (i % 5) * 1.05, 1.55 + (i / 5 | 0) * 0.5, ((i * 7) % 3 - 1) * 0.68, 0.98, 0.5, 0.66); wheels(b, [-2.6, -1.55, 2.7], 0.98, 0.5); lamps(b, 3.67, 3.66, 0.92, 0.86); },
};
const PAINTS = { sedan: [0xe9eaec, 0x9aa1a8, 0x2b3036, 0x7d1f22, 0x2e4d74, 0xc7ccd1], hatch: [0xd6342c, 0xe9eaec, 0x3a7fb8, 0x4b5157, 0xb9c2c6], chapa: [0xf2f0e9, 0xf6f4ee], pickup: [0xe9eaec, 0x5a6067, 0x7a1f20], txopela: [0xf5c518, 0x1f9a4c], lorry: [0xd9572b, 0x2a6cb0] };
const built = {};
export function makeCar(kind, look) { const list = PAINTS[kind], i = look * list.length | 0, key = kind + i; if (!built[key]) { const b = new Batch(); CARS[kind](b, list[i]); built[key] = b.geometry(); } const m = new THREE.Mesh(built[key], GLOSS); m.castShadow = m.receiveShadow = true; return m; }
export const TONES = [0x3f2618, 0x55331f, 0x6b4128, 0x7d4e31, 0x4a2c1c];
const BRIGHT = [0xe8432e, 0xffd23f, 0x17a398, 0xf26ca7, 0x1583c7, 0xf4f1e6, 0xf59a1b, 0x7b3fa0, 0x3aa655];
export function randomPerson(r) { const q = n => n * r() | 0, w = r() < 0.5; return makePerson({ shirt: BRIGHT[q(9)], legs: [0x27406b, 0x3b3b42, 0x6d5a3c, 0x8a7a5a, 0x20232b][q(5)], skin: TONES[q(5)], hat: w ? ['scarf', 'braids', 'braids'][q(3)] : ['none', 'cap', 'none'][q(3)], hatCol: BRIGHT[q(9)], skirt: w && r() < 0.75 ? [0xc7352b, 0x1f5fae, 0x7b3fa0, 0x17806f, 0xd97b1c][q(5)] : false, size: 0.93 + r() * 0.12 }); }

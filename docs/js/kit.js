// Small tools for building things out of simple shapes: one mesh per batch, colours kept in the vertices.
import * as THREE from '../lib/three/three.module.min.js';
export { THREE };
export const col = c => c instanceof THREE.Color ? c : new THREE.Color(c);
const cache = {};
const shape = (key, make) => cache[key] || (cache[key] = (g => g.index ? g.toNonIndexed() : g)(make()));
const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e4 = new THREE.Euler(), p4 = new THREE.Vector3(), s4 = new THREE.Vector3(), v = new THREE.Vector3(), n3 = new THREE.Matrix3(), up = new THREE.Vector3(0, 1, 0);
export class Batch {
  constructor() { this.p = []; this.n = []; this.c = []; this.base = new THREE.Matrix4(); }
  // Everything added after this is placed relative to (x, y, z), turned by ry.
  origin(x = 0, y = 0, z = 0, ry = 0) { this.base.compose(p4.set(x, y, z), q4.setFromEuler(e4.set(0, ry, 0)), s4.set(1, 1, 1)); return this; }
  add(geo, color, mat, shade) {
    m4.copy(this.base); if (mat) m4.multiply(mat); n3.getNormalMatrix(m4);
    const P = geo.attributes.position, N = geo.attributes.normal, c = col(color);
    for (let i = 0; i < P.count; i++) {
      const ly = P.getY(i), lx = P.getX(i), lz = P.getZ(i);
      v.fromBufferAttribute(P, i).applyMatrix4(m4); this.p.push(v.x, v.y, v.z);
      v.fromBufferAttribute(N, i).applyMatrix3(n3).normalize(); this.n.push(v.x, v.y, v.z);
      const k = shade ? shade(lx, ly, lz) : 1; this.c.push(c.r * k, c.g * k, c.b * k);
    }
    return this;
  }
  put(geo, color, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0, shade) {
    return this.add(geo, color, new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(sx, sy, sz)), shade);
  }
  box(color, x, y, z, w, h, d, ry = 0, rx = 0, rz = 0) { return this.put(shape('box', () => new THREE.BoxGeometry(1, 1, 1)), color, x, y, z, w, h, d, rx, ry, rz); }
  ball(color, x, y, z, r, ry = r, rz = r, detail = 1, shade) { return this.put(shape('ball' + detail, () => new THREE.SphereGeometry(1, [8, 12, 18][detail], [6, 8, 12][detail])), color, x, y, z, r, ry, rz, 0, 0, 0, shade); }
  tuft(color, x, y, z, rx, ry, rz, turn = 0) { return this.put(shape('tuft', () => new THREE.IcosahedronGeometry(1, 0)), color, x, y, z, rx, ry, rz, 0, turn); }
  tube(color, x, y, z, r, h, top = 1, seg = 10, rx = 0, ry = 0, rz = 0) { return this.put(shape(`tube${top}/${seg}`, () => new THREE.CylinderGeometry(top, 1, 1, seg)), color, x, y, z, r, h, r, rx, ry, rz); }
  // a round bar from a to b
  bar(color, a, b, r, r2 = r, seg = 7) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), D = B.clone().sub(A), L = D.length();
    return this.add(shape(`tube${(r2 / r).toFixed(2)}/${seg}`, () => new THREE.CylinderGeometry(+(r2 / r).toFixed(2), 1, 1, seg)), color, new THREE.Matrix4().compose(A.add(B).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(up, D.normalize()), new THREE.Vector3(r, L, r)));
  }
  // an outline drawn in x and y, given thickness along z
  slab(color, points, z, depth, bevel = 0) {
    const s = new THREE.Shape(points.map(p => new THREE.Vector2(p[0], p[1])));
    let g = new THREE.ExtrudeGeometry(s, { depth: depth - bevel * 2, bevelEnabled: bevel > 0, bevelSize: bevel, bevelOffset: -bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 4 });
    if (g.index) g = g.toNonIndexed(); g.computeVertexNormals(); g.translate(0, 0, z - depth / 2 + bevel); return this.add(g, color);
  }
  quad(color, a, b, c, d) {
    const A = v.set(...a).applyMatrix4(this.base).toArray(), B = v.set(...b).applyMatrix4(this.base).toArray(), C = v.set(...c).applyMatrix4(this.base).toArray(), D = v.set(...d).applyMatrix4(this.base).toArray();
    const u = B.map((q, i) => q - A[i]), w = C.map((q, i) => q - A[i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n) || 1, k = col(color);
    for (const q of [A, B, C, A, C, D]) { this.p.push(...q); this.n.push(n[0] / l, n[1] / l, n[2] / l); this.c.push(k.r, k.g, k.b); }
    return this;
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.computeBoundingSphere(); return g;
  }
  mesh(mat = PAINT, cast = true, receive = true) { const m = new THREE.Mesh(this.geometry(), mat); m.castShadow = cast; m.receiveShadow = receive; return m; }
}
export const PAINT = new THREE.MeshLambertMaterial({ vertexColors: true });
export const GLOSS = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 70, specular: 0x555555 });
export function canvasTexture(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
// A board with words on it, painted by hand.
export function board(text, { w = 4, h = 0.8, bg = '#fff', fg = '#222', font = 'Lilita One', edge, lit = false } = {}) {
  const W0 = Math.min(2048, 256 * w / h) | 0, t = canvasTexture(W0, Math.round(W0 * h / w), (g, W, H) => {
    g.fillStyle = bg; g.fillRect(0, 0, W, H); if (edge) { g.strokeStyle = edge; g.lineWidth = H * 0.05; g.strokeRect(H * 0.05, H * 0.05, W - H * 0.1, H - H * 0.1); }
    let z = H * 0.68 | 0; do { g.font = `${z}px "${font}", sans-serif`; z -= 6; } while (g.measureText(text).width > W * 0.88 && z > 20);
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, W / 2, H * 0.53);
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), lit ? new THREE.MeshBasicMaterial({ map: t }) : new THREE.MeshLambertMaterial({ map: t }));
}

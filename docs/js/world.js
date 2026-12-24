// Maputo as the race sees it: the road, the land beside it, buildings, trees, the bay and the sky. Everything is drawn by code.
import { THREE, Batch, PAINT, board, canvasTexture, col } from './kit.js';
import { at, landAt, heightAt, headingAt, zoneAt, HALF, PAVE, BEFORE, END, FINISH, LIGHTS } from './course.js';
import { rng } from './sim.js';
export const SUN = new THREE.Vector3(-0.62, 0.6, 0.42).normalize(); // late afternoon in December: the sun is in the west, behind the runners
const HAZE = 0xf3dcc0;
const p = {};
const MARK = new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });

function sky(scene) {
  const mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { sun: { value: SUN } },
    vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 d; uniform vec3 sun;
      float h(vec2 p){ p=fract(p*vec2(123.34,345.45)); p+=dot(p,p+34.345); return fract(p.x*p.y); }
      float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*n(p); p=p*2.03+7.1; a*=.5; } return s; }
      void main(){ vec3 v=normalize(d); float y=max(v.y,0.);
        vec3 c=mix(vec3(.93,.76,.56),vec3(.50,.71,.86),smoothstep(0.,.20,y)); c=mix(c,vec3(.13,.36,.68),smoothstep(.12,.75,y));
        float s=max(dot(v,sun),0.); c+=vec3(1.,.72,.42)*(pow(s,6.)*.18+pow(s,60.)*.4+pow(s,1800.)*6.);
        vec2 q=v.xz/(v.y+.16); float k=smoothstep(.52,.82,fbm(q*1.25+3.)); float lit=smoothstep(.4,.9,fbm(q*1.25+3.+sun.xz*.16));
        c=mix(c,mix(vec3(1.,.93,.83),vec3(.78,.74,.77),lit*.7),k*.8*smoothstep(.02,.2,y)); gl_FragColor=vec4(c,1.);
      }` });
  const m = new THREE.Mesh(new THREE.SphereGeometry(1400, 32, 20), mat); m.frustumCulled = false; m.renderOrder = -2; scene.add(m); return m;
}
function sea(scene) {
  const mat = new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, sun: { value: SUN }, haze: { value: new THREE.Vector3(0.953, 0.863, 0.753) } },
    vertexShader: 'varying vec3 w; void main(){ vec4 q=modelMatrix*vec4(position,1.); w=q.xyz; gl_Position=projectionMatrix*viewMatrix*q; }',
    fragmentShader: `varying vec3 w; uniform float t; uniform vec3 sun,haze;
      float h(vec2 p){ p=fract(p*vec2(123.34,345.45)); p+=dot(p,p+34.345); return fract(p.x*p.y); }
      float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      float wave(vec2 p){ return n(p*.22+t*vec2(.12,.2))*.6+n(p*.7-t*vec2(.3,.1))*.28+n(p*2.1+t*.5)*.12; }
      void main(){ vec3 v=normalize(cameraPosition-w); float dist=length(cameraPosition-w); vec2 q=w.xz; float e=.35, a=wave(q), f=1./(1.+dist*.012);
        vec3 nn=normalize(vec3((a-wave(q+vec2(e,0.)))*1.5*f,1.,(a-wave(q+vec2(0.,e)))*1.5*f));
        float fr=pow(1.-max(dot(v,nn),0.),4.); vec3 deep=mix(vec3(.035,.23,.27),vec3(.13,.42,.40),a);
        vec3 c=mix(deep,vec3(.62,.72,.76),fr*.8); vec3 r=reflect(-v,nn); float g=max(dot(r,sun),0.); c+=vec3(1.,.8,.55)*(pow(g,90.)*.9+pow(g,8.)*.1);
        c=mix(c,haze,smoothstep(250.,1250.,dist)*.9); gl_FragColor=vec4(c,1.);
      }` });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(4200, 4200).rotateX(-Math.PI / 2), mat); m.position.set(900, 0, -500); scene.add(m); return m;
}
// A ribbon along the road between a list of offsets.
function ribbon(s0, s1, ds, mat, { step = 4, lift = 0, u = d => d, v = s => s, color } = {}) {
  const P = [], U = [], C = [], I = [], n = Math.ceil((s1 - s0) / step), w = ds.length, c = new THREE.Color();
  for (let i = 0; i <= n; i++) { const s = Math.min(s1, s0 + i * step); for (const d of ds) { at(s, d, p); P.push(p.x, p.y + landAt(s, d) + (typeof lift === 'function' ? lift(s, d) : lift), p.z); U.push(u(d), v(s)); if (color) { color(c, s, d); C.push(c.r, c.g, c.b); } } }
  for (let i = 0; i < n; i++) for (let j = 0; j < w - 1; j++) { const a = i * w + j; I.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); if (color) g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(I); g.computeVertexNormals(); const N = g.attributes.normal; if (N.getY(0) < 0) { for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]]; g.setIndex(I); g.computeVertexNormals(); }
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; return m;
}
const speck = (g, W, H, r, n, cols, a, max = 2) => { for (let i = 0; i < n; i++) { g.globalAlpha = a * r(); g.fillStyle = cols[r() * cols.length | 0]; const z = 0.5 + r() * max; g.fillRect(r() * W, r() * H, z, z); } g.globalAlpha = 1; };
function roadTexture() {
  const r = rng(5);
  return canvasTexture(1024, 2048, (g, W, H) => { // 16 m across, 32 m along
    g.fillStyle = '#5b5855'; g.fillRect(0, 0, W, H); speck(g, W, H, r, 42000, ['#8b8680', '#36332f', '#726d66'], 0.5, 3);
    for (const d of [-6, -2, 2, 6]) for (const o of [-0.75, 0.75]) { const x = (d + o + 8) / 16 * W, k = g.createLinearGradient(x - 34, 0, x + 34, 0); k.addColorStop(0, 'rgba(30,28,26,0)'); k.addColorStop(0.5, 'rgba(30,28,26,.28)'); k.addColorStop(1, 'rgba(30,28,26,0)'); g.fillStyle = k; g.fillRect(x - 34, 0, 68, H); }
    for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(35,33,32,${0.25 + r() * 0.25})`; g.fillRect(r() * W, r() * H, 60 + r() * 170, 50 + r() * 240); }
    g.strokeStyle = 'rgba(28,25,23,.55)'; for (let i = 0; i < 16; i++) { g.lineWidth = 1 + r() * 2.4; g.beginPath(); let x = r() * W, y = r() * H; g.moveTo(x, y); for (let k = 0; k < 9; k++) g.lineTo(x += (r() - 0.5) * 70, y += (r() - 0.4) * 60); g.stroke(); }
    for (const x of [0, W]) { const k = g.createLinearGradient(x, 0, x ? W - 90 : 90, 0); k.addColorStop(0, 'rgba(186,150,104,.85)'); k.addColorStop(1, 'rgba(186,150,104,0)'); g.fillStyle = k; g.fillRect(x ? W - 90 : 0, 0, 90, H); }
    g.fillStyle = 'rgba(238,232,218,.86)'; for (const d of [-4, 4]) for (let i = 0; i < 4; i++) g.fillRect((d + 8) / 16 * W - 5, i * H / 4 + 60, 10, H / 4 * 0.45);
    g.fillStyle = 'rgba(240,186,60,.9)'; g.fillRect(W / 2 - 15, 0, 9, H); g.fillRect(W / 2 + 6, 0, 9, H);
    g.globalCompositeOperation = 'source-atop'; speck(g, W, H, r, 9000, ['#5b5855'], 0.9, 5);
  }, true);
}
const paveTexture = () => { const r = rng(9); return canvasTexture(512, 512, (g, W) => { // the small limestone cubes of a Portuguese pavement, with a wave in dark stone
  g.fillStyle = '#a99c88'; g.fillRect(0, 0, W, W); for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const wave = Math.abs(((x / 32 + Math.sin(y / 32 * Math.PI * 2) * 0.16 + 1) % 1) - 0.5) < 0.09, k = r() * 26; g.fillStyle = wave ? `rgb(${92 + k},${86 + k},${80 + k})` : `rgb(${212 + k},${200 + k},${178 + k})`; g.fillRect(x * 16 + 1 + r(), y * 16 + 1 + r(), 13.5, 13.5); } }, true); };
const groundTexture = () => { const r = rng(3); return canvasTexture(512, 512, (g, W, H) => { g.fillStyle = '#d8d8d8'; g.fillRect(0, 0, W, H); for (let i = 0; i < 240; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '120,120,120' : '255,255,255'},.10)`; g.beginPath(); g.ellipse(r() * W, r() * H, 14 + r() * 50, 10 + r() * 30, r() * 3, 0, 7); g.fill(); } speck(g, W, H, r, 22000, ['#ffffff', '#8c8c8c', '#b0b0b0'], 0.6, 3); }, true); };

// ---- buildings: the front looks along +z and stands on z = 0 ----
const PLASTER = [0xf2e3c6, 0xe9c49a, 0xf0d7a8, 0xd99a78, 0xcfdcd6, 0xf5efe2, 0xe7b7a0, 0xbfd2d8, 0xe8d49a];
const SHOPS = ['BARBEARIA ESTAMOS JUNTOS', 'MERCEARIA TIA ROSA', 'PADARIA BOM DIA', 'SALÃO PRINCESA', 'FERRAGEM DO POVO', 'TAKE AWAY MAGUMBA', 'CAPULANAS LINDAS', 'PÃO COM BAGIA', 'SUMOS E LANHOS', 'OFICINA HÁ-DE PEGAR', 'PAPELARIA ESCOLAR', 'CAFÉ JACARANDÁ', 'MODAS NELITA', 'TALHO CENTRAL'];
const SIGNCOL = [['#c8281e', '#fff3d6'], ['#f4c21d', '#2a2118'], ['#14539a', '#ffffff'], ['#1c7f4a', '#fff3d6'], ['#ffffff', '#c8281e'], ['#5b2a86', '#ffe27a']];
function windows(b, w, h0, h1, floors, dep, { gapX = 2.6, ww = 1.25, wh = 1.35, frame = 0xf7f2e6, glass = 0x33434d, sides = true, shutters = 0, r }) {
  const fh = (h1 - h0) / floors, n = Math.max(1, Math.floor((w - 0.8) / gapX));
  for (let f = 0; f < floors; f++) { const y = h0 + f * fh + fh * 0.28;
    for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * gapX, g = r() < 0.12 ? 0xd9b36c : r() < 0.3 ? 0x4a5f6b : glass;
      b.quad(frame, [x - ww / 2 - 0.1, y - 0.1, 0.03], [x + ww / 2 + 0.1, y - 0.1, 0.03], [x + ww / 2 + 0.1, y + wh + 0.1, 0.03], [x - ww / 2 - 0.1, y + wh + 0.1, 0.03]); b.quad(g, [x - ww / 2, y, 0.06], [x + ww / 2, y, 0.06], [x + ww / 2, y + wh, 0.06], [x - ww / 2, y + wh, 0.06]);
      if (shutters) for (const q of [-1, 1]) { const c = x + q * (ww / 2 + 0.32); b.quad(shutters, [c - 0.26, y, 0.08], [c + 0.26, y, 0.08], [c + 0.26, y + wh, 0.08], [c - 0.26, y + wh, 0.08]); }
      if (r() < 0.16) b.box(0xe6e3da, x + 0.2, y - 0.42, 0.22, 0.8, 0.5, 0.4); }
    if (sides) { const m = Math.max(1, Math.floor((dep - 1) / 3.2)); for (const q of [-1, 1]) for (let i = 0; i < m; i++) { const z = -((i + 0.5) / m) * dep, x = q * (w / 2 + 0.04), z0 = z + q * ww / 2, z1 = z - q * ww / 2; b.quad(glass, [x, y, z0], [x, y, z1], [x, y + wh, z1], [x, y + wh, z0]); } } }
}
function colonial(b, w, r) { // two or three floors over an arcade, the way the Baixa was built
  const f = 1 + (r() * 2 | 0), h = 4.2 + f * 3.5, c = PLASTER[r() * PLASTER.length | 0], dep = 14, trim = 0xfaf5e8;
  b.box(c, 0, h / 2, -dep / 2, w, h, dep).box(trim, 0, h + 0.15, -dep / 2 + 0.15, w + 0.5, 0.3, dep + 0.4).box(c, 0, h + 0.7, -0.3, w, 0.8, 0.3).box(trim, 0, h + 1.12, -0.3, w + 0.3, 0.14, 0.5);
  b.box(trim, 0, 4.1, 1.1, w, 0.28, 2.6); const n = Math.max(2, Math.round(w / 3.4));
  for (let i = 0; i <= n; i++) b.tube(trim, -w / 2 + 0.3 + i * (w - 0.6) / n, 2, 2.15, 0.17, 4, 0.85, 8);
  b.box(trim, 0, 5.15, 2.3, w, 0.08, 0.08); for (let i = 0; i < w / 0.6; i++) b.box(0x39443f, -w / 2 + 0.3 + i * 0.6, 4.7, 2.3, 0.04, 0.9, 0.04);
  for (let i = 0; i < n; i++) { const x = -w / 2 + (i + 0.5) * w / n; b.quad([0x3c4a50, 0x7a3b22, 0x2c6e5a][r() * 3 | 0], [x - 1.1, 0.1, 0.04], [x + 1.1, 0.1, 0.04], [x + 1.1, 2.8, 0.04], [x - 1.1, 2.8, 0.04]); }
  windows(b, w, 4.2, h, f, dep, { gapX: w / n, ww: 1.1, wh: 1.9, shutters: r() < 0.6 ? [0x2f6d5b, 0x7a3b22, 0x31557a][r() * 3 | 0] : 0, r }); return { h, sign: 3.45, z: 2.32 };
}
function flats(b, w, r, floors) { // concrete blocks from the sixties, balconies and laundry
  const c = [0xe8dcc4, 0xd8cdb8, 0xefe6d2, 0xc9b79c, 0xdfc4a0, 0xcbd3cf][r() * 6 | 0], dep = 13, h = 3.8 + floors * 3.05, a = [0xc85a3a, 0x3f7f8c, 0xd9a13a, 0x6b8f5a, 0xf3ead6][r() * 5 | 0];
  b.box(c, 0, h / 2, -dep / 2, w, h, dep).box(0xb9ab93, 0, h + 0.2, -dep / 2, w + 0.3, 0.4, dep + 0.3).box(0x8f8574, w * 0.2, h + 1.3, -dep / 2, 3, 2.2, 3).tube(0x20242a, -w * 0.25, h + 1.2, -dep * 0.6, 0.9, 1.7);
  windows(b, w, 3.8, h, floors, dep, { gapX: 2.9, r });
  const n = Math.max(1, Math.floor((w - 0.8) / 2.9)); for (let f = 0; f < floors; f++) for (let i = 0; i < n; i += 2) { const x = (i - (n - 1) / 2) * 2.9, y = 3.8 + f * 3.05; b.box(c, x, y + 0.12, 0.62, 2.6, 0.16, 1.25).box(a, x, y + 0.62, 1.2, 2.6, 0.85, 0.09); if (r() < 0.25) for (let k = 0; k < 4; k++) b.box([0xffffff, 0xe8432e, 0x1583c7, 0xffd23f][r() * 4 | 0], x - 0.9 + k * 0.6, y + 1.55, 1.15, 0.46, 0.6, 0.02); }
  for (let i = 0; i < w / 4; i++) b.quad([0x4d5a60, 0x86382a, 0x2d5f77][i % 3], [-w / 2 + 0.6 + i * 4, 0.05, 0.04], [-w / 2 + 3.6 + i * 4, 0.05, 0.04], [-w / 2 + 3.6 + i * 4, 2.7, 0.04], [-w / 2 + 0.6 + i * 4, 2.7, 0.04]);
  b.box(a, 0, 3.05, 0.9, w, 0.12, 1.8); return { h, sign: 3.45, z: 0.12 };
}
function tower(b, w, r, floors) { // the newer glass on the Marginal
  const h = floors * 3.3, dep = 16, c = [0x6f93a3, 0x5a7d92, 0x86a5ab][r() * 3 | 0]; b.box(c, 0, h / 2, -dep / 2, w, h, dep).box(0xf2ede2, 0, h + 0.4, -dep / 2, w + 0.4, 0.8, dep + 0.4);
  for (let f = 0; f <= floors; f++) b.box(0xeee8db, 0, f * 3.3, -dep / 2, w + 0.35, 0.55, dep + 0.35); for (const x of [-w / 2, 0, w / 2]) b.box(0xf5f0e5, x, h / 2, 0.1, 0.5, h, 0.5); return { h, sign: 0 };
}
function villa(b, w, r) { const c = PLASTER[r() * PLASTER.length | 0], h = r() < 0.5 ? 3.6 : 6.8, roof = 0xb4532f, z = -7, d = 9, ww = w - 5;
  b.box(c, 0, h / 2, z - d / 2, ww, h, d); const y = h, A = [-ww / 2 - 0.6, y, z + 0.6], B = [ww / 2 + 0.6, y, z + 0.6], C = [ww / 2 + 0.6, y, z - d - 0.6], D = [-ww / 2 - 0.6, y, z - d - 0.6], E = [-ww / 4, y + 2.3, z - d / 2], F = [ww / 4, y + 2.3, z - d / 2];
  b.quad(roof, A, B, F, E).quad(0x9c4627, C, D, E, F).quad(0xa84c2a, B, C, F, F).quad(0xa84c2a, D, A, E, E);
  b.origin_ = b.base.clone(); b.base.multiply(new THREE.Matrix4().makeTranslation(0, 0, z)); windows(b, ww, 0, h, h > 4 ? 2 : 1, d, { gapX: 2.8, r }); b.base.copy(b.origin_);
  b.box(0xf4ecdb, -w * 0.29, 0.95, 0, w * 0.42, 1.9, 0.25).box(0xf4ecdb, w * 0.29, 0.95, 0, w * 0.42, 1.9, 0.25).box(0x2d5b4a, 0, 0.95, 0, w * 0.16, 1.8, 0.08);
  for (let i = 0; i < 7; i++) b.ball(i % 3 ? [0xc2267e, 0xd83a8c, 0xe85aa0][i % 3] : 0x4f7d36, -w * 0.45 + r() * w * 0.36, 1.9 + r() * 0.3, 0.1, 0.55, 0.38, 0.4, 0); return { h, sign: 0 }; }
// ---- trees ----
function flamboyant(b, x, y, z, k, r) { // acácia rubra, in flower in December
  const T = 0x6b5a48, h = 3.6 * k; b.bar(T, [x, y, z], [x + 0.2, y + h * 0.62, z], 0.24 * k, 0.17 * k);
  for (let i = 0; i < 4; i++) { const a = i * 1.57 + r(); b.bar(T, [x + 0.2, y + h * 0.6, z], [x + Math.cos(a) * 1.7 * k, y + h * 1.05, z + Math.sin(a) * 1.7 * k], 0.12 * k, 0.06 * k, 5); }
  for (let i = 0; i < 6; i++) { const a = i * 1.05 + r() * 0.5, q = i ? 2.0 * k : 0; b.ball([0x6a9a3c, 0x78a845, 0x5f8f38][i % 3], x + Math.cos(a) * q, y + h * 1.12 + r() * 0.4, z + Math.sin(a) * q, 1.75 * k, 0.72 * k, 1.75 * k, 0, (_, Y) => 0.9 + 0.12 * Y); }
  const bloom = r() < 0.8 ? 46 : 14; for (let i = 0; i < bloom; i++) { const a = i * 2.4 + r() * 0.6, q = 3.45 * Math.sqrt((i + 0.6) / bloom) * k, z0 = (0.3 + r() * 0.3) * k; b.tuft([0xf04028, 0xff6a3c, 0xe03222, 0xff5030][i % 4], x + Math.cos(a) * q, y + h * 1.12 + (0.78 - 0.062 * (q / k) ** 2 + r() * 0.12) * k, z + Math.sin(a) * q, z0, z0 * 0.6, z0, a); }
}
function shade(b, x, y, z, k, r) { b.bar(0x5e4d3d, [x, y, z], [x, y + 2.6 * k, z], 0.26 * k, 0.18 * k); for (let i = 0; i < 7; i++) { const a = i * 0.9, q = i ? 1.35 * k : 0; b.ball([0x5a8c3a, 0x679a42, 0x4f7f36, 0x74a448][i % 4], x + Math.cos(a) * q, y + (3.9 + r() * 0.9 + (i ? 0 : 0.8)) * k, z + Math.sin(a) * q, 1.5 * k, 1.15 * k, 1.5 * k, 0, (_, Y) => 0.86 + 0.16 * Y); } }
function palm(b, x, y, z, k, r) {
  const lean = (r() - 0.5) * 2.2, la = r() * 6.28, H = 6.6 * k; let a = [x, y - 0.3, z]; for (let i = 1; i <= 4; i++) { const t = i / 4, q = [x + Math.cos(la) * lean * t * t, y + H * t, z + Math.sin(la) * lean * t * t]; b.bar(i % 2 ? 0x8a7860 : 0x7c6b55, a, q, 0.2 - t * 0.06, 0.18 - t * 0.06, 6); a = q; }
  for (let i = 0; i < 12; i++) { const f = i / 12 * 6.283 + r() * 0.3, up = 0.35 + r() * 0.6, L = (2.9 + r() * 0.6) * k, c = [0x5b8a35, 0x4b7a2f, 0x6d9a3d][i % 3], cx = Math.cos(f), cz = Math.sin(f); let q = a, wq = 0.05;
    for (let j = 1; j <= 4; j++) { const t = j / 4, e = [a[0] + cx * L * t, a[1] + up * L * (t * 0.95 - t * t * 1.25), a[2] + cz * L * t], w = [0, 0.42, 0.5, 0.36, 0.03][j]; for (const s of [-1, 1]) { const A = [q[0] - cz * wq * s, q[1] - wq * 0.55, q[2] + cx * wq * s], B = [e[0] - cz * w * s, e[1] - w * 0.55, e[2] + cx * w * s]; if (s > 0) b.quad(c, q, A, B, e).quad(c, q, e, B, A); else b.quad(c, q, e, B, A).quad(c, q, A, B, e); } q = e; wq = w; } }
  for (let i = 0; i < 4; i++) b.ball(0x7da03c, a[0] + Math.cos(i * 1.6) * 0.26, a[1] - 0.22, a[2] + Math.sin(i * 1.6) * 0.26, 0.17, 0.19, 0.17, 0);
}
function casuarina(b, x, y, z, k, r) { b.bar(0x6d5a48, [x, y - 0.3, z], [x, y + 5 * k, z], 0.17, 0.08, 6); for (let i = 0; i < 6; i++) b.ball([0x54704a, 0x4a6642, 0x5f7a50][i % 3], x + (r() - 0.5) * 1.3, y + (2.4 + i * 0.95) * k, z + (r() - 0.5) * 1.3, (1.6 - i * 0.17) * k, 1.0 * k, (1.6 - i * 0.17) * k, 0, (_, Y) => 0.72 + 0.3 * Y); }
function umbrella(b, x, y, z, c) { b.bar(0xded6c6, [x, y, z], [x, y + 2.2, z], 0.03); b.put(new THREE.ConeGeometry(1.25, 0.5, 10).toNonIndexed(), c, x, y + 2.2, z, 1, 1, 1); b.box(0x8a5a34, x + 0.4, y + 0.4, z + 0.3, 1.1, 0.08, 0.6).box(0x6a4427, x + 0.4, y + 0.2, z + 0.3, 0.9, 0.4, 0.4); }
function boat(b, x, y, z, ry, c) { const keep = b.base.clone(); b.base.multiply(new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z)); b.slab(c, [[-2.6, 0.2], [2.2, 0.2], [3.1, 0.95], [-2.8, 0.85]], 0, 1.4, 0.1).slab(0xf5efdf, [[-2.7, 0.82], [3.0, 0.88], [3.1, 1.0], [-2.8, 0.95]], 0, 1.5, 0.02).box(0x5b4632, 0, 0.98, 0, 4.3, 0.04, 1.1).bar(0x7b6248, [0.4, 0.6, 0], [0.4, 4.6, 0], 0.05); b.base.copy(keep); }

export function buildWorld(scene) {
  const r = rng(77), group = new THREE.Group(), chunks = []; scene.add(group);
  const dome = sky(scene), water = sea(scene);
  scene.fog = new THREE.Fog(HAZE, 130, 900);
  const roadMat = new THREE.MeshLambertMaterial({ map: roadTexture() }), paveMat = new THREE.MeshLambertMaterial({ map: paveTexture() }), landMat = new THREE.MeshLambertMaterial({ map: groundTexture(), vertexColors: true });
  const C = { dirt: col(0xc9a87a), grass: col(0x8fa05a), red: col(0xb5623c), sand: col(0xf0dcb0), wet: col(0xbfa67c), garden: col(0x7f9a50), bank: col(0x7e8f4a) };
  const land = (c, s, d) => { const z = zoneAt(s), n = Math.sin(s * 0.13 + d * 0.31) * Math.sin(s * 0.051 - d * 0.17), a = Math.abs(d);
    if (z === 'baixa') c.copy(C.dirt); else if (z === 'polana') c.copy(C.garden).lerp(C.dirt, 0.3); else c.copy(C.grass);
    if (d > 0 && s > 930) { const t = Math.min(1, (s - 930) / 60); if (s < 1540) c.lerp(a < 20 ? C.garden : n > 0.1 ? C.bank : C.red, t); else c.copy(a < 15.5 ? C.garden : a > 33 ? C.wet : C.sand); }
    if (d < 0 && s > 1190 && s < 1600 && a > 14) c.lerp(n > 0.2 ? C.bank : C.red, 0.85); c.multiplyScalar(0.94 + n * 0.1); };
  for (let s = -BEFORE; s < END - 5; s += 120) {
    const e = Math.min(END - 1, s + 120), g = new THREE.Group(); g.userData.s = s + 60;
    g.add(ribbon(s, e, [-8, -4, 0, 4, 8], roadMat, { u: d => (d + 8) / 16, v: q => q / 32 }));
    for (const k of [-1, 1]) {
      const o = q => q.map(x => x * k).sort((a, b) => a - b), t = { u: d => d / 4, v: q => q / 4 };
      g.add(ribbon(s, e, o([8.02, 10, PAVE]), paveMat, t)); const b = new Batch(); for (let q = s; q < e; q += 4) { const A = at(q, k * 8, {}), B = at(Math.min(q + 4, e), k * 8, {}); b.quad((q / 4 | 0) % 2 ? 0xd8d0c0 : 0xcac2b2, ...(k < 0 ? [[A.x, A.y, A.z], [B.x, B.y, B.z], [B.x, B.y + 0.17, B.z], [A.x, A.y + 0.17, A.z]] : [[B.x, B.y, B.z], [A.x, A.y, A.z], [A.x, A.y + 0.17, A.z], [B.x, B.y + 0.17, B.z]])); } g.add(b.mesh(PAINT, false));
      g.add(ribbon(s, e, o([12.45, 14, 16, 19, 23, 28, 34, 41, 49, 70]), landMat, { u: d => d / 9, v: q => q / 9, color: land }));
      if (k < 0 || s < 800) g.add(ribbon(s, e, o([69, 120, 200]), landMat, { step: 12, lift: -0.5, u: d => d / 9, v: q => q / 9, color: land }));
    }
    g.userData.b = new Batch(); g.userData.m = new Batch(); chunks.push(g); group.add(g);
  }
  const chunk = s => chunks[Math.max(0, Math.min(chunks.length - 1, Math.floor((s + BEFORE) / 120)))];
  // Turns a batch so that +x runs along the road and +z points at it. Works for both sides.
  const face = (s, d, off = 0) => { const b = chunk(s).userData.b; at(s, d, p); b.origin(p.x, p.y + landAt(s, d) + off, p.z, -p.h + (d > 0 ? Math.PI : 0)); return b; };
  const flat = (s, d) => { const b = chunk(s).userData.b; at(s, d, p); b.origin(p.x, p.y + landAt(s, d), p.z, -p.h); return b; };
  const hang = (mesh, s, d, y, ry = 0) => { at(s, d, p); mesh.position.set(p.x, p.y + y, p.z); mesh.rotation.y = -p.h + ry; chunk(s).add(mesh); return mesh; };
  const crossing = s => LIGHTS.some(x => Math.abs(x - s) < 11);

  // Side streets, stop lines, zebra crossings and the start line.
  for (const s of LIGHTS) { for (const k of [-1, 1]) for (let d = 8; d < 66; d += 4) { const m = chunk(s).userData.m.origin(), q = (x, y) => { at(x, k * y, p); return [p.x, p.y + landAt(s, k * y) + 0.05, p.z]; }; const A = q(s - 6.5, d), B = q(s + 6.5, d), D = q(s + 6.5, d + 4), E = q(s - 6.5, d + 4); m.quad(0x5a5652, ...(k > 0 ? [A, E, D, B] : [A, B, D, E])); }
    for (const e of [-1, 1]) { const m = chunk(s).userData.m; at(s + e * 8.1, 0, p); m.origin(p.x, p.y + 0.012, p.z, -p.h); for (let i = 0; i < 13; i++) m.box(0xeee8da, 0, 0, -7.4 + i * 1.23, 2.0, 0.004, 0.62); at(s + e * 9.6, -4 * e, p); m.origin(p.x, p.y + 0.012, p.z, -p.h); m.box(0xeee8da, 0, 0, 0, 0.35, 0.004, 7.6); } }
  const checks = (s, n = 16) => { const m = chunk(s).userData.m; at(s, 0, p); m.origin(p.x, p.y + 0.012, p.z, -p.h); for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) m.box((i + j) % 2 ? 0xf4efe2 : 0x23211f, j * 1 - 0.5, 0, -7.5 + i, 1, 0.004, 1); };
  checks(0.4); checks(FINISH);

  // ---- landmarks ----
  const taken = []; const keep = (a, b, side) => taken.push([a, b, side]); const free = (s, w, side) => !taken.some(t => t[2] === side && s + w > t[0] && s < t[1]);
  { // the railway station on Praça dos Trabalhadores: green and white, an iron dome
    keep(-60, 66, -1); const b = face(4, -30), G = 0x7fae8c, W = 0xf7f3e6; b.box(G, 0, 5, -7, 62, 10, 13).box(W, 0, 10.2, -7, 63, 0.5, 14).box(W, 0, 0.5, -0.3, 62.4, 1, 0.8).box(W, 0, 5.1, 0.05, 62.4, 0.4, 0.5);
    for (let i = -9; i <= 9; i++) { if (Math.abs(i) < 2) continue; const x = i * 3.2; b.box(W, x + 1.6, 5, 0.1, 0.45, 10, 0.5); b.quad(0x3f4f4a, [x - 0.95, 0.9, 0.05], [x + 0.95, 0.9, 0.05], [x + 0.95, 3.6, 0.05], [x - 0.95, 3.6, 0.05]); b.tube(0x3f4f4a, x, 3.6, 0.0, 0.95, 0.12, 1, 14, Math.PI / 2); b.quad(0x3f4f4a, [x - 0.8, 6.1, 0.05], [x + 0.8, 6.1, 0.05], [x + 0.8, 8.6, 0.05], [x - 0.8, 8.6, 0.05]); }
    for (const x of [-29, 29]) b.box(G, x, 7, -6, 7, 14, 15).box(W, x, 14.2, -6, 7.8, 0.5, 15.8).box(W, x, 9, 1.6, 2.6, 4, 0.1).box(0x3f4f4a, x, 9, 1.68, 1.9, 3.2, 0.1);
    b.box(G, 0, 7.5, -5.5, 11, 15, 12).box(W, 0, 15.2, -5.5, 12, 0.6, 13); for (const x of [-4.7, -2.7, 2.7, 4.7]) b.tube(W, x, 6, 1.2, 0.42, 10.4, 0.88, 12); b.box(W, 0, 11.6, 0.9, 11.4, 0.8, 1.6).box(W, 0, 0.4, 1.4, 11.4, 0.8, 2.2).box(0x33413d, 0, 4, 0.6, 3.6, 7, 0.2).tube(0x33413d, 0, 7.5, 0.6, 1.8, 0.2, 1, 18, Math.PI / 2);
    b.tube(W, 0, 16.6, -5.5, 4.6, 2.4, 1, 20).ball(0x5f7f78, 0, 17.6, -5.5, 4.7, 5.6, 4.7, 2).tube(0xc4a24a, 0, 23.6, -5.5, 0.7, 1.6, 0.8).ball(0xc4a24a, 0, 24.7, -5.5, 0.5); b.tube(W, 0, 13.4, 0.55, 0.95, 0.12, 1, 20, Math.PI / 2).box(0x222222, 0, 13.7, 0.64, 0.08, 0.6, 0.04).box(0x222222, 0.2, 13.4, 0.64, 0.4, 0.08, 0.04);
    const t = board('ESTAÇÃO CENTRAL', { w: 9, h: 0.75, bg: '#f7f3e6', fg: '#2f5a46' }); hang(t, 4, -28.25, 11.75);
    for (let i = 0; i < 7; i++) if (i !== 3) palm(flat(-32 + i * 12, -17.5), 0, 0, 0, 1.15, r); }
  { // the central market
    keep(296, 346, -1); const b = face(321, -17), Rr = 0xb9472f, W = 0xf6eeda; b.box(Rr, 0, 3.2, -9, 46, 6.4, 18).box(W, 0, 6.5, -9, 47, 0.4, 19); for (let i = -6; i <= 6; i++) if (i) { const x = i * 3.4; b.box(W, x + 1.7, 3.2, 0.1, 0.4, 6.4, 0.4); b.quad(0x4a3a30, [x - 1.1, 0.1, 0.05], [x + 1.1, 0.1, 0.05], [x + 1.1, 3.4, 0.05], [x - 1.1, 3.4, 0.05]); b.tube(0x4a3a30, x, 3.4, 0, 1.1, 0.12, 1, 14, Math.PI / 2); }
    b.box(W, 0, 5.4, -1.6, 8, 10.8, 4.4).tube(0x4a3a30, 0, 3.2, 0.62, 2, 0.12, 1, 20, Math.PI / 2).box(0x4a3a30, 0, 1.6, 0.64, 4, 3.2, 0.08).box(Rr, 0, 11, -1.6, 8.8, 0.5, 5.2); for (const x of [-3.2, 3.2]) b.box(W, x, 12.2, -1.6, 1.6, 2.4, 1.6).ball(0x5f7f78, x, 13.4, -1.6, 1, 1.3, 1); b.ball(0x5f7f78, 0, 11.4, -1.6, 2.4, 2.6, 2);
    hang(board('MERCADO CENTRAL', { w: 7, h: 1.1, bg: '#b9472f', fg: '#fff3d6' }), 321, -16.3, 8.2);
    for (let i = 0; i < 7; i++) { const c = flat(300 + i * 7, -14.2); umbrella(c, 0, 0, 0, [0xe8432e, 0xffd23f, 0x1583c7, 0x3aa655][i % 4]); for (let k = 0; k < 6; k++) c.ball([0xf08a24, 0xd8342a, 0x7fae3e, 0xf2c94c][(i + k) % 4], 0.1 + (k % 3) * 0.28, 0.52, 0.12 + (k / 3 | 0) * 0.3, 0.13, 0.12, 0.13, 0); } }
  { // the cathedral, seen over the roofs
    const b = face(452, -96), W = 0xfbf9f2; b.box(W, 0, 8, -10, 18, 16, 30).box(W, 0, 16, 4, 7, 32, 7).box(W, 0, 36, 4, 5, 10, 5).box(W, 0, 44, 4, 3.2, 8, 3.2).put(new THREE.ConeGeometry(1, 1, 4).toNonIndexed(), W, 0, 53, 4, 2.4, 11, 2.4, 0, Math.PI / 4).box(0xd8cfa8, 0, 60, 4, 0.2, 4, 0.2).box(0xd8cfa8, 0, 60.6, 4, 1.6, 0.2, 0.2); for (let i = 0; i < 6; i++) b.box(0x7d95a5, 0, 8 + i * 4.4, 7.55, 1.6, 3, 0.1); }
  { // the grand white hotel at Polana
    keep(842, 936, -1); const b = face(889, -36), W = 0xfcf8ec, Q = 0xe9dfc4; b.box(W, 0, 7, -8, 66, 14, 14).box(Q, 0, 14.2, -8, 67, 0.5, 15).box(W, 0, 9, -5, 20, 18, 16).box(Q, 0, 18.2, -5, 21, 0.6, 17); for (const x of [-31, 31]) b.box(W, x, 8.4, -6, 11, 16.8, 16).put(new THREE.ConeGeometry(1, 1, 4).toNonIndexed(), 0xb4532f, x, 18.3, -6, 9.6, 3, 11.5, 0, Math.PI / 4);
    b.put(new THREE.ConeGeometry(1, 1, 4).toNonIndexed(), 0xb4532f, 0, 20.4, -5, 15, 4, 12, 0, Math.PI / 4); b.origin_ = b.base.clone(); b.base.multiply(new THREE.Matrix4().makeTranslation(0, 0, -0.95)); windows(b, 62, 1, 13.6, 4, 12, { gapX: 3.1, r, sides: false }); b.base.copy(b.origin_); b.base.multiply(new THREE.Matrix4().makeTranslation(0, 0, 3.05)); windows(b, 19, 5, 17.6, 4, 12, { gapX: 3.1, r, sides: false }); b.base.copy(b.origin_);
    for (let i = 0; i < 6; i++) b.tube(W, -8.5 + i * 3.4, 2.3, 5.6, 0.3, 4.6, 0.9, 10); b.box(W, 0, 4.8, 4.6, 19.5, 0.5, 4); hang(board('POLANA', { w: 7, h: 1.2, bg: '#fcf8ec', fg: '#8a6a2a' }), 889, -29.2, 6.0);
    for (let i = 0; i < 8; i++) palm(flat(850 + i * 11, i % 2 ? -17 : -21), 0, 0, 0, 1.2, r); flat(889, -14).box(0xf4ecdb, 0, 0.5, 0, 80, 1, 0.3); }
  { // the lookout at the top, bougainvillea and a stone balustrade over the bay
    for (let s = 1000; s < 1190; s += 3) { const b = flat(s, 14.6); b.box(0xe8dfca, 0, 1.0, 0, 3.1, 0.14, 0.3).box(0xe8dfca, 0, 0.12, 0, 3.1, 0.2, 0.3); for (let i = 0; i < 4; i++) b.tube(0xf2ead8, -1.1 + i * 0.75, 0.55, 0, 0.09, 0.8, 0.8, 7); if (r() < 0.4) for (let i = 0; i < 4; i++) b.ball([0xc2267e, 0xe04f9a, 0x4f7d36, 0xd83a8c][i], r() * 2 - 1, 0.8 + r() * 0.5, 0.25, 0.55, 0.4, 0.4, 0); }
    for (let s = 1006; s < 1190; s += 22) { const b = flat(s, 11.4); b.box(0x8a5a34, 0, 0.45, 0, 1.7, 0.07, 0.45).box(0x55585d, -0.6, 0.22, 0, 0.08, 0.44, 0.4).box(0x55585d, 0.6, 0.22, 0, 0.08, 0.44, 0.4); } }
  { // the seafood house at the end of the road, white and rounded
    keep(2222, 2300, -1); const b = face(2262, -20), W = 0xfdf9ee, B = 0x2a7fb0; b.box(W, 0, 2.4, -8, 40, 4.8, 15).box(B, 0, 4.9, -8, 41, 0.35, 16).box(W, 0, 6.6, -9, 24, 3.4, 12).box(B, 0, 8.4, -9, 25, 0.3, 13); for (const x of [-20, 20]) b.tube(W, x, 2.4, -7, 6.4, 4.8, 1, 24).tube(B, x, 4.9, -7, 6.7, 0.35, 1, 24); b.box(W, 0, 7, -4, 5, 9.5, 5).tube(B, 0, 12.3, -4, 0.3, 2).box(W, 0, 3.4, 2.2, 38, 0.25, 4.6);
    for (let i = 0; i < 12; i++) b.tube(W, -18.4 + i * 3.35, 1.7, 4.2, 0.16, 3.4, 1, 8); for (let i = 0; i < 11; i++) { const x = -16.7 + i * 3.35; b.quad(0x2f4650, [x - 1.2, 0.5, -0.45], [x + 1.2, 0.5, -0.45], [x + 1.2, 2.9, -0.45], [x - 1.2, 2.9, -0.45]); b.tube(0xf6f1e4, x, 0.74, 2.6, 0.55, 0.06, 1, 12).tube(0x8c8c8c, x, 0.36, 2.6, 0.05, 0.7); }
    hang(board('COSTA DO SOL', { w: 11, h: 1.6, bg: '#fdf9ee', fg: '#1c6d9c' }), 2262, -17.7, 4.7); }
  { // the finish: a banner across the road
    const b = flat(FINISH, 0); for (const z of [-9.4, 9.4]) b.box(0xe8432e, 0, 3.4, z, 0.45, 6.8, 0.45).box(0xffd23f, 0, 0.3, z, 0.9, 0.6, 0.9); b.box(0xe8432e, 0, 6.2, 0, 0.3, 1.7, 19.2);
    const t = board('TCHOVA XITA DUMA!  ·  CHEGADA', { w: 18, h: 1.45, bg: '#ffd23f', fg: '#b3261a' }); hang(t, FINISH - 0.17, 0, 6.2, -Math.PI / 2);
    for (let i = 0; i < 26; i++) { const z = -9 + i * 0.72; b.quad([0xe8432e, 0xffd23f, 0x1f8f4e, 0x1583c7, 0xffffff][i % 5], [-0.2, 5.3, z], [-0.2, 5.3, z + 0.5], [-0.2, 4.7, z + 0.25], [-0.2, 4.7, z + 0.25]); } }

  // ---- everything ordinary ----
  let shop = 0;
  for (const k of [-1, 1]) {
    let s = k < 0 ? -140 : -140;
    while (s < END - 50) {
      const z = zoneAt(s); if (k > 0 && s > 925) break;
      const w = z === 'baixa' ? 13 + r() * 10 : z === 'polana' ? 15 + r() * 8 : 17 + r() * 10, mid = s + w / 2;
      if (!free(s, w, k) || LIGHTS.some(x => s < x + 9 && s + w > x - 9)) { s += 3; continue; }
      if (z === 'hill' && mid > 1185) { s += 6; continue; }
      if (z === 'marginal' || z === 'costa') { // gaps, so the coast feels open
        if (r() < 0.4) { const b = flat(mid, -22); for (let i = 0; i < 3; i++) palm(flat(s + 3 + i * 6, -16 - r() * 9), 0, 0, 0, 0.9 + r() * 0.4, r); s += w; continue; } }
      const set = z === 'baixa' ? 15.2 : z === 'polana' ? 14.6 : z === 'hill' ? 15 : 19, b = face(mid, k * set); let q;
      if (z === 'baixa') q = r() < 0.6 ? colonial(b, w - 0.8, r) : flats(b, w - 0.8, r, 4 + (r() * 7 | 0));
      else if (z === 'polana') q = r() < 0.5 ? villa(b, w - 0.8, r) : flats(b, w - 1.5, r, 3 + (r() * 6 | 0));
      else if (z === 'hill') q = villa(b, w - 1, r); else q = r() < 0.42 ? tower(b, w - 3, r, 7 + (r() * 11 | 0)) : r() < 0.5 ? villa(b, w - 1, r) : flats(b, w - 2, r, 2 + (r() * 3 | 0));
      if (q.sign && r() < 0.8) { const [bg, fg] = SIGNCOL[r() * SIGNCOL.length | 0], t = board(SHOPS[shop++ % SHOPS.length], { w: Math.min(w - 2, 9), h: 0.85, bg, fg }); hang(t, mid, k * (set - q.z - 0.06), landAt(mid, k * set) + q.sign, k > 0 ? Math.PI : 0); }
      if ((z === 'baixa' || z === 'polana') && r() < 0.75 && s < 880) { const f = 6 + (r() * 12 | 0), bb = face(mid, k * (set + 24)); flats(bb, w * 0.9, r, f); }
      s += w;
    }
  }
  // Trees along the pavement, lamp posts, beach things.
  for (let s = -40; s < END - 20; s += 13) { const z = zoneAt(s); if (crossing(s)) continue;
    for (const k of [-1, 1]) { const b = flat(s, k * 11.3); if (s > -30 && s < 45 && k < 0) continue;
      if (z === 'baixa') { if ((s / 13 | 0) % 2) flamboyant(b, 0, 0, 0, 0.95 + r() * 0.25, r); else if (r() < 0.4) shade(b, 0, 0, 0, 0.9, r); }
      else if (z === 'polana') (r() < 0.7 ? flamboyant : shade)(b, 0, 0, 0, 1.05 + r() * 0.3, r);
      else if (z === 'hill') { if (k < 0 || s > 1210) (r() < 0.45 ? flamboyant : shade)(b, 0, 0, 0, 1.1 + r() * 0.3, r); }
      else if (k > 0) { palm(b, 0.4, 0, 1.4, 0.95 + r() * 0.35, r); if (r() < 0.45) casuarina(flat(s + 5, 17 + r() * 4), 0, 0, 0, 1 + r() * 0.5, r); } else if (r() < 0.45) palm(b, 0, 0, -1, 0.9 + r() * 0.3, r); } }
  for (let s = 1215; s < 1530; s += 9) for (const [d, m] of [[-20 - r() * 6, shade], [-31 - r() * 8, flamboyant], [19 + r() * 5, shade]]) if (r() < 0.75) m(flat(s + r() * 5, d), 0, -0.2, 0, 0.9 + r() * 0.6, r);
  for (let s = 0; s < END - 20; s += 33) if (!crossing(s)) for (const k of [-1, 1]) { const b = flat(s + (k > 0 ? 16 : 0), k * 8.7); b.bar(0x6f757b, [0, 0, 0], [0, 7.4, 0], 0.09, 0.055, 6).bar(0x6f757b, [0, 7.3, 0], [0, 7.8, -k * 2.1], 0.05, 0.04, 5).box(0xe9e4d4, 0, 7.8, -k * 2.4, 0.26, 0.1, 0.7); }
  for (let s = 1560; s < END - 60; s += 11) { const q = r(); if (q < 0.4) umbrella(flat(s, 19 + r() * 9), 0, 0, 0, [0xe8432e, 0xffd23f, 0x1583c7, 0xf26ca7, 0x3aa655][r() * 5 | 0]); else if (q < 0.55) boat(flat(s, 27 + r() * 5), 0, 0.1, 0, r() * 6, [0x2a7fb0, 0xe8432e, 0x1f8f4e, 0xf5c518][r() * 4 | 0]); }
  for (let s = 1545; s < END - 20; s += 6) flat(s, 12.9).box(0xf1eada, 0, 0.32, 0, 6.05, 0.62, 0.3);
  for (let i = 0; i < 9; i++) { const s = 1000 + i * 165, d = 130 + r() * 260; at(s, d, p); const b = chunk(s).userData.b; b.origin(p.x, -0.35, p.z, r() * 6); boat(b, 0, 0, 0, 0, [0xf5efdf, 0x2a7fb0, 0xe8432e][i % 3]); b.quad(0xf7f0dc, [0.5, 1.2, 0], [3.2, 1.4, 0.2], [0.5, 5.6, 0], [0.5, 5.6, 0]).quad(0xf7f0dc, [3.2, 1.4, 0.2], [0.5, 1.2, 0], [0.5, 5.6, 0], [0.5, 5.6, 0]); }
  // Painted walls and hoardings.
  const ads = [['MANINGUE NICE STUDIOS', '#e8432e', '#ffe9a8', 118, 1], ['LANHO FRESCO!', '#1f8f4e', '#fff3d6', 520, 1], ['EMPURRA QUE HÁ-DE PEGAR', '#f4c21d', '#2a2118', 960, 1], ['COCO GELADO  ·  30 MT', '#1583c7', '#ffffff', 1655, -1], ['MAPUTO, CIDADE DAS ACÁCIAS', '#b3261a', '#ffe9a8', 700, -1], ['ESTAMOS JUNTOS!', '#5b2a86', '#ffe27a', 2060, -1]];
  for (const [t, bg, fg, s, k] of ads) { const b = flat(s, k * 13.6); for (const z of [-3.4, 3.4]) b.bar(0x55585d, [0, 0, z * 0.6], [0, 5.4, z * 0.6], 0.1); b.box(0x3b3b3f, 0.1, 6.4, 0, 0.15, 2.7, 7.6); hang(board(t, { w: 7.4, h: 2.5, bg, fg, edge: fg }), s - 0.02, k * 13.6, landAt(s, k * 13.6) + 6.4, -Math.PI / 2); }

  // Traffic lights, whose lamps change with the race.
  const lamps = LIGHTS.map(s => { const set = []; for (const e of [-1, 1]) { const b = flat(s + e * 9.4, e * 8.6); b.bar(0x3d4247, [0, 0, 0], [0, 5.7, 0], 0.09).bar(0x3d4247, [0, 5.6, 0], [0, 5.9, -e * 4.6], 0.06).box(0x1c1e20, 0, 5.6, -e * 4.6, 0.3, 1.25, 0.46).box(0x1c1e20, 0, 3.1, 0, 0.3, 1.15, 0.42);
    for (const [y, z, q] of [[5.6, -e * 4.6, 1], [3.1, 0, 0.9]]) for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.CircleGeometry(0.15 * q, 14), new THREE.MeshBasicMaterial({ color: 0x222222 })); at(s + e * 9.4, e * 8.6, p); const g = new THREE.Group(); g.position.set(p.x, p.y + landAt(s, 8.6), p.z); g.rotation.y = -p.h; m.position.set(e * 0.17, y + (1 - i) * 0.37 * q, z); m.rotation.y = e * Math.PI / 2; g.add(m); chunk(s).add(g); set.push([m.material, i]); } } return set; });
  const ON = [new THREE.Color(0xff3a2a), new THREE.Color(0xffb52e), new THREE.Color(0x39e06f)], OFF = [new THREE.Color(0x3a1512), new THREE.Color(0x3a2a10), new THREE.Color(0x10321c)];

  for (const g of chunks) { const { b, m } = g.userData; if (b.p.length) g.add(b.mesh()); if (m.p.length) { const q = m.mesh(MARK, false); g.add(q); } g.userData.b = g.userData.m = null; }
  // Foam where the bay meets the sand.
  const foamMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: water.material.uniforms.t }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec2 u; uniform float t; void main(){ float w=sin(u.y*.11)*1.6+sin(u.y*.37+1.)*.6, k=0.; for(int i=0;i<2;i++){ float c=fract(t*.07+float(i)*.5), x=u.x-(46.-c*11.5)-w; k+=smoothstep(1.5,0.,abs(x))*sin(c*3.14)*.85; } gl_FragColor=vec4(1.,.98,.93,k*.8); }' });
  { const P = [], U = [], I = []; let n = 0; for (let s = 1560; s < END - 2; s += 5, n++) for (const d of [26, 52]) { at(s, d, p); P.push(p.x, 0.12, p.z); U.push(d, s); } for (let i = 0; i < n - 1; i++) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); foamMat.side = THREE.DoubleSide; const m = new THREE.Mesh(g, foamMat); m.renderOrder = 1; scene.add(m); }

  let potholes;
  return {
    update(t, camera, s, lights) {
      water.material.uniforms.t.value = t; dome.position.copy(camera.position);
      for (const g of chunks) g.visible = g.userData.s > s - 170 && g.userData.s < s + 760;
      if (lights) lights.forEach((l, i) => { const on = { red: 0, amber: 1, green: 2 }[l.state]; for (const [m, k] of lamps[i]) m.color.copy(k === on ? ON[k] : OFF[k]); });
    },
    // Potholes belong to a race, so they are laid when it starts.
    holes(list) {
      if (potholes) { scene.remove(potholes); potholes.geometry.dispose(); }
      const b = new Batch(), r2 = rng(list.length * 7 + 1);
      for (const h of list) { at(h.s, h.d, p); b.origin(p.x, p.y + 0.012, p.z, -p.h); const ring = []; for (let i = 0; i < 12; i++) ring.push(0.8 + r2() * 0.35); const pt = (i, k, y) => [Math.cos(i / 12 * 6.283) * h.r * ring[i % 12] * k, y, Math.sin(i / 12 * 6.283) * h.r * ring[i % 12] * k]; for (let i = 0; i < 12; i++) b.quad(0x9b7a55, [0, 0, 0], pt(i + 1, 1.28, 0), pt(i, 1.28, 0), pt(i, 1.28, 0)).quad(0x33261b, [0, 0.006, 0], pt(i + 1, 1, 0.006), pt(i, 1, 0.006), pt(i, 1, 0.006)); }
      potholes = b.mesh(MARK, false); potholes.frustumCulled = false; scene.add(potholes);
    },
    at, landAt, heightAt, headingAt, HALF,
  };
}

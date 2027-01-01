// Puts the race on the screen: menu, controls, camera, and the picture of whatever the simulation says is happening.
import { THREE, PAINT, canvasTexture } from './kit.js';
import { RULES, SELLERS } from './rules.js';
import { createRace, STEP } from './sim.js';
import { at, landAt, slopeAt, zoneAt, FINISH } from './course.js';
import { buildWorld, SUN } from './world.js';
import { makeCart, makeCar, pushPose, randomPerson, coconut } from './models.js';
import { TEXT, TEAM } from './text.js';
import { wake, fx, sound, setLevels, rolling, hush, tempo } from './audio.js';
import { rng } from './sim.js';

const $ = id => document.getElementById(id), store = { get(k, d) { try { return JSON.parse(localStorage.getItem('tchova.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('tchova.' + k, JSON.stringify(v)); } catch {} } };
let lang = store.get('lang', (navigator.language || 'pt').startsWith('en') ? 'en' : 'pt'), T = TEXT[lang];
const pickd = { seller: store.get('seller', 'zito'), winBy: store.get('winBy', RULES.winBy), level: store.get('level', 'normal') };
if (!SELLERS.some(q => q.id === pickd.seller)) pickd.seller = 'zito';
sound.on = store.get('sound', true); sound.music = store.get('music', true);
$('load').lastElementChild.textContent = T.loading;

let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' }); } catch { $('load').lastElementChild.textContent = T.noGL; throw new Error('no WebGL'); }
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.NoToneMapping;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(58, 1, 0.3, 1600);
scene.add(new THREE.HemisphereLight(0xcfe2f5, 0xb98f66, 1.75));
const sun = new THREE.DirectionalLight(0xffdca8, 3.1); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04; Object.assign(sun.shadow.camera, { left: -42, right: 42, top: 42, bottom: -42, near: 10, far: 260 }); scene.add(sun, sun.target);
let ratio = Math.min(devicePixelRatio || 1, 2);
function size() { renderer.setPixelRatio(ratio); renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener('resize', size); size();
await Promise.race([Promise.all([document.fonts.load('40px "Lilita One"'), document.fonts.load('16px "Instrument Sans"')]), new Promise(r => setTimeout(r, 2500))]);
const world = buildWorld(scene);

// ---- things that move ----
const p = {}, V = new THREE.Vector3(), carts = {}, carMesh = new Map(), folk = [], loose = [];
for (const w of SELLERS) { const c = carts[w.id] = makeCart(w); c.who = w; c.group.rotation.order = 'YZX'; scene.add(c.group); }
const bubbleTex = n => canvasTexture(128, 152, g => { g.fillStyle = '#fff6df'; g.strokeStyle = '#2a1712'; g.lineWidth = 6; g.beginPath(); g.arc(64, 62, 54, 0.62, Math.PI - 0.62 + Math.PI * 2 * 0, true); g.lineTo(64, 146); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#6f9e36'; g.beginPath(); g.ellipse(n > 1 ? 46 : 64, 62, 27, 25, 0, 0, 7); g.fill(); g.fillStyle = '#9cc657'; g.beginPath(); g.ellipse((n > 1 ? 46 : 64) - 8, 53, 9, 7, -0.5, 0, 7); g.fill(); if (n > 1) { g.fillStyle = '#c8281e'; g.font = '52px "Lilita One"'; g.textAlign = 'center'; g.fillText(n, 91, 80); } });
const bubbles = [null, 1, 2, 3].map(n => n && new THREE.SpriteMaterial({ map: bubbleTex(n), fog: false }));
const ring = new THREE.RingGeometry(0.72, 1, 28).rotateX(-Math.PI / 2), RING = [0xffd23f, 0x4be07e].map(c => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -10 }));
{ const r = rng(12); for (let i = 0; i < 26; i++) { const q = randomPerson(r); q.group.visible = false; const b = new THREE.Sprite(bubbles[1]); b.position.y = 2.5; b.scale.set(1.0, 1.19, 1); q.group.add(b); q.bubble = b; q.ring = new THREE.Mesh(ring, RING[0]); q.ring.scale.set(3.4, 1, 1.5); q.ring.visible = false; scene.add(q.group, q.ring); folk.push(q); } }
const crowd = []; { const r = rng(40); for (let i = 0; i < 22; i++) { const q = randomPerson(r), s = i < 7 ? 6 + i * 2.6 : FINISH - 16 + (i - 7) * 2.6, d = (i % 2 ? 1 : -1) * (9.6 + r() * 1.6); at(s, d, p); q.group.position.set(p.x, p.y + landAt(s, d), p.z); q.group.rotation.y = -p.h + (d < 0 ? -Math.PI / 2 : Math.PI / 2); q.s = s; scene.add(q.group); crowd.push(q); } }
const carBubbles = [...Array(10)].map(() => { const b = new THREE.Sprite(bubbles[1]); b.scale.set(1.1, 1.3, 1); b.visible = false; scene.add(b); return b; });
for (let i = 0; i < 36; i++) { const m = new THREE.Mesh(coconut(), new THREE.MeshLambertMaterial({ vertexColors: true, color: 0x7fae3e })); m.castShadow = true; m.visible = false; m.v = new THREE.Vector3(); m.life = 0; scene.add(m); loose.push(m); }
const dustGeo = new THREE.BufferGeometry(), DN = 90, dustP = new Float32Array(DN * 3), dust = [...Array(DN)].map(() => ({ life: 0, v: new THREE.Vector3(), x: 0, y: -50, z: 0 })); dustGeo.setAttribute('position', new THREE.BufferAttribute(dustP, 3));
const dustPts = new THREE.Points(dustGeo, new THREE.PointsMaterial({ size: 0.55, map: canvasTexture(64, 64, g => { const k = g.createRadialGradient(32, 32, 0, 32, 32, 32); k.addColorStop(0, 'rgba(235,205,160,.75)'); k.addColorStop(1, 'rgba(235,205,160,0)'); g.fillStyle = k; g.fillRect(0, 0, 64, 64); }), transparent: true, depthWrite: false })); dustPts.frustumCulled = false; scene.add(dustPts);
let dustI = 0; const puff = (s, d, n = 1, k = 1) => { for (let i = 0; i < n; i++) { const q = dust[dustI = (dustI + 1) % DN]; at(s, d, p); q.x = p.x + (Math.random() - 0.5) * 0.5; q.y = p.y + 0.15; q.z = p.z + (Math.random() - 0.5) * 0.5; q.v.set((Math.random() - 0.5) * k, 0.5 + Math.random() * k, (Math.random() - 0.5) * k); q.life = 0.7; } };

// ---- state ----
let race, mode = 'menu', t = 0, acc = 0, shake = 0, endAt = 0, fast = 1, sayUntil = 0, zone = '', told = 0, soldOut = false, lastHorn = 0;
const cam = { s: 0, d: 0, y: 0, fov: 58, init: false };
function newRace(seed) {
  race = createRace({ seed: seed ?? (Math.random() * 1e9 | 0), ...pickd }); world.holes(race.holes); for (const m of carMesh.values()) scene.remove(m); carMesh.clear(); for (const q of folk) { q.who = null; q.group.visible = q.ring.visible = false; } for (const m of loose) { m.visible = false; m.life = 0; }
  acc = 0; endAt = 0; fast = 1; zone = ''; told = 0; soldOut = false; cam.init = false; $('skip').hidden = $('closing').hidden = true; $('hud').classList.remove('home'); for (const k of race.carts) { k.ps = k.s; k.pd = k.d; k.pose = k.id; }
  $('dots').innerHTML = race.carts.map(k => `<b class="${k.me ? 'me' : ''}" style="background:#${k.who.paint.toString(16).padStart(6, '0')}"></b>`).join('');
}

// ---- controls ----
const keys = {}, pads = { sprint: false, brake: false, drink: false, steer: 0 }; let pressed = false;
const input = () => { const left = keys.ArrowLeft || keys.KeyA, right = keys.ArrowRight || keys.KeyD, i = { steer: (right ? 1 : 0) - (left ? 1 : 0) || pads.steer, sprint: !!(keys.ArrowUp || keys.KeyW || keys.Space || pads.sprint), brake: !!(keys.ArrowDown || keys.KeyS || pads.brake), drink: !!(keys.KeyE || pads.drink), sprintPressed: pressed }; pressed = false; return i; };
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return; if (e.code === 'KeyM') { flip('sound'); return; }
  if (mode !== 'race') { if (e.code === 'Escape' && !$('sheet').hidden) mode === 'pause' ? resume() : closeSheet(); return; }
  if (/^(Arrow|Space)/.test(e.code)) e.preventDefault(); if (e.code === 'Escape' || e.code === 'KeyP') return pause();
  document.documentElement.classList.remove('touch'); if (!e.repeat && /^(ArrowUp|KeyW|Space)$/.test(e.code)) pressed = true; keys[e.code] = true;
});
addEventListener('keyup', e => { keys[e.code] = false; }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; if (mode === 'race') pause(); }); document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'race') pause(); });
if (matchMedia('(pointer: coarse)').matches) document.documentElement.classList.add('touch');
let finger = null; const knob = $('stick').firstElementChild;
addEventListener('pointerdown', e => { wake(); if (e.pointerType === 'touch') document.documentElement.classList.add('touch'); if (mode !== 'race' || e.pointerType !== 'touch' || finger !== null || e.target.closest('button') || e.clientX > innerWidth * 0.62) return; finger = e.pointerId; finger0 = e.clientX; });
let finger0 = 0; addEventListener('pointermove', e => { if (e.pointerId !== finger) return; const x = Math.max(-1, Math.min(1, (e.clientX - finger0) / 46)); pads.steer = Math.abs(x) < 0.12 ? 0 : x; if (Math.abs(e.clientX - finger0) > 60) finger0 = e.clientX - Math.sign(x) * 60; knob.style.transform = `translateX(${x * 56}px)`; });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (e.pointerId === finger) { finger = null; pads.steer = 0; knob.style.transform = ''; } });
for (const [id, k] of [['pushBtn', 'sprint'], ['brakeBtn', 'brake'], ['drinkBtn', 'drink']]) { const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); pads[k] = true; if (k === 'sprint') pressed = true; b.classList.add('down'); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, () => { pads[k] = false; b.classList.remove('down'); }); }
addEventListener('contextmenu', e => { if (mode === 'race') e.preventDefault(); });

// Counted by /visits.js on the studio's page, when it is there.
const tellVisits = what => { (window.VISITS = window.VISITS || []).push(what); };

// ---- menu and sheets ----
const face = w => { const c = n => '#' + n.toString(16).padStart(6, '0'); const hat = { cap: `<path d="M10 20a14 13 0 0 1 28 0h8v4H10z" fill="${c(w.hatCol)}"/>`, scarf: `<path d="M9 22a15 15 0 0 1 30 0q-15-7-30 0z" fill="${c(w.hatCol)}"/><circle cx="33" cy="8" r="6" fill="${c(w.hatCol)}"/>`, straw: `<ellipse cx="24" cy="18" rx="22" ry="5" fill="${c(w.hatCol)}"/><path d="M13 17q0-12 11-12t11 12z" fill="${c(w.hatCol)}"/><path d="M13 17q11 4 22 0v-3q-11 4-22 0z" fill="#7a3b22"/>`, none: `<path d="M11 22a13 14 0 0 1 26 0q-13-8-26 0z" fill="#17110e"/>` }[w.hat]; return `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M6 48q2-13 18-13t18 13z" fill="${c(w.shirt)}"/><path d="M20 30h8v8q-4 3-8 0z" fill="${c(w.skin)}"/><ellipse cx="24" cy="23" rx="12" ry="13.5" fill="${c(w.skin)}"/><circle cx="19.5" cy="23" r="1.7" fill="#120b08"/><circle cx="28.5" cy="23" r="1.7" fill="#120b08"/><path d="M19 29q5 4.5 10 0" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/>${hat}</svg>`; };
const clock = s => `${s / 60 | 0}:${(s % 60).toFixed(1).padStart(4, '0')}`;
const num = v => lang === 'pt' ? v.replace('.', ',') : v;
function drawMenu() {
  T = TEXT[lang]; document.documentElement.lang = lang === 'pt' ? 'pt-MZ' : 'en';
  const seg = (k, list) => `<div class="seg">${list.map(v => `<button type="button" data-set="${k}" data-v="${v}" aria-pressed="${pickd[k] === v}">${T[v]}</button>`).join('')}</div>`;
  const best = store.get(`best.${pickd.winBy}.${pickd.level}`, null), top = $('menu').scrollTop;
  $('menu').innerHTML = `<header><div><h1>Tchova Xita Duma Race!!</h1><p class="tag">${T.tagline}</p></div><div class="langs">${['pt', 'en'].map(l => `<button type="button" data-lang="${l}" aria-label="${TEXT[l].lang}" aria-pressed="${l === lang}">${l.toUpperCase()}</button>`).join('')}</div></header>
    <p class="lead">${T.lead}</p><button type="button" class="go" data-do="start">${T.start}</button><div class="links"><button type="button" data-do="how">${T.how}</button><button type="button" data-do="credits">${T.credits}</button>${toggles()}</div>
    <section><h2>${T.who}</h2><div class="pick">${SELLERS.map(w => `<button type="button" data-set="seller" data-v="${w.id}" aria-pressed="${w.id === pickd.seller}">${face(w)}${w.name}</button>`).join('')}</div><p class="trait">${T.traits[pickd.seller]}</p></section>
    <section><h2>${T.win}</h2>${seg('winBy', ['first', 'sales'])}<p class="note">${pickd.winBy === 'first' ? T.firstNote : T.salesNote}</p></section><section><h2>${T.level}</h2>${seg('level', ['easy', 'normal', 'hard'])}</section>
    <div class="foot">${best ? `<p>${pickd.winBy === 'first' ? `${T.best}: <b>${num(clock(best))}</b>` : `${T.bestSales}: <b>${best} MT</b>`}</p>` : ''}</div>`;
  $('menu').scrollTop = top;
  $('nutsWord').textContent = T.nuts; $('breath').firstElementChild.textContent = T.breath; $('pushBtn').textContent = T.push; $('brakeBtn').textContent = T.brake; $('drinkBtn').textContent = T.drink; $('skip').textContent = T.skip; $('pauseBtn').setAttribute('aria-label', T.pause);
}
const toggles = () => `<button type="button" data-do="sound">${T.sound}: ${sound.on ? T.on : T.off}</button><button type="button" data-do="music">${T.music}: ${sound.music ? T.onF : T.offF}</button>`;
function flip(k) { if (k === 'sound') sound.on = !sound.on; else sound.music = !sound.music; store.set('sound', sound.on); store.set('music', sound.music); setLevels(); if (mode === 'menu') drawMenu(); if (mode === 'pause') pauseSheet(); }
const sheet = html => { $('sheet').innerHTML = `<section role="dialog" aria-modal="true">${html}</section>`; $('sheet').hidden = false; $('sheet').querySelector('.main')?.focus({ preventScroll: true }); };
const closeSheet = () => { $('sheet').hidden = true; };
const how = () => sheet(`<h2>${T.how}</h2><dl>${T.keys.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl><p>${T.touch}</p><ul>${T.tips.map(q => `<li>${q}</li>`).join('')}</ul><div class="row"><button type="button" class="main" data-do="close">${T.close}</button></div>`);
const credits = () => sheet(`<h2>${T.credits}</h2><p>${T.creditText[0]}</p><dl>${TEAM.map((n, i) => `<dt>${n}</dt><dd>${T.roles[i]}</dd>`).join('')}</dl>${T.creditText.slice(1).map(q => `<p>${q}</p>`).join('')}<div class="row"><button type="button" class="main" data-do="close">${T.close}</button></div>`);
const pauseSheet = () => sheet(`<h2>${T.pause}</h2><div class="row"><button type="button" class="main" data-do="resume">${T.resume}</button><button type="button" data-do="again">${T.restart}</button><button type="button" data-do="menu">${T.menu}</button></div><div class="links">${toggles()}</div>`);
function pause() { if (mode !== 'race') return; mode = 'pause'; hush(true); pauseSheet(); }
function resume() { mode = 'race'; closeSheet(); hush(false); }
function start() { tellVisits('play'); wake(); hush(false); closeSheet(); $('menu').hidden = true; $('hud').hidden = false; newRace(); mode = 'race'; for (const k in keys) keys[k] = false; document.activeElement?.blur?.(); }
function toMenu() { hush(false); mode = 'menu'; closeSheet(); $('hud').hidden = true; $('menu').hidden = false; tempo(1); drawMenu(); newRace(7); }
function showResults() {
  tellVisits('finish'); mode = 'done'; const rows = race.results(), mine = rows.find(q => q.cart.me), key = `best.${race.winBy}.${race.level}`, old = store.get(key, null), val = race.winBy === 'first' ? mine.time : mine.money, better = !mine.late && val && (old === null || (race.winBy === 'first' ? val < old : val > old)); if (better) store.set(key, val);
  $('hud').hidden = true; sheet(`<h2>${mine.place === 1 ? T.won : mine.place < 4 && !mine.late ? T.podium : T.lost}</h2>${better && old !== null ? `<h3>${T.newBest}</h3>` : ''}<table><thead><tr>${T.table.map(q => `<th>${q}</th>`).join('')}</tr></thead><tbody>${rows.map(q => `<tr class="${q.cart.me ? 'me' : ''}"><td>${T.pos[q.place - 1]}</td><td>${q.cart.who.name}${q.cart.me ? ` (${T.you})` : ''}</td><td>${q.late || !q.time ? T.late : num(clock(q.time))}</td><td>${q.sold}</td><td>${q.money} MT</td></tr>`).join('')}</tbody></table><div class="row"><button type="button" class="main" data-do="again">${T.again}</button><button type="button" data-do="menu">${T.menu}</button></div>`);
}
addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (d.lang) { lang = d.lang; store.set('lang', lang); drawMenu(); } else if (d.set) { pickd[d.set] = d.v; store.set(d.set, d.v); drawMenu(); if (d.set === 'seller') newRace(7); $('menu').querySelector(`[data-set="${d.set}"][data-v="${d.v}"]`)?.focus({ preventScroll: true }); } else ({ start, again: start, menu: toMenu, resume, close: closeSheet, how, credits, sound: () => flip('sound'), music: () => flip('music') })[d.do]?.(); });
$('pauseBtn').addEventListener('click', pause); $('skip').addEventListener('click', () => { fast = 40; });

// ---- words over the race ----
const say = (text, secs = 1.1, big = false) => { const q = $('say'); q.textContent = text; q.className = 'show' + (big ? ' big' : ''); sayUntil = t + secs; };
const pops = []; function pop(text, s, d, y, bad) { const e = document.createElement('div'); e.className = 'pop' + (bad ? ' bad' : ''); e.textContent = text; $('pops').append(e); at(s, d, p); pops.push({ e, x: p.x, y: p.y + y, z: p.z, life: 1.1 }); }
function spill(k, n) { for (let i = 0; i < n; i++) { const m = loose.find(q => q.life <= 0); if (!m) return; at(k.s + 0.4, k.d, p); m.position.set(p.x, p.y + 1.3, p.z); m.floor = p.y; m.v.set(Math.cos(p.h) * (k.v * 0.5 + 3) + (Math.random() - 0.5) * 6, 3 + Math.random() * 3, Math.sin(p.h) * (k.v * 0.5 + 3) + (Math.random() - 0.5) * 6); m.life = 4; m.visible = true; m.sAt = k.s; } }
function hear(e) {
  const k = e.cart, mine = k && k.me, near = k && Math.abs(k.s - race.me.s) < 45;
  switch (e.type) {
    case 'count': say(String(e.n), 0.8, true); fx.count(); break;
    case 'go': say(T.go, 0.9, true); fx.go(); if (race.me.early) say(T.early, 1); break;
    case 'launch': say(T.launch, 1); puff(k.s - 1.5, k.d, 10, 2); break;
    case 'spill': spill(k, e.n); if (mine) pop('−' + e.n, k.s + 1, k.d, 1.9, true); break;
    case 'crash': puff(k.s + 1, k.d, 8, 2.5); if (mine) { shake = 1; fx.crash(); say(T.crash[k.crashes % 3]); setTimeout(() => fx.horn(), 350); } break;
    case 'scrape': if (mine) { shake = 0.35; fx.scrape(); } break;
    case 'bump': if (near && (mine || e.other.me)) { shake = 0.25; fx.bump(); } break;
    case 'hole': if (near) puff(k.s, k.d, 4, 1); if (mine) { shake = 0.5; fx.hole(); say(T.hole, 0.8); } break;
    case 'sale': if (mine) { pop(`+${e.price} MT`, k.s + 0.6, k.d, 2.2); fx.sale(); if (!k.nuts && !soldOut) { soldOut = true; say(T.noNuts, 1.4); } } break;
    case 'drink': if (mine) { fx.drink(); say(T.drinkSay, 0.9); } break;
    case 'tired': if (mine) { fx.tired(); say(T.tired, 0.9); } break;
    case 'toofast': if (mine && told < 3) { told++; say(T.fast, 1); } break;
    case 'place': fx.place(e.to < e.from); if (e.to < e.from) say(`${T.overtook} ${T.pos[e.to - 1]}!`, 0.9); break;
    case 'finish': if (mine) { say(T.finish, 1.8, false); fx.finish(e.place === 1); endAt = t; $('skip').hidden = false; $('hud').classList.add('home'); } break;
  }
}

// ---- drawing one frame ----
function placeCart(k, a, dt) {
  const c = carts[k.who.id], s = k.ps + (k.s - k.ps) * a, d = k.pd + (k.d - k.pd) * a; k.rs = s; k.rd = d; at(s, d, p); const ride = slopeAt(s) < -0.045 && k.v > 11 && k.stun <= 0;
  c.group.position.set(p.x, p.y, p.z); const yaw = Math.atan2(k.vd, Math.max(5, k.v)); c.group.rotation.set(0, -p.h - yaw * 0.9 + (k.stun > 0 ? Math.sin(k.stun * 16) * 0.22 : 0), Math.atan(p.g));
  const j = k.jolt; c.body.position.y = j * 0.16 * Math.abs(Math.sin(t * 30)) + Math.sin(k.run * 3.1) * 0.012 * Math.min(1, k.v / 6); c.body.rotation.x = -k.vd * 0.018 + j * 0.1 * Math.sin(t * 37); c.body.rotation.z = j * 0.07 * Math.sin(t * 29) - (k.stun > 0 ? 0.05 : 0);
  c.nuts.count = Math.min(k.nuts, c.capacity); for (const w of c.wheels) w.rotation.z = -k.run / 0.38;
  const before = Math.sin(k.pose); k.pose += dt * (k.v * 0.82 + (k.v > 0.3 ? 2.4 : 0)); const cheer = k.done && t % 100 && k.v < 2.4; pushPose(c.man, k.pose, k.v < 0.3 ? 0 : 0.35 + k.v / 14, ride, cheer); c.man.group.position.x = -2.02; c.man.group.position.y = 0;
  if (k.stun > 0) c.man.hips.rotation.x = Math.sin(k.stun * 20) * 0.12; else c.man.hips.rotation.x = 0;
  if (before * Math.sin(k.pose) < 0 && k.me && k.v > 2 && !ride) fx.step(k.v / 11); if (k.sprinting && Math.random() < dt * 14) puff(s - 2, d, 1, 0.7);
  c.group.visible = mode === 'menu' ? k.me : Math.abs(s - cam.s) < 420 && !(!k.me && s < cam.s - 2.4 && Math.abs(d - cam.d) < 1.5);
}
function frame(dt) {
  t += dt; let live = mode === 'race';
  if (live) {
    acc += Math.min(dt, 0.1) * (race.me.done ? fast : 1); let n = 0;
    while (acc >= STEP && n++ < 400) { for (const k of race.carts) { k.ps = k.s; k.pd = k.d; } race.step(input()); acc -= STEP; for (const e of race.events) if (fast === 1 || e.type === 'finish') hear(e); race.events.length = 0; if (race.over) break; }
    if (endAt && t - endAt > 4 && fast < 6) fast = 6; if (race.over && (!endAt || t - endAt > 2.2)) return showResults(), draw(1, dt);
  }
  draw(Math.min(1, acc / STEP), dt);
}
function draw(a, dt) {
  const me = race.me; for (const k of race.carts) placeCart(k, a, mode === 'pause' ? 0 : dt);
  // camera
  if (mode === 'menu') { const w = innerWidth, wide = w > 760 || innerWidth > innerHeight, an = 0.5 + Math.sin(t * 0.16) * 0.55; at(me.s, me.d, p); const h = p.h + an, D = wide ? 6.6 : 7.6; camera.position.set(p.x + Math.cos(h) * D, p.y + 2.1, p.z + Math.sin(h) * D); camera.fov = wide ? 44 : 46; V.set(p.x - Math.cos(p.h) * 0.7, p.y + (wide ? 1.15 : 0.9), p.z - Math.sin(p.h) * 0.7); camera.lookAt(V); if (wide) camera.setViewOffset(w, innerHeight, -Math.min(470, w) * 0.5, 0, w, innerHeight); else camera.setViewOffset(w, innerHeight, 0, innerHeight * 0.3, w, innerHeight); cam.s = me.s; cam.d = me.d; }
  else {
    if (camera.view?.enabled) camera.clearViewOffset(); const k = cam.init ? 1 - Math.exp(-dt * 6) : 1; cam.init = true; const back = innerWidth < innerHeight ? 8.8 : 7.4;
    let ts = me.rs; if (me.done) ts = Math.min(ts, FINISH + 13); cam.s = ts; cam.d += (me.rd * 0.86 - cam.d) * k; at(cam.s - back, cam.d, p); const grade = slopeAt(cam.s); let x = p.x, z = p.z, y = p.y + 3.5 - Math.min(0, grade) * 9; cam.y = cam.y && k < 1 ? cam.y + (y - cam.y) * (1 - Math.exp(-dt * 9)) : y;
    shake *= Math.exp(-dt * 5); const q = shake * 0.28; camera.position.set(x + Math.sin(t * 53) * q, cam.y + Math.sin(t * 61) * q, z + Math.sin(t * 47) * q);
    at(cam.s + 9, cam.d * 0.8 + me.rd * 0.2, p); camera.lookAt(p.x, p.y + 0.9, p.z); const want = (innerWidth < innerHeight ? 70 : 58) + Math.max(0, me.v - 9) * 1.5; cam.fov += (want - cam.fov) * (1 - Math.exp(-dt * 3)); camera.fov = cam.fov; camera.rotateZ(-me.vd * 0.004);
  }
  camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  at(cam.s + 14, 0, p); sun.target.position.set(Math.round(p.x), p.y, Math.round(p.z)); sun.position.copy(sun.target.position).addScaledVector(SUN, 120);
  world.update(t, camera, cam.s, race.lights);
  // cars
  let nb = 0; const seen = new Set();
  for (const list of [race.cars, race.cross]) for (const c of list) {
    if (c.s < cam.s - 40 || c.s > cam.s + 330) { const m = carMesh.get(c); if (m) m.visible = false; if (list === race.cross) seen.add(c); continue; }
    let m = carMesh.get(c); if (!m) { m = makeCar(c.kind, c.look); m.rotation.order = 'YZX'; scene.add(m); carMesh.set(c, m); }
    seen.add(c); at(c.s, c.d, p); const side = list === race.cross; m.position.set(p.x, p.y + (side && Math.abs(c.d) > 8 ? landAt(c.s, c.d) + 0.05 : 0), p.z); m.rotation.set(0, side ? -p.h - c.dir * Math.PI / 2 : -p.h + (c.dir < 0 ? Math.PI : 0), side ? 0 : Math.atan(p.g) * c.dir);
    m.position.y += Math.sin(t * 9 + c.look * 9) * 0.008; m.visible = mode === 'menu' || !(c.s < cam.s - 3 && Math.abs(c.d - cam.d) < 2.6);
    if (c.buys && nb < carBubbles.length && c.s > cam.s - 3 && c.s < cam.s + 110) { const b = carBubbles[nb++]; b.visible = true; b.material = bubbles[Math.min(3, c.buys)]; b.position.set(p.x, p.y + 2.6 + Math.sin(t * 4 + c.look * 6) * 0.1, p.z); }
    if (live() && !side && c.dir < 0 && Math.abs(c.d - me.d) < 1.8 && c.s > me.s && c.s - me.s < 34 && t - lastHorn > 1.6) { lastHorn = t; fx.horn(0, c.kind === 'lorry' ? 0.6 : 1); }
  }
  for (; nb < carBubbles.length; nb++) carBubbles[nb].visible = false; for (const [c, m] of carMesh) if (!seen.has(c) && c.id >= 1e4) { scene.remove(m); carMesh.delete(c); }
  // customers: a small troupe that plays whoever is nearest
  for (const q of folk) if (q.who && (q.who.s < cam.s - 14 || q.who.s > cam.s + 260)) { q.who.actor = null; q.who = null; q.group.visible = q.ring.visible = false; }
  for (const w of race.customers) { if (w.s < cam.s - 12 || w.s > cam.s + 230) continue; if (!w.actor) { const q = folk.find(z => !z.who); if (!q) break; q.who = w; w.actor = q; at(w.s, w.d, p); q.group.position.set(p.x, p.y + 0.16, p.z); q.group.rotation.y = -p.h + (w.d < 0 ? -Math.PI / 2 : Math.PI / 2) + (w.d < 0 ? -0.5 : 0.5); at(w.s, Math.sign(w.d) * 6.9, p); q.ring.position.set(p.x, p.y + 0.03, p.z); q.ring.rotation.set(0, -p.h, Math.atan(p.g)); q.group.visible = true; }
    const q = w.actor, on = w.wants > 0; q.ring.visible = on; q.bubble.visible = on && w.s > cam.s - 2.5; if (on) { q.bubble.material = bubbles[w.wants]; q.ring.material = RING[me.v < RULES.sellSpeed && me.nuts ? 1 : 0]; q.armR[0].rotation.set(0, 0, 2.7 + Math.sin(t * 7 + w.id) * 0.35); q.armR[1].rotation.z = 0.3; q.armL[0].rotation.z = 0; q.bubble.position.y = 2.5 + Math.sin(t * 3 + w.id) * 0.06; } else { q.armR[0].rotation.z = 1.25; q.armR[1].rotation.z = 1.35; q.armL[0].rotation.z = 1.15; q.armL[1].rotation.z = 1.3; } }
  crowd.forEach((q, i) => { q.group.visible = Math.abs(q.s - cam.s) < 150; const j = Math.max(0, Math.sin(t * 6 + i * 1.7)); q.hips.position.y = 0.92 + j * 0.12; q.armL[0].rotation.z = 2.5 + j * 0.4; q.armR[0].rotation.z = 2.5 + j * 0.4; });
  // coconuts on the loose, dust, floating words
  for (const m of loose) if (m.life > 0) { m.life -= dt; m.v.y -= 14 * dt; m.position.addScaledVector(m.v, dt); m.rotation.x += m.v.z * dt * 4; m.rotation.z -= m.v.x * dt * 4; if (m.position.y < m.floor + 0.16) { m.position.y = m.floor + 0.16; m.v.y *= -0.45; m.v.x *= 0.86; m.v.z *= 0.86; } if (m.life <= 0) m.visible = false; }
  dust.forEach((q, i) => { if (q.life > 0) { q.life -= dt; q.x += q.v.x * dt; q.y += q.v.y * dt; q.z += q.v.z * dt; } else q.y = -50; dustP[i * 3] = q.x; dustP[i * 3 + 1] = q.y; dustP[i * 3 + 2] = q.z; }); dustGeo.attributes.position.needsUpdate = true;
  for (let i = pops.length; i--;) { const q = pops[i]; q.life -= dt; q.y += dt * 1.3; V.set(q.x, q.y, q.z).project(camera); if (q.life <= 0) { q.e.remove(); pops.splice(i, 1); } else { q.e.style.transform = `translate(${(V.x * 0.5 + 0.5) * innerWidth}px,${(0.5 - V.y * 0.5) * innerHeight}px) translate(-50%,-50%)`; q.e.style.opacity = V.z > 1 ? 0 : Math.min(1, q.life * 3); } }
  if (sayUntil && t > sayUntil) { $('say').className = ''; sayUntil = 0; }
  if (mode === 'race') hud(); rolling(mode === 'race' ? me.v : 0, cam.s > 1450 ? 1 : cam.s > 1000 ? 0.35 : 0);
  renderer.render(scene, camera);
}
const live = () => mode === 'race';
const put = (id, v) => { const e = $(id); if (e.textContent !== v) e.textContent = v; };
function hud() {
  const me = race.me; put('pos', T.pos[me.place - 1]); put('of', '/ 5'); put('money', String(me.money)); put('nuts', String(me.nuts)); put('time', num(clock(me.done || race.time)));
  $('fill').style.width = Math.max(0, Math.min(100, me.s / FINISH * 100)) + '%'; race.carts.forEach((k, i) => { $('dots').children[i].style.left = Math.max(0, Math.min(100, k.s / FINISH * 100)) + '%'; });
  const b = $('breath'); b.lastElementChild.firstElementChild.style.transform = `scaleX(${me.breath.toFixed(3)})`; b.classList.toggle('low', me.tired || me.breath < 0.25); b.hidden = !!me.done; const z = zoneAt(me.s); if (z !== zone) { zone = z; put('zone', T.zone[z]); }
  const closing = race.winBy === 'sales' && race.firstDone && !me.done; $('closing').hidden = !closing; if (closing) put('closing', `${T.closes} ${Math.max(0, Math.ceil(RULES.marketCloses - (race.time - race.firstDone)))} s`); tempo(me.s > FINISH * 0.86 && !me.done ? 1.1 : 1);
}

// Runs at the speed of the screen. If the pictures come too slowly, they get a little coarser instead.
let last = 0, slow = 0, frames = 0, spent = 0, hand = false;
function loop(now) { if (hand) return; requestAnimationFrame(loop); const dt = Math.min(0.1, (now - last) / 1000 || 0.016); last = now; frame(dt); if (mode === 'race') { spent += dt; if (++frames === 60) { const ms = spent / 60 * 1000; frames = spent = 0; slow = ms > 24 ? slow + 1 : 0; if (slow >= 2) { slow = 0; if (ratio > 1) { ratio = Math.max(1, ratio - 0.35); size(); } else if (sun.shadow.mapSize.x > 1024) { sun.shadow.mapSize.set(1024, 1024); sun.shadow.map?.dispose(); sun.shadow.map = null; } else if (ratio > 0.7) { ratio -= 0.15; size(); } else if (sun.castShadow) sun.castShadow = false; } } } }
drawMenu(); newRace(7); draw(1, 0.016); $('load').remove(); $('menu').hidden = false; requestAnimationFrame(loop);
// For tests: take over the clock and step it by hand.
window.tchova = { get race() { return race; }, get mode() { return mode; }, renderer, camera, cam, start, toMenu, pickd, newRace, showResults, take() { hand = true; }, step(n = 1, look = true) { for (let i = 0; i < n; i++) { if (i < n - 1 || !look) { for (const k of race.carts) { k.ps = k.s; k.pd = k.d; } race.step(input()); race.events.forEach(hear); race.events.length = 0; t += STEP; } else frame(STEP); } }, draw: () => draw(1, 0.016), keys, pads };

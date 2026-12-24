// The race itself, with no pictures and no sound, stepped 60 times a second.
// It takes one input per cart and nothing from the clock or the screen, so the same race can later run on several machines.
import { RULES as R, LEVELS, SELLERS } from './rules.js';
import { FINISH, HALF, LIGHTS, slopeAt, bendAt, zoneAt } from './course.js';
export const STEP = 1 / 60;
export const CARS = { // half length, half width
  sedan: [2.15, 0.88], hatch: [1.85, 0.84], chapa: [2.45, 0.95], pickup: [2.6, 0.95], txopela: [1.35, 0.68], lorry: [3.7, 1.15],
};
const KINDS = ['sedan', 'hatch', 'chapa', 'chapa', 'pickup', 'txopela', 'sedan', 'hatch', 'chapa', 'lorry'];
const LANES = [-6, -2, 2, 6], FROM = -90, TO = FINISH + 250;
const CART = [1.75, 0.68]; // half length and width, runner included
export const GREEN = 12, AMBER = 2.2, RED = 7.5, CYCLE = GREEN + AMBER + RED;
export function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const idle = () => ({ steer: 0, sprint: false, brake: false, drink: false });

export function createRace({ seed = 1, level = 'normal', winBy = R.winBy, seller = 'zito', demo = false, auto = false } = {}) {
  const rand = rng(seed), L = LEVELS[level], events = [];
  const emit = (type, data) => events.push({ type, ...data });
  const order = [...SELLERS.filter(q => q.id !== seller), SELLERS.find(q => q.id === seller)];
  const SLOT = [[3, -6.6], [3, -2.3], [3, 2.3], [3, 6.6], [-1.5, -0.1]];
  const carts = order.map((who, i) => ({
    id: i, who, me: i === 4 && !demo, s: SLOT[i][0] - 4, d: SLOT[i][1], v: 0, vd: 0, steer: 0, nuts: R.coconuts, sold: 0, money: 0, breath: 1, tired: false, sprinting: false,
    stun: 0, safe: 0, boost: 0, wait: 0, jolt: 0, launch: 0, done: 0, place: i + 1, selling: 0, crashes: 0, drunk: 0, input: idle(), run: 0,
    ai: { line: SLOT[i][1], think: rand() * 0.2, bold: 0.4 + rand() * 0.6, sells: 0.35 + rand() * 0.5, start: 0.08 + rand() * 0.45, goal: null },
  }));
  const me = demo ? null : carts[4];

  // Potholes, never two close together and none at the crossings.
  const holes = [];
  for (let s = 95; s < FINISH - 60; s += 34 + rand() * 46) {
    if (LIGHTS.some(x => Math.abs(x - s) < 22)) continue;
    holes.push({ s, d: -7 + rand() * 14, r: 0.55 + rand() * 0.4 });
  }
  // People who want a coconut. They stand on both pavements, more of them by the sea.
  const customers = [];
  for (let s = 70; s < FINISH - 40;) {
    const z = zoneAt(s), side = z === 'hill' ? 1 : rand() < 0.6 ? -1 : 1;
    if (!LIGHTS.some(x => Math.abs(x - s) < 16)) customers.push({ id: customers.length, s, d: side * 9.3, wants: 1 + (rand() * 3 | 0), had: 0, look: rand() });
    s += z === 'marginal' || z === 'costa' ? 24 + rand() * 30 : z === 'hill' ? 60 + rand() * 40 : 36 + rand() * 38;
  }
  // Cars. Two lanes go our way on the left, two come towards us on the right.
  const cars = [];
  for (let l = 0; l < 4; l++) {
    const ours = l < 2, gap = (ours ? 46 : 62) / L.cars;
    for (let s = FROM + rand() * 30; s < TO - 20; s += gap * (0.6 + rand() * 0.8)) {
      if (s > -26 && s < 48) continue;
      const kind = KINDS[rand() * KINDS.length | 0];
      cars.push({ id: cars.length, kind, lane: l, d: LANES[l], dir: ours ? 1 : -1, s, v: 5, want: (ours ? 5.4 : 7.6) + rand() * 2.2, hl: CARS[kind][0], hw: CARS[kind][1], look: rand(),
        buys: ours && kind !== 'lorry' && rand() < 0.3 ? 1 + (rand() * 2 | 0) : 0, near: 0, stop: 0, next: 5 + rand() * 25, brake: false });
    }
  }
  // Streets that cross ours: each light has its own clock.
  const lights = LIGHTS.map((s, i) => ({ s, t: rand() * GREEN * 0.6 + (i ? 0 : 0), state: 'green', next: 0 }));
  const cross = [];
  const race = { seed, level, winBy, carts, me, holes, customers, cars, lights, cross, events, time: 0, count: demo ? 0 : 3.6, phase: demo ? 'run' : 'count', firstDone: 0, over: false, closed: false, step, results, demo };

  function lights_(dt) {
    for (const l of lights) {
      l.t = (l.t + dt) % CYCLE; l.state = l.t < GREEN ? 'green' : l.t < GREEN + AMBER ? 'amber' : 'red';
      if (l.state === 'red' && l.t > GREEN + AMBER + 0.9 && l.t < CYCLE - 2.6 && (l.next -= dt) <= 0) {
        const kind = KINDS[rand() * KINDS.length | 0], dir = rand() < 0.5 ? 1 : -1; l.next = 0.95 + rand() * 0.9;
        // cars keep left on the side streets as well
        cross.push({ id: 1e4 + (race.time * 60 | 0), kind, s: l.s + (dir > 0 ? 3 : -3), d: -dir * 46, dir, v: 9, hl: CARS[kind][0], hw: CARS[kind][1], look: rand() });
      }
    }
    for (let i = cross.length; i--;) {
      const c = cross[i]; let want = 9;
      for (const k of carts) if (Math.abs(k.s - c.s) < 2.6) { const g = (k.d - c.d) * c.dir; if (g > 0 && g < 9) want = Math.min(want, Math.max(0, (g - 4) * 1.6)); }
      for (const o of cross) if (o !== c && o.s === c.s) { const g = (o.d - c.d) * c.dir; if (g > 0 && g < 9) want = Math.min(want, o.v * 0.8); }
      for (const o of cars) if (Math.abs(o.s - c.s) < o.hl + 1.1) { const g = (o.d - c.d) * c.dir; if (g > 0 && g < 9) want = Math.min(want, Math.max(0, (g - 3.6) * 1.6)); }
      c.held = want < 0.5 ? (c.held || 0) + dt : c.held || 0; if (c.held > 2) want = 6; // nobody waits for ever
      c.v += clamp(want - c.v, -9 * dt, 5 * dt); c.d += c.v * c.dir * dt; if (c.d * c.dir > 50) cross.splice(i, 1);
    }
  }
  function traffic(dt) {
    for (let l = 0; l < 4; l++) {
      const lane = cars.filter(c => c.lane === l).sort((a, b) => (b.s - a.s) * a.dir);
      lane.forEach((c, i) => {
        let want = c.want, room = 1e9;
        const ahead = lane[i - 1]; if (ahead) room = (ahead.s - c.s) * c.dir - ahead.hl - c.hl - 1.6;
        for (const q of lights) { const line = (q.s - 9 * c.dir - c.s) * c.dir - c.hl; if (q.state !== 'green' && line > -0.5 && line < 40 && !(q.state === 'amber' && line < 5)) room = Math.min(room, line); }
        for (const x of cross) { const g = (x.s - c.s) * c.dir; if (g > 0 && g < 12 && Math.abs(x.d - c.d) < 6) room = Math.min(room, g - c.hl - 2); }
        for (const k of carts) if (Math.abs(k.d - c.d) < c.hw + 0.95) {
          const g = (k.s - c.s) * c.dir; if (g > 0 && g < 40) room = Math.min(room, g - c.hl - CART[0] - (c.dir > 0 ? 9 : 2.5));
        }
        if (c.kind === 'chapa' && (l === 0 || l === 3)) { c.next -= dt; if (c.next < 0) { c.stop = 2.6 + rand() * 2; c.next = 18 + rand() * 25; } }
        if (c.stop > 0) { c.stop -= dt; want = 0; }
        want = Math.min(want, Math.max(0, room * 0.9));
        const hard = room < 6 ? 11 : 5; c.brake = want < c.v - 0.3;
        c.v = Math.max(0, c.v + clamp(want - c.v, -hard * dt, 2.4 * dt)); c.s += c.v * c.dir * dt;
        if (c.dir > 0 && c.s > TO) { const last = lane[lane.length - 1]; c.s = Math.min(FROM, last.s - 12); c.buys = c.kind !== 'lorry' && rand() < 0.3 ? 1 : 0; }
        if (c.dir < 0 && c.s < FROM) { const last = lane[lane.length - 1]; c.s = Math.max(TO, last.s + 12); }
      });
    }
  }
  const lose = (k, n, why) => { n = Math.min(n, k.nuts); k.nuts -= n; if (n) emit('spill', { cart: k, n, why }); };
  function crash(k, c, hard) {
    if (k.safe > 0) return;
    if (hard) { k.stun = R.stun; k.safe = R.safeAfterCrash; k.v = 1.2; k.crashes++; k.slide = [-7.95, -4, 0, 4, 7.95].reduce((a, l) => Math.abs(l - k.d) < Math.abs(a - k.d) ? l : a, 99); k.jolt = 1; lose(k, R.crashLoses, 'crash'); emit('crash', { cart: k, car: c }); }
    else { k.safe = 0.5; k.v *= 0.82; k.jolt = 0.5; emit('scrape', { cart: k, car: c }); }
  }
  function sale(k, who, price, car) {
    k.nuts--; k.sold++; k.money += price; k.breath = Math.min(1, k.breath + R.saleBreath); emit('sale', { cart: k, who, price, car });
  }
  function drive(k, dt) {
    const i = k.input, w = k.who, racing = race.phase !== 'count';
    for (const t of ['stun', 'safe', 'boost', 'wait', 'selling']) if (k[t] > 0) k[t] = Math.max(0, k[t] - dt);
    k.jolt *= Math.exp(-6 * dt);
    if (!racing) { k.v = 0; return; }
    if (k.done) { k.v += clamp(3.2 - k.v, -5 * dt, 0); if (race.time - k.done > 5.5 + k.id * 0.2) k.v = Math.max(0, k.v - 3 * dt); k.d += clamp((k.id - 2) * 2.4 - 4 - k.d, -1.6 * dt, 1.6 * dt) * Math.min(1, k.v / 3); k.s += k.v * dt; k.run += k.v * dt; return; }
    if (i.drink && k.wait <= 0 && k.nuts > 0 && k.stun <= 0) { k.nuts--; k.drunk++; k.breath = 1; k.tired = false; k.boost = R.drinkSeconds; k.wait = R.drinkWait; emit('drink', { cart: k }); }
    k.sprinting = i.sprint && !k.tired && !i.brake && k.stun <= 0;
    if (k.sprinting) { k.breath -= dt / (R.sprintSeconds * w.breath); if (k.breath <= 0) { k.breath = 0; k.tired = true; emit('tired', { cart: k }); } }
    else { k.breath = Math.min(1, k.breath + dt / R.breathBack * w.breath * (i.brake ? 1.6 : 1)); if (k.breath > 0.3) k.tired = false; }
    const g = slopeAt(k.s);
    let want = R.run * w.speed * (1 - R.loadSlows * k.nuts / R.coconuts) * (k.sprinting ? R.sprint : k.tired ? 0.9 : 1) * (k.boost > 0 ? R.drinkBoost : 1) - g * R.slope;
    want *= k.pace || 1; if (k.launch > 0) { k.launch -= dt; want *= 1.25; }
    if (Math.abs(k.d) > HALF - 0.35) want *= 0.8;                                                // wheels rubbing along the kerb
    if (i.brake) want = Math.min(want, 4.2); if (k.stun > 0) want = 0.6;
    k.v += clamp(want - k.v, -(i.brake ? 13 : 4.5) * dt, (k.v < 4 ? 7.5 : 4) * dt);
    k.steer += clamp(i.steer - k.steer, -7 * dt, 7 * dt);
    const side = k.steer * (2.6 + 0.36 * k.v) * w.steer * Math.min(1, k.v / 3) * (k.stun > 0 ? 0.2 : 1) - bendAt(k.s) * k.v * k.v * 0.45;
    k.vd += (side - k.vd) * Math.min(1, 10 * dt);
    if (k.stun > 0 && k.slide !== undefined) k.d += clamp(k.slide - k.d, -4 * dt, 4 * dt); // a crash leaves you in the nearest gap, never stuck behind a bumper
    k.d += k.vd * dt; k.s += k.v * dt; k.run += k.v * dt;
    if (Math.abs(k.d) > HALF + 0.1) { k.d = Math.sign(k.d) * (HALF + 0.1); k.vd = 0; }
    for (const h of holes) if (Math.abs(h.s - k.s - 0.6) < 0.5 && Math.abs(h.d - k.d) < h.r + 0.45 && k.hole !== h && k.v > 5) {
      k.hole = h; k.v *= 0.68; k.jolt = 0.7; lose(k, R.holeLoses, 'hole'); emit('hole', { cart: k });
    }
    for (const c of cars) {
      const ds = c.s - k.s, dd = c.d - k.d; if (Math.abs(ds) > 14) continue;
      const ox = c.hl + CART[0] - Math.abs(ds), oy = c.hw + CART[1] - Math.abs(dd);
      if (ox > 0 && oy > 0) {
        if (ox < oy * 1.6 + 0.4 && k.safe <= 0) { crash(k, c, Math.abs(k.v - c.v * c.dir) > 2.2); if (ds > 0) k.s -= ox; else if (c.dir < 0) k.s += ox; }
        else { crash(k, c, false); k.d -= Math.sign(dd || 1) * Math.min(oy, 6 * dt); }
      }
      // Someone in the car wants one: stay beside the window for a moment.
      if (c.buys && k.nuts && Math.abs(ds) < 3 && Math.abs(dd) < 3.4 && Math.abs(k.v - c.v) < 3.4 && k.stun <= 0) {
        c.near += dt; k.selling = 0.2; if (c.near > 0.55) { c.near = 0; c.buys--; sale(k, c, R.priceCar, true); }
      }
    }
    for (const c of cross) if (Math.abs(c.s - k.s) < c.hw + CART[0] && Math.abs(c.d - k.d) < c.hl + CART[1]) { if (k.safe <= 0) k.s -= Math.min(0.5, c.hw + CART[0] - Math.abs(c.s - k.s)) * Math.sign(c.s - k.s || 1); crash(k, c, true); }
    for (const p of customers) if (p.wants && k.nuts && Math.abs(p.s - k.s) < 3.6 && Math.abs(p.d - k.d) < 3.3 && k.stun <= 0) {
      if (k.v < R.sellSpeed) { p.had += dt; k.selling = 0.2; if (p.had > 0.2) { p.had = 0; p.wants--; sale(k, p, R.priceStreet, false); } }
      else if (k.me && p.told !== true && p.s < k.s + 0.4) { p.told = true; emit('toofast', { cart: k, who: p }); }
    }
    if (k.s >= FINISH) { k.done = race.time; if (!race.firstDone) race.firstDone = race.time; emit('finish', { cart: k, place: carts.filter(q => q.done).length }); }
  }
  function bump() {
    for (let a = 0; a < 5; a++) for (let b = a + 1; b < 5; b++) {
      const p = carts[a], q = carts[b], ds = q.s - p.s, dd = q.d - p.d, ox = 2.9 - Math.abs(ds), oy = 1.42 - Math.abs(dd);
      if (ox <= 0 || oy <= 0 || p.done || q.done) continue;
      if (oy < ox) { const m = Math.sign(dd || 1) * oy / 2; p.d -= m; q.d += m; const hit = Math.abs(p.vd - q.vd); const t = p.vd; p.vd = q.vd * 0.7 - m * 3; q.vd = t * 0.7 + m * 3; if (hit > 2) emit('bump', { cart: p, other: q }); }
      else { const back = ds > 0 ? p : q, front = ds > 0 ? q : p; back.s -= ox * 0.6; front.s += ox * 0.1; if (back.v > front.v + 1.5) emit('bump', { cart: back, other: front }); back.v = Math.min(back.v, front.v * 0.96); }
    }
  }
  // Rivals look down a handful of lines along the road, between the cars as well as behind them, and take the one that stays clear longest.
  const LINES = [-7.95, -4, -2, 0, 2, 4, 7.95];
  function think(k, dt) {
    const a = k.ai, i = k.input;
    if (race.phase === 'count') return;
    if (race.time < a.start && !demo) { i.sprint = false; return; }
    if ((a.think -= dt) <= 0) {
      a.think = 0.14 + (1 - a.bold) * 0.12;
      const eager = winBy === 'sales' ? 1 : a.sells; a.goal = null;
      if (k.nuts > 2) for (const p of customers) {
        const g = p.s - k.s; if (!p.wants || g < 3 || g > 42) continue;
        if (((p.look * 97 + k.id * 0.37) % 1) < eager * 0.75 && (g < 30 || Math.abs(p.d - k.d) < 9)) { a.goal = p; break; }
      }
      let best = -1e9, line = a.line;
      for (const l of LINES) {
        let clear = 6;
        for (const c of cars) { const g = (c.s - k.s) - c.hl - CART[0]; if (g < -2 * c.hl - 3.4 || g > 75 || Math.abs(c.d - l) > c.hw + CART[1] + 0.22) continue; const close = k.v - c.v * c.dir; if (g < 0.8) clear = Math.min(clear, 0); else if (close > 0.3) clear = Math.min(clear, g / close); }
        for (const q of carts) if (q !== k) { const g = q.s - k.s; if (g > -2 && g < 11 && Math.abs(q.d - l) < 1.7) clear = Math.min(clear, k.v > q.v ? 1.6 : 2.6); }
        for (const h of holes) { const g = h.s - k.s; if (g > 0 && g < 22 && Math.abs(h.d - l) < h.r + 0.6) clear = Math.min(clear, 2 + g / 14); }
        let score = clear * 2 - Math.abs(l - k.d) * 0.3 - (l > 0.5 ? 1.5 : 0) - (Math.abs(l) > 7 ? 1 : 0) + (l === a.line ? 0.8 : 0);
        if (a.goal) score -= Math.abs(l - Math.sign(a.goal.d) * 7.95) * (winBy === 'sales' ? 1.1 : 0.6);
        if (score > best) { best = score; line = l; a.clear = clear; }
      }
      a.line = line;
    }
    i.steer = clamp((a.line - k.d) * 0.9 + bendAt(k.s) * k.v * 1.1, -1, 1); i.brake = a.clear < 0.75 && k.v > 5;
    for (const q of lights) { const g = q.s - 7 - k.s; if (q.state === 'red' && g > 0 && g < 16 && (a.bold < 0.75 || cross.some(c => c.s > k.s && c.s - k.s < 24 && Math.abs(c.d) < 26))) i.brake = k.v > Math.max(1, g * 0.7); }
    for (const c of cross) { const g = c.s - k.s; if (g > 1.5 && g < 9 && (k.d - c.d) * c.dir > -3 && Math.abs(k.d - c.d) < 16 && (c.v > 1 || Math.abs(k.d - c.d) < c.hl + 1)) i.brake = true; }
    if (a.goal) { const g = a.goal.s - k.s; if (g < -3.4 || !a.goal.wants) a.goal = null; else if (g < 7 && Math.abs(k.d - a.goal.d) < 5 && k.v > R.sellSpeed - 0.5) i.brake = true; }
    i.sprint = !i.brake && a.clear > 1.6 && (k.breath > 0.75 || (i.sprint && k.breath > 0.12)) && slopeAt(k.s) > -0.03;
    i.drink = k.breath < 0.25 && k.nuts > 8 && k.wait <= 0 && a.bold > 0.55 && slopeAt(k.s) > -0.02;
    // A gentle rubber band keeps the five within sight of each other.
    if (k === me) return;
    const lead = me ? k.s - me.s : 0; k.pace = L.rivals * (1 - clamp(lead / 90, -1, 1) * (lead > 0 ? 0.07 : 0.05));
  }
  function rank() {
    const by = winBy === 'sales'
      ? (a, b) => b.money - a.money || (a.done || 1e9) - (b.done || 1e9) || b.s - a.s
      : (a, b) => (a.done || 1e9) - (b.done || 1e9) || b.s - a.s;
    [...carts].sort(by).forEach((k, i) => { if (k.place !== i + 1) { if (k === me && race.phase === 'run' && race.time > 3 && !k.done) emit('place', { from: k.place, to: i + 1 }); k.place = i + 1; } });
  }
  function results() {
    const late = k => winBy === 'sales' && !k.done;
    return [...carts].sort((a, b) => late(a) - late(b) || a.place - b.place).map((k, i) => ({ cart: k, place: i + 1, late: late(k), time: k.done, sold: k.sold, money: k.money, crashes: k.crashes }));
  }
  function step(input) {
    if (race.over) return;
    if (race.phase === 'count') {
      const was = Math.ceil(race.count); race.count -= STEP;
      if (Math.ceil(race.count) !== was && race.count > 0 && was <= 4) emit('count', { n: Math.ceil(race.count) });
      if (input && input.sprintPressed) me.early = race.count > 0.02 ? race.count : 0;
      if (race.count <= 0) { race.phase = 'run'; emit('go', {}); }
    } else race.time += STEP;
    if (me && input && !auto) { Object.assign(me.input, { steer: input.steer, sprint: input.sprint, brake: input.brake, drink: input.drink });
      // "Empurra que há-de pegar": push just as the light turns green and the cart leaps away.
      if (race.phase === 'run' && race.time < 0.45 && input.sprintPressed && !me.pushed) { me.pushed = true; me.launch = 1.6; me.v = 5; emit('launch', { cart: me }); } }
    lights_(STEP); traffic(STEP);
    for (const k of carts) { if (k !== me || auto) think(k, STEP); drive(k, STEP); }
    bump(); if (race.phase === 'run') rank();
    if (race.firstDone && winBy === 'sales' && race.time - race.firstDone > R.marketCloses) race.over = race.closed = true;
    if (carts.every(k => k.done)) race.over = true;
    if (race.time > 600) race.over = true;
  }
  return race;
}

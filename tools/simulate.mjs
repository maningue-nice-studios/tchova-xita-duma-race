// Plays whole races without pictures, to check balance and that every race ends: node tools/simulate.mjs [races]
import { createRace } from '../docs/js/sim.js';
import { SELLERS } from '../docs/js/rules.js';
const N = +process.argv[2] || 20, only = process.argv[3]; // the second argument picks one level, so that several can run side by side
// A stand-in for a person: runs straight down the gap between the two lanes going our way and brakes for customers now and then.
const bots = {
  rival: () => null, // plays like one of the others, without their speed handicap
  careful: (r, m) => { const near = r.cars.find(c => Math.abs(c.d - m.d) < c.hw + 0.9 && c.s > m.s && c.s - m.s < 14); return { steer: Math.max(-1, Math.min(1, (-4 - m.d) * 0.8)), sprint: m.breath > 0.5 || (m.sprinting && m.breath > 0.1), brake: !!near || r.lights.some(l => l.state === 'red' && l.s - m.s > 6 && l.s - m.s < 16), drink: false }; },
  asleep: () => ({ steer: 0, sprint: false, brake: false, drink: false }),
};
for (const winBy of ['first', 'sales']) for (const level of ['easy', 'normal', 'hard'].filter(l => !only || l === only)) for (const bot in bots) {
  let times = [], places = [], stuck = 0, wins = {}, sold = [], mySold = [], crashes = [], spread = [];
  for (let i = 0; i < N; i++) {
    const r = createRace({ seed: 100 + i, winBy, level, auto: bot === 'rival', seller: SELLERS[i % 5].id }); let n = 0;
    while (!r.over && n++ < 60 * 620) { r.step(bots[bot](r, r.me)); r.events.length = 0; }
    if (r.time > 599) stuck++;
    const t = r.results(); wins[t[0].cart.who.id] = (wins[t[0].cart.who.id] || 0) + 1;
    times.push(r.me.done); places.push(t.find(q => q.cart === r.me).place); mySold.push(r.me.sold);
    const o = r.carts.filter(k => k !== r.me); sold.push(o.reduce((a, k) => a + k.sold, 0) / 4); crashes.push(o.reduce((a, k) => a + k.crashes, 0) / 4); spread.push(Math.max(...o.map(k => k.done)) - r.firstDone);
  }
  const m = a => (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1);
  console.log(winBy.padEnd(6), level.padEnd(7), bot.padEnd(8), 'time', m(times), 'place', m(places), 'sold', m(mySold), '| rivals sold', m(sold), 'crashes', m(crashes), 'spread', m(spread), '| unfinished', stuck, JSON.stringify(wins));
}

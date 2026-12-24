// Checks Slime world's crafting without a browser: the recipes, the tools, the lantern, and a bot that makes all five things.
//
//   node scripts/mocks/slime-world/craft.mjs            60 seeds, shared out over up to 6 workers
//   node scripts/mocks/slime-world/craft.mjs 200        200 seeds
//
// Uses the code between the <slime-physics> markers in public/mocks/slime-world.html. Exits non-zero if a check fails.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { availableParallelism } from 'node:os';
import { Worker, isMainThread, parentPort } from 'node:worker_threads';

const src = (await readFile(new URL('../../../public/mocks/slime-world.html', import.meta.url), 'utf8')).match(/\/\/ <slime-physics>[^\n]*\n([\s\S]*?)\/\/ <\/slime-physics>/)[1];
const G = new Function(`${src}; return { RULES, FOE, SIDES, ID, NAMES, HITS, RECIPES, canCraft, craft, makeWorld, spreadLight, lamp, moves, newSlime, stepSlime, attack, flowWater, edit, newGame, hitFoe, cellOf, isFloor, pack };`)();
const { ID, RECIPES } = G, STEP = G.RULES.step, count = +(process.argv[2] || 60), mid = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
const dice = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
// What the five things need from the ground, once planks are turned back into logs.
const LIST = { log: 2, sand: 2, stone: 12 };

// ----- a bot that starts with nothing -----
function gather(seed) {
  const w = G.makeWorld(seed), s = G.newSlime(w.start), bag = new Map(), tools = new Set(), hits = new Map(), r = { seed, hits: 0, stoneBefore: [], stoneAfter: [] }; let steps = 0;
  const have = (n) => bag.get(ID[n]) || 0, step = (input) => { assert.ok(!G.stepSlime(w, s, input).fell, `seed ${seed}: the bot fell off`); s.cooldown -= STEP; if (++steps % 12 === 0) G.flowWater(w); assert.ok(steps < 60 * 60 * 20, `seed ${seed}: the bot is still gathering after 20 minutes`); };
  const hit = (down) => { while (s.cooldown > 0) step({ x: 0, z: 0 }); s.cooldown = G.RULES.attack.every; r.hits++; const out = G.attack(w, hits, s, null, down, tools.has('pickaxe')); if (out?.broke) for (const b of [out.block, ...out.falling]) bag.set(b.id, (bag.get(b.id) || 0) + 1); return out; };
  const make = (id) => { const o = RECIPES.find((x) => x.id === id); assert.ok(G.craft(bag, tools, o), `seed ${seed}: the bot can't make ${id} from ${[...bag].map(([k, n]) => `${n} ${G.NAMES[k]}`)}`); };
  // walk to the nearest cell that passes the test, with the same steps the reach check uses
  const walk = (good) => {
    for (let i = 0; i < 30; i++) step({ x: 0, z: 0 }); // land first, if it has just dug the ground away
    const from = G.cellOf(s.pos), prev = new Map([[w.at(...from), null]]), queue = [from]; let end = null;
    for (let i = 0; i < queue.length && !end; i++) { if (good(queue[i])) { end = queue[i]; break; } for (const n of G.moves(w, ...queue[i])) { const k = w.at(...n); if (!prev.has(k)) { prev.set(k, queue[i]); queue.push(n); } } }
    assert.ok(end, `seed ${seed}: nothing like that can be reached`); const path = []; for (let c = end; c; c = prev.get(w.at(...c))) path.unshift(c);
    for (let i = 0, t = 0; i < path.length; t++) {
      const [px, py, pz] = path[i], dx = px - s.pos[0], dz = pz - s.pos[2], d = Math.hypot(dx, dz), climb = py > s.pos[1] + 0.5;
      step({ x: dx / Math.max(d, 0.25), z: dz / Math.max(d, 0.25), jump: !s.water && climb && s.ground, up: s.water > 0 && py > s.pos[1], down: s.water > 0 && py < s.pos[1] - 0.6 });
      if (d < (i === path.length - 1 ? 0.12 : 0.3) && Math.abs(s.pos[1] - py) < 0.75) { i++; t = 0; } assert.ok(t < 900, `seed ${seed}: the bot got stuck walking at ${s.pos.map((n) => n.toFixed(2))}, step ${i} of ${path.length}: ${path[Math.max(0, i - 1)]} to ${path[i]}, water ${s.water.toFixed(2)}`);
    }
    for (let i = 0; i < 20; i++) step({ x: 0, z: 0 }); return end;
  };
  const beside = (id) => ([x, y, z]) => (G.isFloor(w, x, y, z) ? G.SIDES.find(([a, b, c]) => !b && w.get(x + a, y, z + c) === id) : null);
  while (have('log') < LIST.log) { const c = walk(beside(ID.log)), [a, , b] = beside(ID.log)(c); s.face = Math.atan2(a, b); while (w.get(c[0] + a, c[1], c[2] + b) === ID.log) hit(false); }
  const dug = new Set(); // one block per spot, and only beside level ground, so it can always climb out
  while (have('sand') < LIST.sand) { const at = walk(([x, y, z]) => !dug.has(`${x},${z}`) && G.isFloor(w, x, y, z) && w.get(x, y - 1, z) === ID.sand && G.SIDES.some(([a, b, c]) => !b && G.isFloor(w, x + a, y, z + c)) && G.SIDES.every(([a, , c]) => w.get(x + a, y - 1, z + c) !== ID.water && w.get(x + a, y, z + c) !== ID.water)); dug.add(`${at[0]},${at[2]}`); const had = have('sand'); while (have('sand') === had) hit(true); }
  make('planks'); make('planks');
  // stone: wherever it shows in a wall, on a hill or in a cave, as long as no water is behind it
  const rock = ([x, y, z]) => (G.isFloor(w, x, y, z) ? G.SIDES.find(([a, b, c]) => !b && w.get(x + a, y, z + c) === ID.stone && w.bed[(z + c) * w.w + x + a] !== y && G.SIDES.every(([d, e, f]) => w.get(x + a + d, y + e, z + c + f) !== ID.water)) : null);
  while (have('stone') < (tools.has('pickaxe') ? LIST.stone - 5 : 5)) {
    const c = walk(rock), [a, , b] = rock(c); s.face = Math.atan2(a, b); let out = null; while (w.get(c[0] + a, c[1], c[2] + b) === ID.stone) out = hit(false);
    (tools.has('pickaxe') ? r.stoneAfter : r.stoneBefore).push(out.n); if (!tools.has('pickaxe') && have('stone') >= 5) make('pickaxe');
  }
  make('sword'); make('lantern'); make('bricks');
  assert.ok(r.stoneBefore.every((n) => n === 4) && r.stoneAfter.every((n) => n === 2), `seed ${seed}: stone took ${r.stoneBefore} hits without a pickaxe and ${r.stoneAfter} with one`);
  assert.deepEqual([...tools].sort(), ['pickaxe', 'sword']); assert.equal(have('bricks'), 4); assert.equal(have('lantern'), 1); assert.equal(have('planks'), 1); r.time = steps * STEP; return r;
}
if (!isMainThread) { parentPort.on('message', (seed) => parentPort.postMessage(gather(seed))); await new Promise(() => {}); }

// 1. No recipe gives back more than it took. Every item gets a worth, and no recipe may raise the total.
{
  const worth = { log: 4, planks: 1, stone: 1, sand: 1, bricks: 1, lantern: 4, pickaxe: 8, sword: 5 };
  for (const r of RECIPES) { const cost = Object.entries(r.from).reduce((n, [k, c]) => n + worth[k] * c, 0); assert.ok(worth[r.id] * (r.gives || 1) <= cost, `${r.id} is worth more than what it is made from`); for (const n of [r.tool ? 'log' : r.id, ...Object.keys(r.from)]) assert.ok(G.HITS[ID[n]], `${n} can be picked up again`); }
  const rand = dice(1); let made = 0, refused = 0;
  for (let round = 0; round < 2000; round++) {
    const bag = new Map(), tools = new Set(); for (const n of ['log', 'stone', 'sand', 'planks', 'glow']) { const c = Math.floor(rand() * 12); if (c) bag.set(ID[n], c); }
    const total = () => [...bag].reduce((n, [k, c]) => n + (worth[G.NAMES[k]] || 0) * c, 0) + [...tools].reduce((n, t) => n + worth[t], 0); let was = total();
    for (let i = 0; i < 30; i++) {
      const r = RECIPES[Math.floor(rand() * RECIPES.length)], before = JSON.stringify([[...bag], [...tools]]), owned = tools.has(r.id), can = G.canCraft(bag, tools, r), done = G.craft(bag, tools, r); assert.equal(done, can); assert.ok(!(owned && done), `${r.id} was made twice`);
      if (done) made++; else { refused++; assert.equal(JSON.stringify([[...bag], [...tools]]), before, 'a refused recipe takes nothing'); }
      assert.ok(total() <= was, `making ${r.id} raised the total`); was = total(); for (const c of bag.values()) assert.ok(c > 0 && Number.isInteger(c));
    }
  }
  console.log(`recipes: ${made.toLocaleString('en')} random crafts, ${refused.toLocaleString('en')} refused, nothing gained and nothing below zero`);
}
// 2. The sword, and how far a lantern keeps dark slimes away compared with a cave lamp.
{
  const blows = (sword) => { const g = G.newGame(), s = G.newSlime([0, 1, 0]), f = { ...G.newSlime([1, 1, 0]), hp: G.FOE.hits }; g.foes = [f]; let n = 1; while (!G.hitFoe(g, s, f, sword)) n++; return n; };
  assert.deepEqual([blows(false), blows(true)], [3, 2]);
  const w = G.makeWorld(4), [x, y, z] = [64, 4, 64]; for (let a = -20; a <= 20; a++) for (let b = -2; b <= 2; b++) for (let c = -2; c <= 2; c++) w.set(x + a, y + b, z + c, Math.abs(b) === 2 || Math.abs(c) === 2 || Math.abs(a) === 20 ? ID.bricks : 0);
  const far = (id) => { w.set(x, y, z, ID[id]); G.spreadLight(w); let n = 0; while (G.lamp(w, x + n + 1, y, z) > G.FOE.dark) n++; return n; }, lantern = far('lantern'), glow = far('glow'); assert.deepEqual([lantern, glow], [4, 7]);
  console.log(`sword: 2 hits, 3 without. A lantern keeps ${lantern} blocks safe, a cave lamp ${glow}`);
}
// 3. The untouched worlds. If one of these numbers changes, everybody's saves of that world are refused.
[595232929, 2446092741, 1226730684, 3702909903].forEach((sum, i) => assert.equal(G.pack(G.makeWorld(i + 1)).sum, sum, `seed ${i + 1} is not the world it was in part 6`));

// 4. the bot
const all = [], n = Math.min(6, Math.max(1, availableParallelism() >> 1), count); let next = 1;
await Promise.all(Array.from({ length: n }, () => new Promise((done, fail) => {
  const worker = new Worker(new URL(import.meta.url), { argv: process.argv.slice(2) }), give = () => { if (next <= count) worker.postMessage(next++); else worker.terminate().then(done); };
  worker.on('error', fail); worker.on('message', (r) => { all.push(r); give(); }); give();
})));
const times = all.map((r) => r.time);
console.log(`${count} worlds: the bot made all five things from nothing in every one, in ${mid(times).toFixed(0)} s typical, ${Math.max(...times).toFixed(0)} s most, with ${mid(all.map((r) => r.hits))} hits typical`);
console.log('all checks passed');

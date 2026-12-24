// Plays Slime world to the end without a browser, with the dark slimes on, and checks the rules and the saves.
//
//   node scripts/mocks/slime-world/game.mjs            30 seeds, shared out over up to 6 workers
//   node scripts/mocks/slime-world/game.mjs 100        100 seeds
//
// Uses the code between the <slime-physics> markers in public/mocks/slime-world.html. Exits non-zero if a check fails.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { availableParallelism } from 'node:os';
import { Worker, isMainThread, parentPort } from 'node:worker_threads';

const src = (await readFile(new URL('../../../public/mocks/slime-world.html', import.meta.url), 'utf8')).match(/\/\/ <slime-physics>[^\n]*\n([\s\S]*?)\/\/ <\/slime-physics>/)[1];
const G = new Function(`${src}; return { RULES, GAME, FOE, SIDES, ID, LAND, makeWorld, spreadLight, moves, newSlime, stepSlime, edit, breaks, flowWater, newGame, stepGame, foeInReach, hitFoe, lamp, isFloor, isDark, cellOf, chaseMap, pack, unpack };`)();
const { ID, LAND, FOE } = G, { size } = LAND, STEP = G.RULES.step, count = +(process.argv[2] || 30);
const num = (n) => Math.round(n).toLocaleString('en'), mid = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
const dice = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const world = (seed) => { const w = G.makeWorld(seed); G.spreadLight(w); return w; };
const around = (w, [x, , z]) => G.spreadLight(w, { x0: Math.max(0, x - 16), x1: Math.min(size, x + 17), z0: Math.max(0, z - 16), z1: Math.min(size, z + 17) });
const inBlock = (w, p) => { const { half, tall } = G.RULES, e = 1e-3; for (const x of [p[0] - half + e, p[0] + half - e]) for (const z of [p[2] - half + e, p[2] + half - e]) for (const y of [p[1] + e, p[1] + tall - e]) if (w.solid(Math.round(x), Math.floor(y), Math.round(z))) return true; return false; };

// The rules every dark slime has to keep, checked on every step of play.
function watch(w, g, s, seen, r) {
  for (const f of g.foes) {
    const c = G.cellOf(f.pos), old = seen.get(f), lit = f.ground && G.isFloor(w, ...c) ? G.lamp(w, ...c) > FOE.dark : !!old?.lit; // only where it stands: a jump can pass through brighter air
    if (!old) assert.ok(Math.hypot(...f.pos.map((n, i) => n - s.pos[i])) > FOE.away - 1, `seed ${w.seed}: a dark slime appeared next to you`);
    assert.ok(!inBlock(w, f.pos), `seed ${w.seed}: a dark slime is inside a block at ${f.pos}`);
    const shoved = f.stun > 0 ? 90 : Math.max(0, (old?.shoved || 0) - 1); // being hit can throw it into the light
    if (lit && old && !old.lit && !shoved && String(c) !== old.cell) assert.fail(`seed ${w.seed}: a dark slime walked into the light at ${c}, from ${old.at.map((n) => n.toFixed(2))}, heading for ${f.to}, light ${G.lamp(w, ...c)}, you at ${s.pos.map((n) => n.toFixed(2))}`); // taking a crystal can let light in where it stands
    const moved = old && Math.hypot(f.pos[0] - old.at[0], f.pos[2] - old.at[2]) > 0.4; const still = f.mad && f.to && !moved ? (old?.still || 0) + 1 : 0; r.stuck = Math.max(r.stuck, still);
    seen.set(f, { cell: String(c), lit, shoved, still, at: !old || moved ? [...f.pos] : old.at });
  }
}
// The bot walks to the nearest crystal it can get to, and hits whatever comes close. It never digs or uses a lamp.
function play(seed, fight, r) {
  const w = world(seed), g = G.newGame({ going: true }), rand = dice(seed), s = G.newSlime(w.start), seen = new Map(); let steps = 0, slow = 0;
  while (!g.done) {
    const from = G.cellOf(s.pos), prev = new Map([[w.at(...from), null]]), queue = [from], goal = new Set(); let end = null;
    w.crystals.forEach(([x, y, z], i) => { if (!g.found.includes(i)) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const j of [0, -1, 1]) goal.add(w.at(x + a, y + j, z + b)); });
    for (let i = 0; i < queue.length && !end; i++) { if (goal.has(w.at(...queue[i]))) { end = queue[i]; break; } for (const n of G.moves(w, ...queue[i])) { const k = w.at(...n); if (!prev.has(k)) { prev.set(k, queue[i]); queue.push(n); } } }
    assert.ok(end, `seed ${seed}: no way to another crystal from ${from}`);
    const path = [], had = g.found.length, faints = g.faints; for (let c = end; c; c = prev.get(w.at(...c))) path.unshift(c);
    const last = w.crystals.find(([x, y, z], i) => !g.found.includes(i) && Math.abs(x - end[0]) + Math.abs(z - end[2]) === 1 && Math.abs(y - end[1]) <= 1); path.push(last);
    let i = 0, tries = 0;
    while (g.found.length === had && g.faints === faints && tries < 400) {
      const [px, py, pz] = path[Math.min(i, path.length - 1)], dx = px - s.pos[0], dz = pz - s.pos[2], d = Math.hypot(dx, dz), climb = py > s.pos[1] + 0.5;
      const input = { x: dx / Math.max(d, 0.25), z: dz / Math.max(d, 0.25), jump: !s.water && climb && s.ground, up: s.water > 0 && py > s.pos[1], down: s.water > 0 && py < s.pos[1] - 0.6 };
      const fell = G.stepSlime(w, s, input).fell; s.cooldown -= STEP;
      if (fight && s.cooldown <= 0) {
        const f = g.foes.find((o) => Math.hypot(...o.pos.map((n, a) => n - s.pos[a])) < 1.7); if (f) { s.face = Math.atan2(f.pos[0] - s.pos[0], f.pos[2] - s.pos[2]); const hit = G.foeInReach(w, g, s); if (hit) { G.hitFoe(g, s, hit); s.cooldown = G.RULES.attack.every; } }
      }
      const t = performance.now(), out = G.stepGame(w, s, g, fell, rand); slow = Math.max(slow, steps > 600 ? performance.now() - t : 0);
      for (const e of out) { r[e.type] = (r[e.type] || 0) + 1; if (e.type === 'crystal') around(w, [e.x, e.y, e.z]); }
      watch(w, g, s, seen, r); steps++; tries++;
      if (d < 0.3 && Math.abs(s.pos[1] - py) < 0.75 && i < path.length - 1) { i++; tries = 0; }
    }
    if (tries >= 400) r.replans++; assert.ok(steps < 3600 * 60, `seed ${seed}: the bot is still playing after an hour, at ${s.pos.map((n) => n.toFixed(1))} with ${g.found.length} crystals`);
  }
  assert.equal(g.found.length, LAND.crystals); r.time = steps * STEP; r.slow = slow; r.faints = g.faints; r.beaten = g.beaten;
}
// Dig, build, flood and collect at random, save in the middle of the flood, and load it into a fresh world.
function saves(seed, r) {
  const w = world(seed), rand = dice(seed + 7), wet = []; for (let k = 0; k < w.ids.length; k++) if (w.lake[k]) wet.push(k);
  for (let i = 0; i < 300; i++) {
    const near = wet[Math.floor(rand() * wet.length)], c = i % 2 && near ? [near % size, Math.floor(near / size / size), Math.floor(near / size) % size] : [Math.floor(rand() * size), Math.floor(rand() * 20), Math.floor(rand() * size)], [x, y, z] = c.map((n) => n + Math.floor(rand() * 5) - 2);
    if (x < 0 || y < 0 || z < 0 || x >= size || z >= size) continue; const id = w.get(x, y, z);
    if (id && id !== ID.water) { if (G.breaks(w, { id, x, y, z })) G.edit(w, x, y, z, 0); } else if (rand() < 0.4) G.edit(w, x, y, z, 1 + Math.floor(rand() * 5));
    if (i % 5 === 0) G.flowWater(w);
  }
  assert.ok(w.wake.size, `seed ${seed}: the save should catch the water moving`);
  const save = structuredClone(G.pack(w)), b = G.makeWorld(seed); r.changed = save.blocks.length; assert.ok(G.unpack(b, save)); assert.deepEqual(b.ids, w.ids, 'every block comes back');
  for (let i = 0; i < 400 && (w.wake.size || b.wake.size); i++) { G.flowWater(w); G.flowWater(b); } assert.deepEqual(b.ids, w.ids, 'the water carries on the same way after loading');
  G.spreadLight(w); G.spreadLight(b); assert.deepEqual(b.light, w.light); assert.equal(G.unpack(G.makeWorld(seed + 1000), save), false, 'a save from another world is refused');
}
// Put one dark slime near you in the dark, and see what a wall and a lamp do to it.
function corner(seed, r) {
  const w = world(seed), rand = dice(seed + 9); let c = null;
  for (let k = size * size; k < w.ids.length && !c; k++) { const p = [k % size, Math.floor(k / size / size), Math.floor(k / size) % size]; if (w.dug[k] && w.go[k] && G.isFloor(w, ...p) && G.isDark(w, p) && G.chaseMap(w, p).size > 60) c = p; }
  if (!c) return; r.corners = 1;
  const map = G.chaseMap(w, c), far = [...map].find(([, d]) => d === 8); if (!far) return; const at = [far[0] % size, Math.floor(far[0] / size / size), Math.floor(far[0] / size) % size];
  const foe = () => ({ ...G.newSlime(at), prev: [...at], to: null, hp: 3, wait: 0, tried: 0, melt: 0, stun: 0, mad: false });
  const run = (w2, sec, until) => { const s = G.newSlime(c), g = G.newGame({ due: [], foes: [foe()] }); for (let i = 0; i < sec * 60; i++) { G.stepSlime(w2, s, { x: 0, z: 0 }); const out = G.stepGame(w2, s, g, false, rand); if (out.some((e) => e.type === until)) return i / 60; } return null; };
  const t = run(w, 20, 'hurt'); assert.ok(t !== null, `seed ${seed}: a dark slime 8 steps away never arrives`); r.arrive = t;
  // walls on all sides
  const shut = world(seed); for (const [a, , b] of G.SIDES) if (a || b) for (let j = -1; j <= 1; j++) if (!shut.solid(c[0] + a, c[1] + j, c[2] + b)) G.edit(shut, c[0] + a, c[1] + j, c[2] + b, ID.stone); if (!shut.solid(c[0], c[1] + 1, c[2])) G.edit(shut, c[0], c[1] + 1, c[2], ID.stone); G.spreadLight(shut);
  assert.equal(run(shut, 20, 'hurt'), null, `seed ${seed}: a dark slime got through a wall`);
  // a lamp in the floor under you
  const lit = world(seed); G.edit(lit, c[0], c[1] - 1, c[2], ID.glow); G.spreadLight(lit); assert.equal(run(lit, 20, 'hurt'), null, `seed ${seed}: a dark slime hurt you in lamplight`);
  // the lamp comes on when one is already touching you: it can't hurt you, and it runs or melts
  const s = G.newSlime(c), side = G.SIDES.map(([a, b, d]) => [c[0] + a, c[1] + b, c[2] + d]).find((p) => G.isFloor(lit, ...p)); if (!side) return; // only steps up or down here
  const g = G.newGame({ due: [], foes: [{ ...foe(), ...G.newSlime(side.map((n, i) => n + (c[i] - n) * 0.3)) }] });
  let gone = false; for (let i = 0; i < 240; i++) { G.stepSlime(lit, s, { x: 0, z: 0 }); const out = G.stepGame(lit, s, g, false, rand); assert.ok(!out.some((e) => e.type === 'hurt'), `seed ${seed}: a dark slime touching you hurt you in lamplight`); gone ||= out.some((e) => e.type === 'melt') || (g.foes[0] && G.isDark(lit, G.cellOf(g.foes[0].pos))); }
  assert.ok(gone, `seed ${seed}: a dark slime stayed in the light`);
}
function check(seed) {
  const r = { seed, stuck: 0, replans: 0, hurt: 0, melt: 0, saw: 0 }; play(seed, true, r);
  const calm = { stuck: 0, replans: 0, hurt: 0 }; play(seed, false, calm); r.calm = calm.hurt; r.calmFaints = calm.faints; r.stuck = Math.max(r.stuck, calm.stuck);
  saves(seed, r); corner(seed, r); return r;
}
if (!isMainThread) { parentPort.on('message', (seed) => parentPort.postMessage(check(seed))); await new Promise(() => {}); }

const all = [], n = Math.min(6, Math.max(1, availableParallelism() >> 1), count); let next = 1;
await Promise.all(Array.from({ length: n }, () => new Promise((done, fail) => {
  const worker = new Worker(new URL(import.meta.url), { argv: process.argv.slice(2) }), give = () => { if (next <= count) worker.postMessage(next++); else worker.terminate().then(done); };
  worker.on('error', fail); worker.on('message', (r) => { all.push(r); give(); }); give();
})));
const pick = (k) => mid(all.map((r) => r[k])), most = (k) => Math.max(...all.map((r) => r[k])), sum = (k) => all.reduce((t, r) => t + (r[k] || 0), 0);
console.log(`${count} worlds: the bot found all ${LAND.crystals} crystals in every one, in ${(pick('time') / 60).toFixed(1)} minutes typical, ${(most('time') / 60).toFixed(1)} most; ${sum('replans')} times it had to look for another way`);
console.log(`fighting back: hurt ${pick('hurt')} times typical, ${most('hurt')} most; out of hearts in ${all.filter((r) => r.faints).length} worlds; ${pick('beaten')} dark slimes beaten`);
console.log(`never fighting: hurt ${pick('calm')} times typical, ${most('calm')} most; out of hearts in ${all.filter((r) => r.calmFaints).length} worlds`);
console.log(`dark slimes: noticed the bot ${pick('saw')} times typical, longest a chasing one stood still ${(most('stuck') / 60).toFixed(1)} s, slowest step ${most('slow').toFixed(1)} ms; 8 steps away is ${mid(all.filter((r) => r.arrive).map((r) => r.arrive)).toFixed(1)} s`);
console.log(`saves: ${num(pick('changed'))} changed blocks typical in the random test, ${num(pick('changed') * 4)} bytes`);
console.log('all checks passed');

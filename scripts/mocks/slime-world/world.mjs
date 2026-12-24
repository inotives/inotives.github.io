// Generates Slime world maps without a browser, checks them, and counts what they cost to draw.
//
//   node scripts/mocks/slime-world/world.mjs            100 seeds, shared out over up to 6 workers
//   node scripts/mocks/slime-world/world.mjs 500 4      500 seeds, and details for seed 4
//
// Uses the code between the <slime-physics> markers in public/mocks/slime-world.html. Exits non-zero if a check fails.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { availableParallelism } from 'node:os';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';

const read = (p) => readFile(new URL(`../../../public/mocks/${p}`, import.meta.url), 'utf8');
const src = (await read('slime-world.html')).match(/\/\/ <slime-physics>[^\n]*\n([\s\S]*?)\/\/ <\/slime-physics>/)[1];
const G = new Function(`${src}; return { RULES, SIDES, ID, NAMES, LAND, CHUNK, CAVE, makeWorld, digCaves, reach, moves, trapCells, spreadLight, meshChunk, newSlime, stepSlime };`)();
// the same code with the cave repair switched off, to count what it fixes
const Raw = new Function(`${src.replace('t.length && round < 60', 'false')}; return { makeWorld, trapCells };`)();
const models = Object.fromEntries(JSON.parse(await read('data/slime-world.json')).models.map((m) => [m.id, m.tris]));
const { ID, LAND, NAMES } = G, { size, sea } = LAND, count = +(process.argv[2] || 100), shown = +(process.argv[3] || 4);
const num = (n) => Math.round(n).toLocaleString('en');
const mid = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
const cell = (w, k) => [k % size, Math.floor(k / size / size), Math.floor(k / size) % size];

// ----- one world, in a worker -----
function check(seed) {
  const t = performance.now(), w = G.makeWorld(seed), ms = performance.now() - t, { go, back } = G.reach(w);
  const r = { seed, ms, land: 0, reached: 0, traps: 0, caves: w.caves, mouths: w.mouths.length, below: w.below, felled: w.felled, open: 0, floor: 0, wet: 0, dark: 0, steps: 0, jumps: 0, trips: [] };
  assert.ok(w.start, `seed ${seed} has a start`); assert.equal(w.crystals.length, LAND.crystals, `seed ${seed} has every crystal`);
  // anywhere at all, above ground, in water or in a cave
  for (let k = 0; k < go.length; k++) if (go[k] && !back[k]) r.traps++;
  for (let z = 0; z < size; z++) for (let x = 0; x < size; x++) {
    const h = w.land[z * size + x]; if (h < sea || !w.solid(x, h - 1, z)) continue;
    let y = h; if (w.get(x, y, z) === ID.crystal) y++; if (w.solid(x, y, z)) continue; // under a trunk
    r.land++; if (go[w.at(x, y, z)]) r.reached++;
  }
  G.spreadLight(w);
  for (let k = 0; k < w.dug.length; k++) {
    if (!w.dug[k] || w.ids[k]) continue;
    const [x, y, z] = cell(w, k); r.open++;
    if (go[k]) { r.floor++; if (!w.light[k * 4] && !w.light[k * 4 + 1] && !w.light[k * 4 + 2]) r.dark++; }
    if (G.SIDES.some(([a, b, c]) => w.get(x + a, y + b, z + c) === ID.water)) r.wet++;
  }
  assert.equal(r.traps, 0, `seed ${seed} has ${r.traps} trap cells`); assert.equal(r.wet, 0, `seed ${seed} has a cave touching water`);
  const raw = Raw.makeWorld(seed); r.before = Raw.trapCells(raw).length;
  if (seed <= 10) play(w, seed, r);
  return r;
}
// A bot plays to every crystal with the real physics, following the path the reach check found.
function play(w, seed, r) {
  const prev = new Map([[w.at(...w.start), null]]), queue = [w.start];
  for (let i = 0; i < queue.length; i++) for (const n of G.moves(w, ...queue[i])) { const k = w.at(...n); if (!prev.has(k)) { prev.set(k, queue[i]); queue.push(n); } }
  for (const [x, y, z] of w.crystals) {
    const next = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [[x + a, y, z + b], [x + a, y - 1, z + b], [x + a, y + 1, z + b]]).flat().find((c) => prev.has(w.at(...c)));
    assert.ok(next, `seed ${seed}: no way to the crystal at ${x},${y},${z}`);
    const path = []; for (let c = next; c; c = prev.get(w.at(...c))) path.unshift(c);
    const s = G.newSlime(w.start); let i = 1, t = 0, stuck = 0;
    while (i < path.length && stuck < 600) {
      const [px, py, pz] = path[i], dx = px - s.pos[0], dz = pz - s.pos[2], d = Math.hypot(dx, dz), climb = py > s.pos[1] + 0.5;
      const up = s.water > 0 && (climb || py > s.pos[1]), jump = !s.water && climb && s.ground;
      if (G.stepSlime(w, s, { x: dx / Math.max(d, 0.25), z: dz / Math.max(d, 0.25), jump, up, down: s.water > 0 && py < s.pos[1] - 0.6 }).jump) r.jumps++;
      t++; stuck++; if (d < 0.3 && Math.abs(s.pos[1] - py) < 0.75) { i++; stuck = 0; }
    }
    assert.ok(i >= path.length, `seed ${seed}: the bot got stuck on the way to the crystal at ${x},${y},${z}, at ${s.pos.map((n) => n.toFixed(2))} heading for ${path[i]}`);
    r.trips.push(t); r.steps += t;
  }
}
if (!isMainThread) { parentPort.on('message', (seed) => parentPort.postMessage(check(seed))); await new Promise(() => {}); }

// 1. many seeds, handed out one at a time to whichever worker is free
{
  const all = [], n = Math.min(6, Math.max(1, availableParallelism() >> 1), count); let next = 1;
  await Promise.all(Array.from({ length: n }, () => new Promise((done, fail) => {
    const worker = new Worker(new URL(import.meta.url), { argv: process.argv.slice(2), workerData }), give = () => { if (next <= count) worker.postMessage(next++); else worker.terminate().then(done); };
    worker.on('error', fail); worker.on('message', (r) => { all.push(r); give(); }); give();
  })));
  assert.equal(all.length, count); const sum = (k) => all.reduce((t, r) => t + r[k], 0), pick = (k) => mid(all.map((r) => r[k])), share = all.map((r) => (100 * r.reached) / r.land);
  console.log(`${count} worlds: land you can reach ${mid(share).toFixed(1)}% typical, ${Math.min(...share).toFixed(1)}% worst; ${pick('ms').toFixed(0)} ms typical to make`);
  console.log(`caves: ${pick('caves')} typical (${Math.min(...all.map((r) => r.caves))} to ${Math.max(...all.map((r) => r.caves))}), ${pick('mouths')} ways in, ${num(pick('open'))} open blocks, ${pick('below')} of ${LAND.crystals} crystals underground`);
  console.log(`caves: ${all.filter((r) => r.before).length} of ${count} worlds had traps before the cave repair, ${num(mid(all.map((r) => r.before)))} spots in a typical one; ${sum('traps')} after. ${sum('wet')} cave blocks touch water`);
  console.log(`caves: ${((100 * sum('dark')) / sum('floor')).toFixed(1)}% of the cave floor gets no light at all`);
  const played = all.filter((r) => r.trips.length);
  console.log(`bot: reached ${played.reduce((t, r) => t + r.trips.length, 0)} of ${played.length * LAND.crystals} crystals in ${played.length} worlds, ${sum('below') && played.reduce((t, r) => t + r.below, 0)} of them underground, ${num(sum('jumps'))} jumps, ${num(sum('steps') / 3600)} minutes of play, longest trip ${num(Math.max(...played.flatMap((r) => r.trips)) / 60)} s`);
}

// 2. what one world costs to draw, without caves (part 3's numbers) and with them
for (const caves of [false, true]) {
  const w = G.makeWorld(shown, { caves }), chunks = size / G.CHUNK; let blocks = 0, drawn = 0, detailed = 0, all = 0, faces = 0, merged = 0, ms = [];
  for (let y = 0; y < w.h; y++) for (let z = 0; z < w.d; z++) for (let x = 0; x < w.w; x++) {
    const id = w.get(x, y, z); if (!id) continue; blocks++; all += models[NAMES[id]];
    if (G.SIDES.every(([a, b, c]) => w.solid(x + a, y + b, z + c))) continue; // part 1's rule: skip buried blocks
    drawn++; detailed += models[NAMES[id]];
  }
  for (let round = 0; round < 3; round++) for (let c = 0; c < chunks; c++) for (let d = 0; d < chunks; d++) {
    const t = performance.now(), opts = [{}, { water: true }].map((o) => G.meshChunk(w, c, d, o)); ms.push(performance.now() - t);
    if (round) continue;
    merged += opts.reduce((n, m) => n + m.index.length / 3, 0);
    faces += [{ merge: false }, { merge: false, water: true }].reduce((n, o) => n + G.meshChunk(w, c, d, o).index.length / 3, 0);
  }
  console.log(`seed ${shown}, ${caves ? 'with' : 'no'} caves: ${num(blocks)} blocks, ${w.trees} trees, ${num(w.land.filter((h) => h && h < sea).length)} columns of water, highest ground ${Math.max(...w.land)}`);
  console.log(`triangles: every block as a model ${num(all)}; buried blocks skipped ${num(detailed)} (${num(drawn)} blocks); visible faces ${num(faces)}; merged ${num(merged)}`);
  console.log(`meshing one chunk: ${mid(ms).toFixed(2)} ms typical, ${Math.max(...ms.slice(chunks * chunks)).toFixed(2)} ms worst after warm-up`);
  if (!caves) continue;
  // If light were a number on each face, only faces with the same light could be merged. One number per face, then one per corner.
  const lightMs = [], count2 = (split) => { let n = 0; for (let c = 0; c < chunks; c++) for (let d = 0; d < chunks; d++) n += G.meshChunk(w, c, d, { split }).index.length / 3; return n; };
  for (let i = 0; i < 7; i++) { const t = performance.now(); G.spreadLight(w); lightMs.push(performance.now() - t); }
  const { x0, x1, z0, z1 } = { x0: 48, x1: 81, z0: 48, z1: 81 }, whole = w.light.slice(), part = [];
  for (let i = 0; i < 15; i++) { const t = performance.now(); G.spreadLight(w, { x0, x1, z0, z1 }); part.push(performance.now() - t); }
  assert.deepEqual(w.light, whole, 'redoing part of the light gives the same answer as all of it');
  // knock a hole in the roof over a cave, and check a partial update against starting again
  const k = w.dug.findIndex((d, i) => d && !w.ids[i] && w.light[i * 4] === 0 && w.ids[i + size * size] === ID.stone && i % size > 40 && i % size < 90), [x, , z] = cell(w, k);
  for (let y = 0; y < w.h; y++) if (y > cell(w, k)[1]) w.set(x, y, z, 0);
  G.spreadLight(w, { x0: Math.max(0, x - 16), x1: Math.min(size, x + 17), z0: Math.max(0, z - 16), z1: Math.min(size, z + 17) }); const some = w.light.slice(); G.spreadLight(w);
  assert.deepEqual(some, w.light, 'a partial update after a change matches a full one'); assert.equal(w.light[k * 4], 15, 'the sun shines down the hole');
  const g = G.makeWorld(shown); G.spreadLight(g); w.ids.set(g.ids); w.light.set(g.light);
  const at = (a, b, c) => { const i = w.at(a, b, c); return b < 0 || a < 0 || c < 0 || a >= size || c >= size ? 15 : (w.light[i * 4] | (w.light[i * 4 + 1] << 4) | (w.light[i * 4 + 2] << 8)); };
  const ids = new Map(), short = (v) => { if (!ids.has(v)) ids.set(v, ids.size); return ids.get(v); };
  console.log(`light: ${mid(lightMs).toFixed(0)} ms for the whole world, ${mid(part).toFixed(1)} ms for the 33 x 33 blocks around a change, ${num(w.light.length / 1024)} KB`);
  console.log(`triangles without water: ${num(count2(null))} with light in a picture, ${num(count2((a, b, c) => short(at(a, b, c))))} if each face stored its light`);
}
console.log('all checks passed');

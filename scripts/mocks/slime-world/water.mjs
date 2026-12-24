// Digs into lakes in Slime world without a browser, and checks what the water, the light and the slime do.
//
//   node scripts/mocks/slime-world/water.mjs            60 seeds, shared out over up to 6 workers
//   node scripts/mocks/slime-world/water.mjs 300        300 seeds
//
// Uses the code between the <slime-physics> markers in public/mocks/slime-world.html. Exits non-zero if a check fails.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { availableParallelism } from 'node:os';
import { Worker, isMainThread, parentPort } from 'node:worker_threads';

const src = (await readFile(new URL('../../../public/mocks/slime-world.html', import.meta.url), 'utf8')).match(/\/\/ <slime-physics>[^\n]*\n([\s\S]*?)\/\/ <\/slime-physics>/)[1];
const G = new Function(`${src}; return { RULES, SIDES, ID, LAND, CHUNK, HITS, World, ready, makeWorld, spreadLight, meshChunk, newSlime, stepSlime, attack, target, placeAt, edit, flowWater, waterAt, strength, current };`)();
const { ID, LAND, RULES } = G, { size, sea } = LAND, count = +(process.argv[2] || 60);
const num = (n) => Math.round(n).toLocaleString('en'), mid = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
const wet = (w) => { let n = 0; for (const b of w.ids) if ((b & 15) === ID.water && b >> 4) n++; return n; };
const dice = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// The answer worked out a second way, with no time in it: layer by layer from the top, spreading out from lakes and falls.
function answer(w) {
  const out = w.ids.slice(), { w: W, d: D, h: H } = w, slab = W * D, solid = (b) => (b & 15) && (b & 15) !== ID.water;
  for (let k = 0; k < out.length; k++) if (!solid(out[k])) out[k] = w.lake[k] ? ID.water : 0;
  for (let y = H - 1; y >= 0; y--) {
    const level = Array.from({ length: 9 }, () => []);
    for (let i = 0; i < slab; i++) {
      const k = y * slab + i; if (solid(out[k])) continue;
      if (!out[k] && y + 1 < H && (out[k + slab] & 15) === ID.water) out[k] = ID.water | (8 << 4);
      if (out[k]) level[8].push(k);
    }
    for (let n = 8; n > 1; n--) for (const k of level[n]) {
      if (out[k] !== ID.water && !(y && solid(out[k - slab]))) continue; // falling water doesn't spread
      const x = k % W, z = Math.floor(k / W) % D;
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const m = k + a + b * W; if (x + a < 0 || x + a >= W || z + b < 0 || z + b >= D || out[m]) continue; out[m] = ID.water | ((n - 1) << 4); level[n - 1].push(m); }
    }
  }
  return out;
}
function settle(w, r = null) {
  let moves = 0;
  while (w.wake.size) { const t = performance.now(), n = G.flowWater(w).length; if (r) { r.most = Math.max(r.most, n); r.slow = Math.max(r.slow, performance.now() - t); } assert.ok(++moves < 2000, 'the water never settles'); }
  return moves;
}
// The same rules, one block at a time in a random order.
function shuffled(w, rnd) {
  const list = [...w.wake], slab = w.w * w.d; w.wake.clear(); let steps = 0;
  while (list.length) {
    const i = Math.floor(rnd() * list.length), k = list[i]; list[i] = list.at(-1); list.pop(); const id = w.ids[k] & 15; if (id && id !== ID.water) continue;
    const to = G.waterAt(w, k); if (to === w.ids[k]) continue; w.ids[k] = to; assert.ok(++steps < 5e6, 'a random order never settles');
    const x = k % w.w, z = Math.floor(k / w.w) % w.d; if (k >= slab) list.push(k - slab); if (x > 0) list.push(k - 1); if (x + 1 < w.w) list.push(k + 1); if (z > 0) list.push(k - w.w); if (z + 1 < w.d) list.push(k + w.w);
  }
}
// The shortest straight dig from a lake to a cave, or null. One block wide, like a player's tunnel.
function leak(w) {
  const lakes = [], caves = []; let best = null, near = Infinity;
  for (let k = 0; k < w.ids.length; k++) { const c = [k % size, Math.floor(k / size / size), Math.floor(k / size) % size]; if (w.lake[k]) lakes.push(c); else if (w.dug[k] && !w.ids[k] && c[1] < sea) caves.push(c); }
  for (const l of lakes) { if (!G.SIDES.some(([a, b, c]) => w.solid(l[0] + a, l[1] + b, l[2] + c))) continue; for (const c of caves) { if (c[1] > l[1]) continue; const d = Math.abs(c[0] - l[0]) + Math.abs(c[1] - l[1]) + Math.abs(c[2] - l[2]); if (d < near) { near = d; best = [l, c]; } } }
  if (!best) return null;
  const [[x, y, z], [i, j, k]] = best, path = []; let p = [x, y, z];
  for (const [axis, to] of [[0, i], [2, k], [1, j]]) while (p[axis] !== to) { p = [...p]; p[axis] += Math.sign(to - p[axis]); if (w.solid(...p)) path.push(p); }
  return path.length ? path : null;
}

function check(seed) {
  const w = G.makeWorld(seed), r = { seed, most: 0, slow: 0, leak: 0, flood: 0, fill: 0, dry: 0, mesh: 0, chunks: 0 }, rnd = dice(seed);
  // 1. nothing moves in a new world, even when every block is asked
  for (let k = 0; k < w.ids.length; k++) w.wake.add(k); assert.equal(G.flowWater(w).length, 0, `seed ${seed}: a new world holds still`); w.wake.clear();
  G.spreadLight(w);
  // 2. dig from a lake into a cave, let it flood, then block the hole
  const path = leak(w), dry = w.ids.slice();
  if (path) {
    r.leak = path.length; for (const p of path) G.edit(w, ...p, 0);
    const other = Object.assign(new G.World(w.w, w.h, w.d), { lake: w.lake, bed: w.bed, wake: new Set(w.wake) }); other.ids.set(w.ids);
    const before = w.ids.slice(); r.fill = settle(w, r); r.flood = wet(w); assert.ok(r.flood > 0);
    assert.deepEqual(w.ids, answer(w), `seed ${seed}: the flood matches the answer worked out without time`);
    shuffled(other, rnd); assert.deepEqual(other.ids, w.ids, `seed ${seed}: a random order ends the same`);
    // light: the flood must not have changed it, beyond what the digging did
    const flooded = w.ids.slice(); w.ids.set(before); G.spreadLight(w); const light = w.light.slice(); w.ids.set(flooded); G.spreadLight(w); assert.deepEqual(w.light, light, `seed ${seed}: flowing water leaves the light alone`);
    G.edit(w, ...path[0], ID.stone); r.dry = settle(w, r); assert.equal(wet(w), 0, `seed ${seed}: the flood dries up once the hole is blocked`);
    for (const p of path) G.edit(w, ...p, dry[w.at(...p)]); settle(w); assert.deepEqual(w.ids, dry, `seed ${seed}: putting the blocks back restores the world`);
  }
  // 3. two hundred random edits near water, made while it is still moving. Half are right beside flowing water
  const shore = []; for (let k = 0; k < w.ids.length; k++) { const x = k % size, y = Math.floor(k / size / size), z = Math.floor(k / size) % size; if (y && w.solid(x, y, z) && G.SIDES.some(([a, b, c]) => w.get(x + a, y + b, z + c) === ID.water)) shore.push([x, y, z]); }
  for (let i = 0; i < 200 && shore.length; i++) {
    const running = []; if (i % 2) for (let k = 0; k < w.ids.length; k++) if ((w.ids[k] & 15) === ID.water && w.ids[k] >> 4) running.push(k);
    const k = running[Math.floor(rnd() * running.length)], near = running.length ? 1 : 3, by = () => Math.floor(rnd() * (2 * near + 1)) - near;
    let [x, y, z] = running.length ? [k % size, Math.floor(k / size / size), Math.floor(k / size) % size] : shore[Math.floor(rnd() * shore.length)]; x += by(); z += by(); y = Math.max(1, y + Math.floor(rnd() * 3) - 1);
    if (x < 0 || z < 0 || x >= size || z >= size) continue;
    G.edit(w, x, y, z, rnd() < 0.7 ? 0 : ID.stone); if (rnd() < 0.5) G.flowWater(w);
  }
  settle(w, r); assert.deepEqual(w.ids, answer(w), `seed ${seed}: after 200 random edits the water is where it should be`); r.edits = wet(w);
  return r;
}
if (!isMainThread) { parentPort.on('message', (seed) => parentPort.postMessage(check(seed))); await new Promise(() => {}); }

{
  const all = [], n = Math.min(6, Math.max(1, availableParallelism() >> 1), count); let next = 1;
  await Promise.all(Array.from({ length: n }, () => new Promise((done, fail) => {
    const worker = new Worker(new URL(import.meta.url), { argv: process.argv.slice(2) }), give = () => { if (next <= count) worker.postMessage(next++); else worker.terminate().then(done); };
    worker.on('error', fail); worker.on('message', (r) => { all.push(r); give(); }); give();
  })));
  assert.equal(all.length, count); const l = all.filter((r) => r.leak), pick = (k) => mid(l.map((r) => r[k])), most = (k) => l.reduce((a, r) => (r[k] > a[k] ? r : a)), T = RULES.water.every;
  console.log(`${count} new worlds: no water moves until something is dug`);
  console.log(`lake into cave: ${l.length} worlds, ${pick('leak')} blocks to dig typical; flood of ${num(pick('flood'))} blocks typical, ${num(most('flood').flood)} at most (seed ${most('flood').seed})`);
  console.log(`time to settle: ${(pick('fill') * T).toFixed(1)} s typical, ${(most('fill').fill * T).toFixed(1)} s at most; to dry up: ${(pick('dry') * T).toFixed(1)} s typical, ${(most('dry').dry * T).toFixed(1)} s at most`);
  console.log(`one move: ${num(most('most').most)} blocks changed at most, ${most('slow').slow.toFixed(2)} ms at most`);
  console.log(`all floods match the direct answer and a random order, leave the light alone, and dry up completely`);
  console.log(`200 random edits per world while the water moves: every world still matches the direct answer`);
}

// A small test basin: stone floor, walls, room to walk.
const box = (w, d, h, build) => { const a = new G.World(w, h, d); for (let x = 0; x < w; x++) for (let z = 0; z < d; z++) { a.set(x, 0, z, ID.stone); a.set(x, 1, z, ID.stone); } build?.(a); a.start = [1, 2, 1]; return G.ready(a); };
const still = { x: 0, z: 0, jump: false, up: false, down: false };
{ // dig out the ground under a stream: it falls there, and everything further along dries up
  const w = box(14, 3, 8, (a) => { for (let x = 0; x < 14; x++) for (const z of [0, 2]) a.set(x, 2, z, ID.stone); a.set(0, 2, 1, ID.water); }); w.wake.add(w.at(1, 2, 1)); settle(w);
  G.edit(w, 3, 1, 1, 0); settle(w); const row = Array.from({ length: 9 }, (_, x) => G.strength(w.raw(x, 2, 1))); assert.deepEqual(row, [8, 7, 6, 5, 0, 0, 0, 0, 0]); assert.deepEqual(w.ids, answer(w));
  G.edit(w, 3, 1, 1, ID.stone); settle(w); assert.equal(G.strength(w.raw(7, 2, 1)), 1); console.log('digging under a stream cuts it off there; filling the hole brings it back');
}
{ // the slime in a stream: depth, drift, and walking against it
  const w = box(14, 3, 8, (a) => { for (let x = 0; x < 14; x++) for (const z of [0, 2]) for (let y = 2; y < 5; y++) a.set(x, y, z, ID.stone); a.set(0, 2, 1, ID.water); }); w.wake.add(w.at(1, 2, 1)); settle(w);
  const row = Array.from({ length: 14 }, (_, x) => G.strength(w.raw(x, 2, 1))); assert.deepEqual(row, [8, 7, 6, 5, 4, 3, 2, 1, 0, 0, 0, 0, 0, 0]); console.log(`a stream on flat ground: ${row.join(' ')}`);
  const s = G.newSlime([4, 2, 1]); for (let i = 0; i < 90; i++) G.stepSlime(w, s, still); assert.ok(s.pos[0] > 5.5, 'the stream carries the slime'); const drift = s.pos[0] - 4;
  const up = G.newSlime([6, 2, 1]); for (let i = 0; i < 240; i++) G.stepSlime(w, up, { ...still, x: -1 }); assert.ok(up.pos[0] < 1, 'the slime can walk up a stream'); console.log(`drift in 1.5 s with no keys: ${drift.toFixed(2)} m; walking upstream works`);
}
{ // a waterfall can be climbed, and pulls down when nothing is pressed
  const w = box(3, 3, 14, (a) => { for (let y = 2; y < 12; y++) for (let x = 0; x < 3; x++) for (let z = 0; z < 3; z++) if (x !== 1 || z !== 1) a.set(x, y, z, ID.stone); a.set(1, 11, 1, ID.water); }); w.wake.add(w.at(1, 10, 1)); settle(w);
  const s = G.newSlime([1, 6, 1]); for (let i = 0; i < 60; i++) G.stepSlime(w, s, still); assert.ok(s.pos[1] < 5.8, 'sinks'); const low = s.pos[1]; let t = 0; while (s.pos[1] < 11 && t < 3000) { G.stepSlime(w, s, { ...still, up: true }); t++; } assert.ok(s.pos[1] >= 11, 'climbs');
  console.log(`waterfall: sinks ${(6 - low).toFixed(2)} m in 1 s, climbs ${(11 - low).toFixed(1)} m in ${(t / 60).toFixed(1)} s`);
}
{ // dig straight down to the layer that never breaks, then dig and climb a staircase back out
  const w = G.makeWorld(4), s = G.newSlime(w.start), hits = new Map(), top = s.pos[1]; let hitsDown = 0, r;
  const rest = () => { for (let i = 0; i < 60; i++) G.stepSlime(w, s, still); };
  rest(); while ((r = G.attack(w, hits, s, null, true)) && r.need && hitsDown < 500) { hitsDown++; if (r.broke) rest(); }
  assert.equal(r.need, 0, 'the lowest block never breaks'); const deep = top - s.pos[1]; let hitsUp = 0, steps = 0;
  const clear = (x, y, z) => { const eye = [s.pos[0], s.pos[1] + RULES.eye, s.pos[2]]; for (let i = 0; w.solid(x, y, z) && i < 20; i++) { const v = [x - eye[0], y + 0.5 - eye[1], z - eye[2]], n = Math.hypot(...v); const h = G.attack(w, hits, s, v.map((a) => a / n)); assert.ok(h?.need, 'something in the way that never breaks'); hitsUp++; } };
  for (let dir = 0; s.pos[1] < top - 0.01 && steps < 90; steps++, dir++) {
    const [a, b] = [[1, 0], [0, 1], [-1, 0], [0, -1]][dir % 4], x = Math.round(s.pos[0]), y = Math.round(s.pos[1]), z = Math.round(s.pos[2]);
    clear(x, y + 1, z); clear(x, y + 2, z); clear(x + a, y + 1, z + b); clear(x + a, y + 2, z + b);
    if (!w.solid(x + a, y, z + b)) G.edit(w, x + a, y, z + b, ID.dirt); // put one back where the ground is missing
    for (let i = 0; i < 90; i++) { const dx = x + a - s.pos[0], dz = z + b - s.pos[2], d = Math.max(0.25, Math.hypot(dx, dz)); G.stepSlime(w, s, { ...still, x: dx / d, z: dz / d, jump: i === 5 }); }
    assert.equal(Math.round(s.pos[1]), y + 1, 'one step up');
  }
  assert.ok(s.pos[1] >= top - 0.01); console.log(`digging: ${deep} blocks down in ${hitsDown} hits (${(hitsDown * RULES.attack.every).toFixed(0)} s), and back out by a staircase in ${hitsUp} hits`);
}
{ // placing: bridge a gap, build a wall, never inside the slime
  const w = box(12, 3, 8, (a) => { for (let x = 4; x < 9; x++) for (let z = 0; z < 3; z++) { a.set(x, 1, z, 0); a.set(x, 0, z, 0); } }), s = G.newSlime([2, 2, 1]); s.face = Math.PI / 2; let placed = 0;
  for (let i = 0; i < 900 && s.pos[0] < 10; i++) { const p = G.placeAt(w, s); if (p && p[1] === 1) { G.edit(w, ...p, ID.dirt); placed++; } G.stepSlime(w, s, { ...still, x: 0.5 }); }
  assert.ok(s.pos[0] >= 10 && placed === 5, `bridge: ${placed} blocks, reached ${s.pos[0]}`);
  let tries = 0, bad = 0; const rnd = dice(1);
  for (let i = 0; i < 20000; i++) {
    const q = G.newSlime([1 + rnd() * 9, 2 + rnd() * 2, 1 + (rnd() - 0.5) * 0.1]); q.face = rnd() * 7; const v = [rnd() - 0.5, rnd() - 0.5, rnd() - 0.5], n = Math.hypot(...v), p = G.placeAt(w, q, rnd() < 0.5 ? v.map((c) => c / n) : null); if (!p) continue; tries++;
    if (Math.abs(p[0] - q.pos[0]) < 0.94 && Math.abs(p[2] - q.pos[2]) < 0.94 && p[1] < q.pos[1] + 0.79 && p[1] + 1 > q.pos[1] + 0.01) bad++;
  }
  assert.equal(bad, 0); console.log(`placing: a gap of 5 bridged with ${placed} blocks; ${num(tries)} random placements, none inside the slime`);
}
console.log('all checks passed');

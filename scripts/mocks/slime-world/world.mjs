// Generates Slime world maps without a browser, checks them, and counts what they cost to draw.
//
//   node scripts/mocks/slime-world/world.mjs            100 seeds
//   node scripts/mocks/slime-world/world.mjs 500 4      500 seeds, and details for seed 4
//
// Uses the code between the <slime-physics> markers in public/mocks/slime-world.html. Exits non-zero if a check fails.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = (p) => readFile(new URL(`../../../public/mocks/${p}`, import.meta.url), 'utf8');
const src = (await read('slime-world.html')).match(/\/\/ <slime-physics>[^\n]*\n([\s\S]*?)\/\/ <\/slime-physics>/)[1];
const G = new Function(`${src}; return { RULES, SIDES, ID, NAMES, LAND, CHUNK, makeWorld, reach, moves, meshChunk, newSlime, stepSlime };`)();
const models = Object.fromEntries(JSON.parse(await read('data/slime-world.json')).models.map((m) => [m.id, m.tris]));
const { ID, LAND, NAMES } = G, { size, sea } = LAND, count = +(process.argv[2] || 100), shown = +(process.argv[3] || 4);
const num = (n) => Math.round(n).toLocaleString('en');
const mid = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];

// The top of every column of land, and whether the slime can get there and back.
function survey(w) {
  const { go, back } = G.reach(w), out = { land: 0, reached: 0, traps: 0 };
  for (let z = 0; z < size; z++) for (let x = 0; x < size; x++) {
    const h = w.land[z * size + x]; if (!h) continue;
    if (h < sea) { const k = w.at(x, sea - 1, z); if (go[k] && !back[k]) out.traps++; continue; }
    let y = h; if (w.get(x, y, z) === ID.crystal) y++; if (w.solid(x, y, z)) continue; // under a trunk
    const k = w.at(x, y, z); out.land++; if (go[k]) out.reached++; if (go[k] && !back[k]) out.traps++;
  }
  return out;
}

// 1. many seeds
{
  const share = [], time = []; let raised = 0, felled = 0, fixed = 0, traps = 0;
  for (let seed = 1; seed <= count; seed++) {
    const t = performance.now(), w = G.makeWorld(seed); time.push(performance.now() - t);
    const s = survey(w); share.push((100 * s.reached) / s.land); traps += s.traps; raised += w.raised; felled += w.felled; if (w.raised || w.felled) fixed++;
    assert.ok(w.start, `seed ${seed} has a start`); assert.equal(w.crystals.length, LAND.crystals, `seed ${seed} has every crystal`);
    assert.equal(s.traps, 0, `seed ${seed} has ${s.traps} trap cells`);
  }
  console.log(`${count} worlds: land you can reach ${mid(share).toFixed(1)}% typical, ${Math.min(...share).toFixed(1)}% worst; ${mid(time).toFixed(0)} ms typical to make`);
  console.log(`traps: ${fixed} of ${count} worlds had some before the repair (${raised} columns raised, ${felled} trees removed), ${traps} after`);
}

// 2. a bot plays to every crystal with the real physics, following the path the reach check found
{
  let done = 0, jumps = 0, steps = 0, worst = 0; const seeds = Math.min(10, count);
  for (let seed = 1; seed <= seeds; seed++) {
    const w = G.makeWorld(seed), prev = new Map([[w.at(...w.start), null]]), queue = [w.start];
    for (let i = 0; i < queue.length; i++) for (const n of G.moves(w, ...queue[i])) { const k = w.at(...n); if (!prev.has(k)) { prev.set(k, queue[i]); queue.push(n); } }
    for (const [x, y, z] of w.crystals) {
      const next = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [[x + a, y, z + b], [x + a, y - 1, z + b], [x + a, y + 1, z + b]]).flat().find((c) => prev.has(w.at(...c)));
      const path = []; for (let c = next; c; c = prev.get(w.at(...c))) path.unshift(c);
      const s = G.newSlime(w.start); let i = 1, t = 0, stuck = 0;
      while (i < path.length && stuck < 600) {
        const [px, py, pz] = path[i], dx = px - s.pos[0], dz = pz - s.pos[2], d = Math.hypot(dx, dz), climb = py > s.pos[1] + 0.5;
        const up = s.water > 0 && (climb || py > s.pos[1]), jump = !s.water && climb && s.ground;
        if (G.stepSlime(w, s, { x: dx / Math.max(d, 0.25), z: dz / Math.max(d, 0.25), jump, up, down: s.water > 0 && py < s.pos[1] - 0.6 }).jump) jumps++;
        t++; stuck++; if (d < 0.3 && Math.abs(s.pos[1] - py) < 0.75) { i++; stuck = 0; }
      }
      assert.ok(i >= path.length, `seed ${seed}: the bot got stuck on the way to the crystal at ${x},${y},${z}, at ${s.pos.map((n) => n.toFixed(2))} heading for ${path[i]}`);
      done++; steps += t; worst = Math.max(worst, t);
    }
  }
  console.log(`bot: reached ${done} of ${seeds * LAND.crystals} crystals in ${seeds} worlds, ${num(jumps)} jumps, ${num(steps / 3600)} minutes of play, longest trip ${num(worst / 60)} s`);
}

// 3. what one world costs to draw
{
  const w = G.makeWorld(shown), chunks = size / G.CHUNK; let blocks = 0, drawn = 0, detailed = 0, all = 0, faces = 0, merged = 0, ms = [];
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
  console.log(`seed ${shown}: ${num(blocks)} blocks, ${w.trees} trees, ${num(w.land.filter((h) => h && h < sea).length)} columns of water, highest ground ${Math.max(...w.land)}`);
  console.log(`triangles: every block as a model ${num(all)}; buried blocks skipped ${num(detailed)} (${num(drawn)} blocks); visible faces ${num(faces)}; merged ${num(merged)}`);
  console.log(`meshing one chunk: ${mid(ms).toFixed(2)} ms typical, ${Math.max(...ms.slice(chunks * chunks)).toFixed(2)} ms worst after warm-up`);
}
console.log('all checks passed');

// Runs the Slime world physics without a browser, checks it, and measures what the slime can do.
//
//   node scripts/mocks/slime-world/physics.mjs
//
// The code under test is the block between the <slime-physics> markers in public/mocks/slime-world.html,
// so there is one copy of the rules. Exits non-zero if a check fails.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const html = await readFile(new URL('../../../public/mocks/slime-world.html', import.meta.url), 'utf8');
const src = html.match(/\/\/ <slime-physics>[^\n]*\n([\s\S]*?)\/\/ <\/slime-physics>/)[1];
const G = new Function(`${src}; return { RULES, GRAVITY, JUMP, TREE, ID, worldFrom, courseWorld, newSlime, stepSlime, attack, depth };`)();
const { RULES, GRAVITY, JUMP } = G;
// The tests build around x = 0, but a world's blocks count from 0 up, so everything is shifted by S.
const S = 20;
const grid = (blocks) => G.worldFrom(blocks.map((b) => ({ ...b, x: b.x + S, z: b.z + S })));
const floor = (x0, x1, y = 0) => { const out = []; for (let x = x0; x <= x1; x++) for (let z = -2; z <= 2; z++) out.push({ id: 'stone', x, y, z }); return out; };
const still = { x: 0, z: 0, jump: false }, east = { x: 1, z: 0, jump: false };
const settle = (at, s) => { for (let i = 0; i < 30; i++) G.stepSlime(at, s, still); return s; };
const start = (at, x, y = 1) => settle(at, G.newSlime([x + S, y, S]));

console.log(`gravity ${GRAVITY.toFixed(2)} m/s2, take-off ${JUMP.toFixed(2)} m/s`);

// 1. a flat running jump
{
  const at = grid(floor(-5, 60)), s = start(at, 0); let jump;
  for (let i = 0; i < 60; i++) G.stepSlime(at, s, east);
  G.stepSlime(at, s, { ...east, jump: true }); let n = 1;
  while (!jump) { jump = G.stepSlime(at, s, east).jumped; n++; }
  console.log(`running jump: ${jump.up.toFixed(3)} m up, ${jump.along.toFixed(3)} m along, ${n} steps (${(n / 60).toFixed(2)} s)`);
}

// 2. the same jump if each screen frame were one step, against the fixed step
for (const fps of [20, 30, 60, 120, 144, 240]) {
  const at = grid(floor(-5, 60)), s = start(at, 0); let jump = null;
  G.stepSlime(at, s, { ...still, jump: true }, 1 / fps);
  while (!jump) jump = G.stepSlime(at, s, still, 1 / fps).jumped;
  console.log(`one step per frame at ${String(fps).padStart(3)} fps: ${jump.up.toFixed(3)} m up`);
}

// 3. steps up
for (const h of [1, 2]) {
  const at = grid([...floor(-5, 20), ...Array.from({ length: h }, (_, i) => floor(4, 20, i + 1)).flat()]), s = start(at, 0); let up = false;
  for (let i = 0; i < 240; i++) { G.stepSlime(at, s, { ...east, jump: s.ground && s.pos[0] > 2 + S }); if (s.ground && s.pos[1] >= h + 1) up = true; }
  console.log(`step of ${h}: ${up ? 'climbs' : 'cannot climb'}`); assert.equal(up, h === 1);
}

// 4. gaps: how much of the run-up is a good place to press jump, with and without the grace period
const crosses = (gap, pressAt) => {
  const at = grid([...floor(-12, 0), ...floor(gap + 1, gap + 12)]), s = start(at, -8); let pressed = false;
  for (let i = 0; i < 400; i++) {
    const jump = !pressed && s.pos[0] >= pressAt + S; if (jump) pressed = true;
    if (G.stepSlime(at, s, { ...east, jump }).fell) return false;
    if (s.ground && s.pos[0] > S + gap + 0.5 - RULES.half) return true;
  }
  return false;
};
const grace = RULES.coyote;
for (const coyote of [0, grace]) {
  RULES.coyote = coyote || 1e-9;
  for (let gap = 1; gap <= 5; gap++) {
    const good = []; for (let x = -5; x < 1.6; x += 0.005) if (crosses(gap, x)) good.push(x);
    const len = good.length * 0.005;
    console.log(`gap of ${gap}, grace ${coyote} s: ${good.length ? `press window ${len.toFixed(2)} m, ${Math.round((len / RULES.speed) * 1000)} ms` : 'cannot cross'}`);
  }
}
RULES.coyote = grace;

// 5. falling at full speed onto a one-block floor: caught with the fixed step, missed with one long step
{
  const at = grid(floor(-2, 2)), lands = (dt) => { const s = G.newSlime([S, 60, S]); s.vel[1] = -RULES.maxFall; for (let t = 0; t < 6; t += dt) { const e = G.stepSlime(at, s, still, dt); if (e.fell) return false; if (s.ground) return true; } return false; };
  assert.ok(lands(RULES.step));
  for (const ms of [16.7, 33, 50, 100, 150, 250]) {
    let miss = 0; for (let k = 0; k < 200; k++) { const s = G.newSlime([S, 40 + k / 40, S]); s.vel[1] = -RULES.maxFall; let ok = false; for (let i = 0; i < 2000; i++) { const e = G.stepSlime(at, s, still, ms / 1000); if (e.fell) break; if (s.ground) { ok = Math.abs(s.pos[1] - 1) < 1e-6; break; } } if (!ok) miss++; }
    console.log(`falling at ${RULES.maxFall} m/s in ${ms} ms steps: goes through a 1 m floor ${(miss / 2).toFixed(0)}% of the time`);
  }
}

// 6. a long random walk on the real map never ends up inside a block
{
  const at = G.courseWorld(), s = G.newSlime([7, 2, 7]); let seed = 1, dir = still, worst = 0;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const N = 1_000_000;
  for (let i = 0; i < N; i++) {
    if (i % 20 === 0) { const a = rnd() * Math.PI * 2; dir = { x: Math.sin(a), z: Math.cos(a) }; }
    G.stepSlime(at, s, { ...dir, jump: rnd() < 0.05 });
    const e = 1e-4; for (const x of [-1, 1]) for (const z of [-1, 1]) for (const y of [e, RULES.tall - e]) {
      if (at.solid(Math.round(s.pos[0] + x * (RULES.half - e)), Math.floor(s.pos[1] + y), Math.round(s.pos[2] + z * (RULES.half - e)))) worst++;
    }
  }
  console.log(`${N.toLocaleString('en')} random steps (${(N / 3600).toFixed(0)} minutes of play): ${worst} inside a block`); assert.equal(worst, 0);
}

// 7. the tree
{
  const at = G.courseWorld(), s = G.newSlime([10, 2, 4.2]), hits = new Map(); settle(at, s); s.face = Math.PI;
  const count = () => at.ids.reduce((n, id) => n + (G.TREE[id] ? 1 : 0), 0), before = count(); let n = 0, r;
  do { r = G.attack(at, hits, s); n++; assert.ok(r, 'the trunk is in reach'); } while (!r.broke);
  console.log(`tree: ${n} hits, trunk block gone, ${r.falling.length} more fall, ${before - count()} of ${before} tree blocks removed`);
  assert.equal(n, 3); assert.ok(count() > 0, 'the other tree still stands');
  s.face = 0; assert.equal(G.attack(at, hits, s), null, 'the ground cannot be broken');
  // wherever a trunk stops the slime, an attack from there reaches it
  for (let x = 9.1; x <= 10.9; x += 0.05) {
    const a = G.courseWorld(), q = settle(a, G.newSlime([x, 2, 5])); for (let i = 0; i < 60; i++) G.stepSlime(a, q, { x: 0, z: -1, jump: false });
    if (q.pos[2] > 3.9) assert.equal(G.attack(a, new Map(), q)?.block.id, G.ID.log, `blocked at x ${x.toFixed(2)} but the attack misses`);
  }
}
// 7b. hitting the second log at the top of each jump leaves the bottom one standing
{
  const at = G.courseWorld(), s = settle(at, G.newSlime([10, 2, 4])), hits = new Map(); let r = null, jumps = 0;
  while (!r?.broke && jumps < 10) {
    G.stepSlime(at, s, { ...still, jump: true }); jumps++;
    while (s.vel[1] > 0) G.stepSlime(at, s, still);
    r = G.attack(at, hits, s); settle(at, s); settle(at, s);
  }
  console.log(`second log: ${jumps} jumps, ${r.falling.length} blocks fall, bottom log ${at.solid(10, 2, 3) ? 'stands' : 'gone'}`);
  assert.ok(at.solid(10, 2, 3) && !at.solid(10, 3, 3) && r.falling.length === 24);
}
// 8. water: float, dive, come back up, climb out
{
  const pool = []; for (let x = 0; x <= 12; x++) for (let z = 0; z <= 8; z++) for (let y = 0; y <= 5; y++) pool.push({ id: x > 0 && x < 12 && z > 0 && z < 8 && y > 0 ? 'water' : 'stone', x, y, z });
  const at = G.worldFrom(pool), s = G.newSlime([6, 9, 4]); let t = 0, low = 9;
  const run = (n, input) => { for (let i = 0; i < n; i++) { G.stepSlime(at, s, { x: 0, z: 0, jump: false, ...input }); low = Math.min(low, s.pos[1]); } };
  run(600); const float = s.pos[1]; console.log(`water: a 3 m drop goes ${(5.88 - low).toFixed(2)} m under, then floats ${(s.water * 100).toFixed(0)}% under`);
  assert.ok(Math.abs(s.water - 1 / RULES.water.lift) < 0.02);
  while (s.pos[1] > 1.001 && t < 600) { run(1, { down: true }); t++; } console.log(`water: dives ${(float - 1).toFixed(1)} m to the bottom in ${(t / 60).toFixed(1)} s`); assert.ok(t < 600);
  t = 0; while (s.water > 0.85 && t < 600) { run(1, { up: true }); t++; } console.log(`water: back at the surface in ${(t / 60).toFixed(1)} s`); assert.ok(t < 600);
  t = 0; while (!(s.ground && !s.water) && t < 900) { run(1, { x: 1, up: true }); t++; } console.log(`water: swims 5 m and climbs out in ${(t / 60).toFixed(1)} s`); assert.ok(t < 900 && s.pos[1] === 6);
}
console.log('all checks passed');

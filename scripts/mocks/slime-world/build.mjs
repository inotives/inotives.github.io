// Builds the Slime world models with Sculta.
//
//   node scripts/mocks/slime-world/build.mjs                        uses `sculta` from your PATH
//   SCULTA=/path/to/sculta node scripts/mocks/slime-world/build.mjs
//
// Reads models/*.sculta (with models/_lib.sculta in front of each), and writes one GLB per model
// to public/mocks/data/slime-world/ plus public/mocks/data/slime-world.json: each model's script,
// parts and triangle counts, for the playground page. Nothing is written if any model fails.
import { execFileSync } from 'node:child_process';
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const VERSION = '0.4.7'; // Sculta changes quickly: pin it, and move it on purpose
const sculta = process.env.SCULTA || 'sculta';
const models = fileURLToPath(new URL('models/', import.meta.url));
const data = fileURLToPath(new URL('../../../public/mocks/data/', import.meta.url));

const found = execFileSync(sculta, ['--version'], { encoding: 'utf8' }).trim();
if (found !== `sculta ${VERSION}`) throw new Error(`expected sculta ${VERSION}, found "${found}"`);

const lib = await readFile(join(models, '_lib.sculta'), 'utf8');
const files = (await readdir(models)).filter((f) => f.endsWith('.sculta') && !f.startsWith('_')).sort();
const tmp = await mkdtemp(join(tmpdir(), 'slime-world-'));
const out = [];
try {
  for (const f of files) {
    const id = f.replace('.sculta', '');
    const source = await readFile(join(models, f), 'utf8');
    const glb = join(tmp, `${id}.glb`);
    // Strict mode is the default: a leaky or inside-out mesh exits non-zero and stops the build.
    let report;
    try {
      report = JSON.parse(execFileSync(sculta, ['eval', '--scene', '--json', '--out', glb, '-'], { input: lib + source, encoding: 'utf8', stdio: 'pipe' }));
    } catch (err) {
      throw new Error(`${f} failed, nothing written. Line numbers count from the top of _lib.sculta (${lib.split('\n').length - 1} lines).\n${err.stdout || ''}${err.stderr || ''}`);
    }
    const parts = Object.entries(report.parts).map(([name, p]) => ({ name, tris: p.tris, size: p.size.map((v) => +v.toFixed(2)) }));
    const bytes = await readFile(glb);
    out.push({ id, tris: parts.reduce((n, p) => n + p.tris, 0), bytes: bytes.length, parts, source: source.trim(), glb: bytes });
    console.log(`ok ${id.padEnd(8)} ${String(parts.length).padStart(2)} parts ${String(out.at(-1).tris).padStart(5)} triangles ${String(bytes.length).padStart(6)} bytes`);
  }
  await mkdir(join(data, 'slime-world'), { recursive: true });
  for (const m of out) await writeFile(join(data, 'slime-world', `${m.id}.glb`), m.glb);
  await writeFile(join(data, 'slime-world.json'), JSON.stringify({ sculta: VERSION, lib: lib.trim(), models: out.map(({ glb, ...m }) => m) }, null, 1) + '\n');
} finally {
  await rm(tmp, { recursive: true, force: true });
}

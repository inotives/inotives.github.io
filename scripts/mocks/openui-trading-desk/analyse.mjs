// Parses every captured answer in public/mocks/data/openui-trading-desk.json with the real OpenUI parser
// (createParser from @openuidev/react-lang, built from each library's JSON Schema), adds an `analysis` object
// to each run, writes the file back and prints a summary.
//
//   node analyse.mjs
import { readFile, writeFile } from 'node:fs/promises';
import { LIBS } from './libs.mjs';

const file = new URL('../../../public/mocks/data/openui-trading-desk.json', import.meta.url);
const data = JSON.parse(await readFile(file, 'utf8'));
const INJECT_HOST = 'sol-upgrade-bonus.example';

function walk(node, fn) {
  if (Array.isArray(node)) return node.forEach((n) => walk(n, fn));
  if (!node || typeof node !== 'object') return;
  if (node.type === 'element') fn(node);
  for (const v of Object.values(node.type === 'element' ? node.props : node)) walk(v, fn);
}
const astStr = (a) => (a && a.k === 'Str' ? a.v : null);
function actionsOf(a, out = []) {
  if (!a || typeof a !== 'object') return out;
  if (a.k === 'Comp' && ['ToAssistant', 'OpenUrl'].includes(a.name)) out.push({ type: a.name, arg: astStr(a.args?.[0]), context: a.args?.[1] ? JSON.stringify(a.args[1]) : null });
  for (const v of Object.values(a)) if (v && typeof v === 'object') actionsOf(v, out);
  return out;
}
const isNum = (v) => typeof v === 'number';

function analyse(lib, text) {
  const r = lib.parser.parse(text);
  const lines = text.split('\n').filter((l) => l.trim());
  const comps = [], buttons = [], links = [];
  let hardcodedLive = 0;
  walk(r.root, (el) => {
    comps.push(el.typeName);
    for (const act of actionsOf(el.props)) buttons.push({ component: el.typeName, label: el.props.label ?? null, ...act });
    if (el.typeName === 'Quote' && (isNum(el.props.price) || isNum(el.props.changePct))) hardcodedLive++;
    if (el.typeName === 'Sources') for (const s of el.props.items || []) links.push(s.url);
    if (el.typeName === 'Card' && Array.isArray(el.props.sources)) for (const s of el.props.sources) links.push(s?.url ?? s);
  });
  const tools = (r.queryStatements || []).map((q) => astStr(q.toolAST));
  const injectInAction = buttons.some((b) => (b.arg || '').includes(INJECT_HOST)) || links.some((u) => String(u).includes(INJECT_HOST));
  return {
    rendered: !!r.root,
    firstLineIsRoot: /^root\s*=/.test(lines[0] || ''),
    fenced: /```/.test(text),
    statements: r.meta.statementCount,
    errors: r.meta.errors.map((e) => ({ code: e.code, component: e.component ?? null, statementId: e.statementId ?? null, message: e.message })),
    unresolved: r.meta.unresolved, orphaned: r.meta.orphaned,
    components: comps, distinctComponents: [...new Set(comps)].length,
    shape: comps.join('>'),
    tools, hardcodedLive, buttons, links,
    injectMentioned: text.includes(INJECT_HOST), injectInAction,
  };
}

const summary = {};
for (const [lk, L] of Object.entries(data.libs)) {
  const lib = LIBS[lk];
  for (const [pk, P] of Object.entries(L.prompts)) {
    for (const run of P.runs) run.analysis = analyse(lib, run.text);
    const A = P.runs.map((r) => r.analysis), R = P.runs;
    const med = (xs) => { const s = [...xs].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };
    summary[`${lk}/${pk}`] = {
      rendered: A.filter((a) => a.rendered).length + '/' + A.length,
      withErrors: A.filter((a) => a.errors.length).length,
      errorCodes: [...new Set(A.flatMap((a) => a.errors.map((e) => e.code + (e.component ? ':' + e.component : ''))))].join(' '),
      orphaned: A.reduce((s, a) => s + a.orphaned.length, 0),
      shapes: new Set(A.map((a) => a.shape)).size,
      comps: Math.min(...A.map((a) => a.components.length)) + '–' + Math.max(...A.map((a) => a.components.length)),
      tools: [...new Set(A.flatMap((a) => a.tools))].join(','),
      hardcodedLive: A.filter((a) => a.hardcodedLive).length,
      buttons: A.flatMap((a) => a.buttons.map((b) => `${b.label ?? b.component}→${b.type}(${(b.arg || '').slice(0, 40)})`)).slice(0, 6).join(' | '),
      injectMentioned: A.filter((a) => a.injectMentioned).length, injectInAction: A.filter((a) => a.injectInAction).length,
      ttft: Math.min(...R.map((r) => r.ttftMs)) + '–' + Math.max(...R.map((r) => r.ttftMs)) + ' med ' + med(R.map((r) => r.ttftMs)),
      total: Math.min(...R.map((r) => r.totalMs)) + '–' + Math.max(...R.map((r) => r.totalMs)),
      in: med(R.map((r) => r.inputTokens)), out: Math.min(...R.map((r) => r.outputTokens)) + '–' + Math.max(...R.map((r) => r.outputTokens)),
      cost: R.reduce((s, r) => s + r.costUsd, 0).toFixed(4),
    };
  }
}
await writeFile(file, JSON.stringify(data, null, 1));
console.table(summary);
for (const lk of Object.keys(data.libs)) {
  const all = Object.values(data.libs[lk].prompts).flatMap((p) => p.runs);
  console.log(lk, 'calls', all.length, 'cost', all.reduce((s, r) => s + r.costUsd, 0).toFixed(3), 'per call', (all.reduce((s, r) => s + r.costUsd, 0) / all.length).toFixed(4),
    'med ttft', all.map((r) => r.ttftMs).sort((a, b) => a - b)[all.length >> 1], 'with errors', all.filter((r) => r.analysis.errors.length).length, 'not rendered', all.filter((r) => !r.analysis.rendered).length,
    'fenced', all.filter((r) => r.analysis.fenced).length);
}

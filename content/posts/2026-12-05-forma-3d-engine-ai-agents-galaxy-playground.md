---
title: "Forma: a 3D engine built for AI agents, tested by building a galaxy in the browser"
date: 2026-12-05
tags: [forma, 3d, cad, webassembly, rust, ai-agents, mcp, threejs, playground]
series: game-dev-with-ai
summary: "Forma is a new pure-Rust modelling engine that replaces headless Blender for AI agents: a short pipe language, watertight booleans, a CPU renderer, GLB/STL/3MF export, an MCP server and a ~1 MB WebAssembly build. I loaded that WASM build from npm into a playground page and built the solar system and the Milky Way out of 12 Forma scripts. All 44 parts came out watertight, the 12 scripts evaluate in about 410 ms in total, a failed script rolls back cleanly, and the error and warning text is short enough for an agent to act on. The project is three days old and its Blender benchmarks are its own, so treat those as claims."
---

When an AI agent needs to make a 3D object today, the usual route is headless Blender: write a `bpy` Python script, run a 953 MB desktop app without its window, and hope the vertex indices in the script still point at the right edges. It works, but it's slow, heavy, and easy for a model to get subtly wrong.

[**Forma**](https://github.com/wrong-nebula/forma) is a new attempt at that job. It's a pure-Rust modelling engine with a compact pipe language, built to be driven by agents rather than people. It appeared on GitHub on 2 December 2026 and had about 7,700 stars three days later.

Before writing about it, I wanted to know whether it actually runs where the README says it does, including a plain browser tab. So I built a [playground](/mocks/forma-galaxy.html) where Forma, compiled to WebAssembly, builds the solar system and the Milky Way out of 12 short scripts. You can edit any of them and run them again.

Short version:

1. **The browser build works as advertised.** One `fetch` of the WASM file from npm via jsDelivr, no server, no build step. All 12 bodies evaluate in about 410 ms in total.
2. **Every part came out watertight.** 44 parts, about 85,000 triangles, zero non-manifold edges, using booleans, `arc_tube`, `revolve`, `pipe`, `tube`, `radial`, `array` and instancing.
3. **The feedback loop is built for a model, not a person.** Errors come back as one line with a line number, oversized values get clamped with a warning, and a failed script changes nothing.
4. **I hit two real gotchas.** Two `inst()` calls on the same prototype silently overwrite each other, and the math functions are limited.
5. **The headline numbers are the project's own.** I didn't rerun the Blender comparison. The WASM file is also larger than the README says.

![The Forma Galaxy playground: on the left, a scale strip of every body from the Sun outward, Earth's facts and its highlighted Forma script; on the stage, the Sun with prominences and eight planets on their orbits, Earth's orbit highlighted.](/assets/images/forma-galaxy-solar-system.jpg)

## What Forma is

Forma describes itself as a rewrite of headless Blender for agents. In practice that means four things you can call it from:

- a **CLI** (`forma eval`, `forma render`, `forma draw`, `forma lint`), a native binary of about 1.7 MB
- an **MCP server** with four tools (`eval`, `inspect`, `tx`, `export`) whose schemas the project measures at about 900 tokens
- an **npm package**, [`forma-3d`](https://www.npmjs.com/package/forma-3d), that wraps the WASM build for Node, edge runtimes and browsers
- an offline kit for sandboxes with no network, such as ChatGPT's code VM

The language is **Forma-Pipe**. You chain primitives and operations with `|`:

```text
flange = box(4, 2, 0.4)
  | cut(cyl(0.5, 1))
  | cut(cyl(0.25, 1), at=[(-1.4,-0.5,0), (-1.4,0.5,0), (1.4,-0.5,0), (1.4,0.5,0)])
  | bevel(vertical, 0.1)
  | mat("steel", color=(0.55, 0.68, 0.85), metallic=0.9, roughness=0.25)
```

The design choices that matter for agents:

- **Semantic selectors instead of indices.** `bevel(vertical, …)`, `top_rim`, `outer_rim`, `sides`. The model never has to know that edge 417 is the top rim.
- **Strict, watertight-by-default geometry.** Booleans, bevels, `shell`, Catmull-Clark `subsurf`, `loft`, `sweep`, `thread`, `text3d` and linear and radial patterns all aim to keep the mesh closed. Every eval reports watertightness, genus, volume and bounding box.
- **Transactions.** A script either applies completely or not at all, and the `tx` tool can snapshot and roll back.
- **Text feedback instead of screenshots.** Each eval returns a compact text summary meant for the model to read. When it does need to look, there's a built-in CPU renderer (four views in one PNG) and a dimensioned SVG blueprint.
- **Real file formats.** It exports `.glb`, `.stl`, `.3mf`, `.obj`, faceted `.step` and `.svg`, and imports `.glb`, `.obj` and `.stl`. Units such as `units("mm")` carry into 3MF and STEP.
- **A small spec.** The whole language reference an agent reads is 1,424 characters in the 0.4.5 build. There's also a GBNF grammar for constrained decoding with local models.

The [roadmap](https://github.com/wrong-nebula/forma/blob/main/ROADMAP.md) adds an opt-in 3D-printing crate (printer profiles, DFM checks) that already exists, plus planned Unreal Engine export. Rigging, animation and a PBR renderer are deliberately left out of the core.

The project's own benchmark claims are bold: about 77 to 89 times faster than headless Blender on cold start and export, 3.49 times fewer completion tokens across 12 models from 9 labs, and a Pass@3 of 95.5% against 79.1% for `bpy` on exact-dimension tasks. They say results were checked with `trimesh` and `scipy`. I haven't reproduced any of this. The repo is three days old and the star count rose faster than independent testing could, so for now these are claims to watch.

## The playground

The [Forma Galaxy](/mocks/forma-galaxy.html) mock loads `forma-3d@0.4.5` from jsDelivr: the browser loader (`lib/edge.mjs`) and the WASM file. Each body in the scene is one Forma-Pipe script. The page:

1. creates a Forma session and evaluates the script in strict mode
2. exports the session's parts as one GLB
3. hands the GLB to Three.js's `GLTFLoader`

```js
import { loadForma } from "https://cdn.jsdelivr.net/npm/forma-3d@0.4.5/lib/edge.mjs";

const engine = await loadForma(fetch("https://cdn.jsdelivr.net/npm/forma-3d@0.4.5/wasm/forma.wasm"));
const session = engine.createSession();
const obs = session.eval(script, { strict: true });   // throws on errors, returns checks
const glb = session.exportSceneBytes("glb");           // every named part, materials included
new GLTFLoader().parse(glb.buffer, "", (gltf) => scene.add(gltf.scene));
```

Three.js only does the parts Forma doesn't: it places and orbits the bodies, spins them, lights them, and adds the Sun's glow, a thin atmosphere rim on four planets, and the particle stars. Everything solid comes from Forma.

Each script is between 4 and 17 lines, and each leans on a different part of the language:

| Body | What the script shows | Lines |
|---|---|---:|
| Sun | One `arc_tube()` rotated into three prominences with `add()`; sunspots are a thin shell `intersect()`-ed with small spheres | 10 |
| Mercury, Moon | Two `cut()` calls with several `at=` placements each carve the craters; the Moon's dark maria are another intersected shell | 4–6 |
| Venus | A rocky sphere under a translucent haze shell (`alpha=0.82`) and two cloud streaks | 5 |
| Earth | Continents, ice caps and clouds are the same trick three times: a slightly larger shell, intersected with blobs or slabs | 17 |
| Mars | Olympus Mons is a `cone` joined with `add()`; Valles Marineris is a torus arc `cut()` into the surface | 8 |
| Jupiter | Four belts from one intersect with four stacked slabs, a pale equator, and the Great Red Spot | 10 |
| Saturn, Uranus | Rings are `pipe()` tubes tilted 27° and 98°; Saturn's Encke Gap is a `cut()` | 4–7 |
| Deep-space probe | A 10-sided bus, a `revolve()` dish, a gold record, three RTGs from `radial()` and `array()`, and two `tube()` booms | 12 |
| Milky Way | Bulge, bar and two spiral arms as list comprehensions feeding `inst()` | 9 |

Here's Saturn in full (materials trimmed). The C, B and A rings are three tubes, the Cassini Division is simply the space between B and A, and the Encke Gap is one more tube cut out of A:

```text
saturn = sphere(1.9) | subsurf(1) | scale(1, 1, 0.9) | mat("gas", color=(0.88, 0.78, 0.56))
band = sphere(1.91) | subsurf(1) | scale(1, 1, 0.9) | intersect(box(5, 5, 0.3) | move(0, 0, 0.55))
ring_c = pipe(2.55, 2.25, 0.02, segs=128) | rot(27, 0, 0) | mat("ring_c", …)
ring_b = pipe(3.45, 2.6, 0.03, segs=128) | rot(27, 0, 0) | mat("ring_b", …)
ring_a = pipe(4.3, 3.65, 0.03, segs=128) | cut(pipe(4.08, 4.03, 0.2, segs=128)) | rot(27, 0, 0)
```

Scroll out past Neptune and the solar system fades into a point on a spiral arm. The galaxy is the most interesting script, because the arms are data:

```text
arm_1 = inst(_star, at=[((1.2 + 0.11 * i) * cos(0.11 * i), (1.2 + 0.11 * i) * sin(0.11 * i), 0) for i in range(90)], name="arm_a")
```

Forma produces 180 arm points as instances of one small sphere. The page reads their positions out of the GLB and scatters about 50,000 Three.js particles around them. If you change `0.11` to `0.08` in the editor and press Run, Forma rebuilds the arms in about 12 ms and the whole galaxy re-forms around the new spiral.

![The Milky Way view: a two-armed spiral of particle stars around a warm central bulge, with Forma's blue arm points visible and a cyan marker for the Sun between the arms.](/assets/images/forma-galaxy-milky-way.jpg)

The panel starts with a scale strip of every body from the Sun outward, sized by how big each one is on stage. Pick one and you get its real figures, then three tabs:

- **Script:** the Forma-Pipe source with line numbers and highlighting. Press Run script (or ⌘/Ctrl + Enter) to rebuild that body. If Forma rejects the script, the failing line is marked in red.
- **Checks:** eval and export time, triangles, a per-part table (watertight, genus, volume), and **the exact text an agent would read back**.
- **Output:** Forma's own 4-view render, its blueprint, and downloads as GLB, STL and 3MF.

The **Agent spec** button shows the full language reference that an agent gets.

![Saturn up close with the Checks tab open: eval 54.4 ms, 8,572 triangles, five parts all watertight, ring_a with genus 2 after the Encke Gap cut, and the start of Forma's text observation.](/assets/images/forma-galaxy-saturn-checks.jpg)

## What the test showed

I timed every script in Node 26 on an Apple M5, using the same 0.4.5 WASM file from jsDelivr, and took the median of five runs:

| Body | Parts | Triangles | Eval (ms) | GLB export (ms) | GLB size | 4-view PNG (ms) |
|---|---:|---:|---:|---:|---:|---:|
| Sun | 3 | 7,164 | 22.7 | 6.0 | 136 KB | 12.6 |
| Mercury | 1 | 6,672 | 93.2 | 6.5 | 128 KB | 14.2 |
| Venus | 4 | 8,922 | 14.8 | 7.0 | 167 KB | 16.9 |
| Earth | 4 | 11,406 | 60.4 | 10.1 | 226 KB | 17.4 |
| Moon | 2 | 7,620 | 82.7 | 7.2 | 148 KB | 15.3 |
| Mars | 3 | 5,900 | 26.5 | 5.5 | 114 KB | 13.4 |
| Jupiter | 4 | 6,956 | 20.1 | 5.6 | 141 KB | 15.6 |
| Saturn | 5 | 8,572 | 23.3 | 6.6 | 206 KB | 12.0 |
| Uranus | 3 | 8,190 | 19.7 | 6.5 | 184 KB | 11.3 |
| Neptune | 4 | 6,396 | 9.2 | 5.1 | 120 KB | 13.0 |
| Probe | 8 | 1,828 | 33.5 | 1.9 | 57 KB | 4.0 |
| Milky Way | 3 + 180 instances | 5,052 | 6.9 | 5.5 | 127 KB | 111.3 |

What I take from it:

**Speed is a non-issue at this size.** All 12 scripts evaluate in 413 ms combined. In Chrome the page builds everything in roughly 400 to 470 ms. Loading the engine took about 0.3 s from a cold cache (mostly the download) and 10 to 45 ms once it was cached. The 4-view PNG renders in 4 to 17 ms with no GPU. The galaxy's 111 ms is the cost of drawing 180 instances on the CPU.

**Booleans dominate the cost.** The slow scripts are the ones with sphere-against-sphere booleans: Mercury's six craters (93 ms), the Moon's five craters plus maria (83 ms) and Earth's two blob intersects (60 ms). My first Mercury had nine craters and took 229 ms, so I cut it to six. Scripts made of primitives, transforms and thin-slab intersects cost 7 to 27 ms.

**Every part was watertight.** That's 44 parts, all with zero boundary edges and zero non-manifold edges. The genus was right too: 0 for the spheres, 1 for each ring tube, and 2 for Saturn's A ring once the Encke Gap splits it into two rings. That's the property that makes the STL and 3MF downloads printable without repair, and it's what Forma most wants to promise.

**The feedback is designed to be read by a model.** This is the part I liked most. Here's what comes back after building Saturn:

```text
OK [47.31ms] parts=5
- band: V=256 F=508 WT=ok NM=0 B=0 g=0 vol=3.005 …
- ring_a: V=1024 F=2048 WT=ok NM=0 B=0 g=2 vol=0.449 …
- ring_b: V=512 F=512 WT=ok NM=0 B=0 g=1 vol=0.484 …
- ring_c: V=512 F=512 WT=ok NM=0 B=0 g=1 vol=0.090 …
- saturn: V=1986 F=1984 WT=ok NM=0 B=0 g=0 vol=25.143 …
diff: +band (vol=3.005); +ring_a (vol=0.449); +ring_b (vol=0.484); +ring_c (vol=0.090); +saturn (vol=25.143)
```

That's about 900 characters (bounding boxes and tags trimmed here) instead of a screenshot, and it says exactly what an agent needs to check: closed or not, how many shells, how big. Mistakes get the same treatment:

- A typo in a selector, `bevel(top_rimm, 0.1)` on line 4, fails the whole script with `line 4: unknown identifier 'top_rimm'`. The playground marks line 4 and keeps the last good build on screen.
- A bevel wider than the part, `bevel(all, 5)` on a 1 m cube, succeeds but clamps it, with a warning: `bevel: width=5 clamped to 0.3500 to fit edge geometry`.
- A script that cuts a part on line 1 and fails on line 2 changes nothing. The part's volume was still exactly 8 afterwards. The transaction promise holds.

**The CPU render is good enough to check your work.** It isn't pretty, but four flat-shaded views are what you need to confirm that a ring is tilted the right way or a crater is on the right side.

![Forma's own 4-view studio render of the Jupiter script: front, right, top and isometric views showing four darker belts, a pale equator and the red spot.](/assets/images/forma-render-jupiter.png)

## Gotchas I hit

- **Two `inst()` calls on the same prototype overwrite each other, silently.** My first galaxy had both arms built from `_star`. The scene ended up with one arm. A minimal test confirms it: two `inst()` calls of two points each report `instances: 2`, not 4, with no warning. The fix is to give each set its own `name=`.
- **Instances don't show up as parts.** The `parts` object lists 3 parts for the galaxy. The 180 instances only appear in a separate `instances:` line of the text. That's fine once you know it, but a script that only counts parts will undercount.
- **The math is basic.** You get `sin`, `cos`, `sqrt`, `atan2` and the like, but no `exp` or `log`, so I wrote the arms as Archimedean spirals instead of logarithmic ones.
- **The WASM file is bigger than the README says.** The README claims about 0.8 to 0.99 MB. The 0.4.5 file on npm is 1.03 MB. That's still small, but the figure in the README is behind.
- **Z-up in, Y-up out.** Forma is Z-up and its GLB is glTF Y-up, so `rot(27, 0, 0)` tilts around a different axis than you might expect once the mesh is in Three.js. Spinning a tilted ring around the scene's Y axis makes it wobble. I left Saturn and Uranus unspun.
- **It's GPL-3.0.** Loading it from npm at runtime, as the playground does, keeps it out of this site's repo. If you bundle it into a product, read the licence first.

## Is it worth using?

**For agents that need to produce real geometry, yes, it's worth trying now.** The browser build works, it's fast, and the design is right for a model in a loop: a small spec, semantic selectors, strict watertight output, transactional evals, and short text feedback. I wrote 12 scripts totalling 7,191 characters and got a whole scene of valid, printable meshes. The errors I hit were the kind an agent can fix from the message alone.

**It isn't a Blender replacement for people.** There's no UI, no rigging or animation, and the STEP export is faceted, not true curved surfaces. That's on purpose. It's a kernel for agents, not a modelling app.

**Hold off on the benchmark numbers.** A three-day-old repo with 7,700 stars and a 12-model comparison table deserves an independent rerun before anyone quotes "3.49 times fewer tokens" in a decision. The next thing I want to test is the MCP server: hand Claude the four tools and the spec, ask for something with exact dimensions, and count turns and tokens against a `bpy` baseline.

## References

- Forma on GitHub: [wrong-nebula/forma](https://github.com/wrong-nebula/forma), plus its [ROADMAP.md](https://github.com/wrong-nebula/forma/blob/main/ROADMAP.md), [SKILL.md](https://github.com/wrong-nebula/forma/blob/main/SKILL.md) and [llms.txt](https://github.com/wrong-nebula/forma/blob/main/llms.txt)
- Forma docs: [Embed forma-3d in JS, edge and browsers](https://github.com/wrong-nebula/forma/blob/main/docs/how-to/embed-wasm-js.md) and [Connect AI agents (MCP, CLI, GBNF)](https://github.com/wrong-nebula/forma/blob/main/docs/how-to/connect-ai-agents.md)
- npm: [forma-3d](https://www.npmjs.com/package/forma-3d) 0.4.5, served by [jsDelivr](https://www.jsdelivr.com/package/npm/forma-3d)
- Three.js: [GLTFLoader](https://threejs.org/docs/#examples/en/loaders/GLTFLoader)
- NASA: [Planetary fact sheets](https://nssdc.gsfc.nasa.gov/planetary/factsheet/), the source of the radius, distance and period figures in the playground
- Playground: [Forma Galaxy](/mocks/forma-galaxy.html), a single HTML file at `public/mocks/forma-galaxy.html`

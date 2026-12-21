---
title: "Sculta vs Blender with MCP: can a 2 MB Rust modeller be the main 3D tool for an AI-built game?"
date: 2026-12-21
series: game-dev-with-ai
tags: [sculta, blender, mcp, 3d, rust, ai-agents, game-dev, gltf, godot]
summary: "Sculta is the pure-Rust, agent-first 3D modeller I tested as Forma two weeks ago, renamed on 7 December. I read the source, docs and issue tracker for v0.4.7 and compared it with Blender driven through MCP for the jobs a small game needs. Sculta is the better tool for an agent making hard-surface props: 40 lines against about 247 in one team's crate rebuild, a 1.9 MB WebAssembly build, strict watertight checks and rollback. It doesn't do characters, rigging, hand-laid UVs or image textures from a script, and the project is 19 days old with pull requests switched off. For this series I'll use it as the main modeller for props and level pieces in a vertex-coloured low-poly style, pinned to 0.4.7, and keep Blender for everything else."
---

I set out to compare a new Rust 3D modeller called [Sculta](https://github.com/wrong-nebula/sculta) with Blender, and found I'd already written about it. Sculta is [Forma](/notes/2026-12-05-forma-3d-engine-ai-agents-galaxy-playground), the agent-first modelling engine I tested by building a galaxy in the browser on 5 December. The first commit in the repo still reads "Initial open-source release: Forma v0.4". Commit `caef997` on 7 December did a "full rename from Forma to Sculta" across the crates, the npm package, the CLI and the MCP server.

So this is a follow-up with a narrower question. The [first note in this series](/notes/2026-12-17-game-dev-with-ai-engines-process-assets) settled on Godot and a coding agent. Could Sculta be the 3D modeller in that setup, instead of Blender driven through MCP?

I didn't rerun anything for this note. Installing the 0.4.7 package was blocked on my machine, so what follows comes from reading the source at commit `729f70e`, the docs and the 221 issues, plus my own 0.4.5 test from the Forma post. Where a number is the project's own, I say so.

Short version:

1. **Same engine, new name, faster pace.** 668 commits from 51 authors in 20 days, many co-written by coding agents. Pull requests were switched off on 15 December.
2. **It reads and writes the formats a game needs.** GLB, OBJ, STL and 3MF in the 0.4.7 release. A 20-format converter with USD, FBX import and Collada landed on `main` today and isn't released yet.
3. **For hard-surface props it beats Blender + MCP for an agent.** It's small, it checks its own output, and a failed step changes nothing. One team rebuilt a crate stack in 40 lines that took about 247 in `bpy`.
4. **It stops where a game's art pipeline gets hard.** It has no characters, rigs or animation, no hand-laid UVs, and a script can't put an image on a material.
5. **Mature enough for props in a low-poly game, not for a whole game's art.** I'll use it as the main modeller for those, pinned to 0.4.7, with Blender as the fallback.

## What Sculta is

Sculta is a headless 3D modelling kernel written in Rust. There's no window and no viewport. An agent writes a short script, Sculta builds a closed (watertight) mesh, checks it, and returns a few lines of text describing what it built. The README pitches it as a replacement for headless Blender's modelling, boolean and preview workflow "for AI agents".

The script language is **Sculta-Pipe**, which is Forma-Pipe renamed. You chain primitives and operations with `|`:

```text
crate = box(1, 1, 1)
  | bevel(all, 0.04)
  | cut(box(0.8, 0.8, 0.1), at=[(0, 0, 0.5), (0, 0, -0.5)])
  | mat("wood", color=(0.55, 0.38, 0.22), roughness=0.8)
  | pivot("base")
```

The ideas haven't changed since 0.4.5:

- **Selectors by meaning, not number.** `bevel(vertical, …)`, `top_rim`, `outer_rim`, `sides`. The agent never needs to know that edge 417 is the top rim, which is where `bpy` scripts most often go wrong.
- **Watertight by default.** Strict mode rejects open edges, non-manifold edges, flipped faces and zero-volume results, and rolls the scene back.
- **Transactions.** A script applies completely or not at all. The MCP `tx` tool snapshots and restores.
- **Text feedback.** Every eval returns vertex and face counts, watertightness, genus, volume and bounding box, roughly 100 tokens per part. A CPU renderer makes a four-view PNG when the agent needs to look.

You reach it four ways: a CLI (`sculta eval`, `render`, `draw`, `lint`, `inspect`), an MCP server with four tools (`eval`, `inspect`, `tx`, `export`), the [`sculta-3d`](https://www.npmjs.com/package/sculta-3d) npm package that wraps the WebAssembly build, and an offline kit for sandboxes with no network.

The spec an agent reads keeps growing. Since the version I tested, 0.4.7 has added seeded `rand(i, seed)` plus `min`, `max`, `clamp`, `floor` and `pow`. It also has `def` macros, per-part pivots for engine-ready origins, `vcolor()` for baking gradients and ambient occlusion into vertex colours, MikkTSpace tangents and an LSCM UV unwrap. Several of those came straight from game developers' issues, which I'll get to.

## How it's being built

![Bar chart of commits per day to the Sculta repository from 2 to 21 December 2026, 668 in total: 2 Dec 15, 3 Dec 51, 4 Dec 64, 5 Dec 25, 6 Dec 30, 7 Dec 29, 8 Dec 63, 9 Dec 19, 10 Dec 82, 11 Dec 11, 12 Dec 142, 13 Dec 126, 14 Dec 4, 15 Dec 1, none from 16 to 20 Dec, and 6 on 21 Dec. Marked events: released as Forma on 2 Dec, licence switched to GPL-3.0 on 3 Dec, renamed Sculta with v0.4.6 on 7 Dec, v0.4.7 on 14 Dec, pull requests switched off on 15 Dec, and a 20-format converter on main, unreleased, on 21 Dec.](/assets/images/scb-commits.svg)

The repo is 19 days old. It has 34,900 stars, 2,673 forks, 114,000 lines of Rust across eight crates and 695 test functions. Seven releases came out in the first 12 days, from v0.4.1 to v0.4.7.

Three things about how it's made matter if you're going to depend on it.

**Agents write a lot of it.** 48 commits carry a Claude co-author line, 14 are authored by "Claude" directly, and 103 mention `codex/` branches. The speed-ups came from an automated "autoresearch hill-climb": every candidate change ran against fixed geometry suites, an 11,000-operation fuzzer and a byte-identical GLB check, and only winners landed. The project's own log claims the boolean suite went from 1,345 ms to about 37 ms that way. That's a sensible way to let agents optimise a geometry kernel, and it explains the commit counts.

**The rules changed early.** The licence went from MIT to GPL-3.0-or-later on day two. The name changed on day six, which also renamed the npm package from `forma-3d` to `sculta-3d`. My Forma playground still pins `forma-3d@0.4.5` and still loads, but that package won't get fixes. On 15 December the maintainers switched pull requests off: "Sculta accepts contributions through GitHub Issues only... Maintainers implement changes." Outside fixes now arrive as links to forks inside issues, such as the image-texture patch in [#471](https://github.com/wrong-nebula/sculta/issues/471).

**It went quiet, then came back.** After 268 commits on 12 and 13 December there were four on the 14th, one on the 15th and none for the next five days. Today six commits added a converter for 20 formats, 18,986 lines since v0.4.7. 130 of the 221 issues are open.

The README's numbers drift from the code. It says the WebAssembly build is about 0.8 MB, but the file in the v0.4.7 tag is 1.90 MB. It was 1.03 MB in 0.4.5. The README puts the MCP schemas at 900 tokens, and `CONTRIBUTING.md` says 723. Neither number matters much, but they're a reason to measure the claims that do.

## Files in and out

This is the part of the README that changed most since 0.4.5. It also needs the most care, because the docs on `main` describe code that isn't in a release yet.

| Format | Use in a game pipeline | v0.4.7 (released) | `main` (21 Dec, unreleased) |
|---|---|---|---|
| `.glb` / `.gltf` | Godot, three.js, Unity and Unreal import | GLB in and out | Both, with node hierarchy |
| `.obj` | Universal fallback | In and out | In and out, keeps `o`/`g` groups |
| `.stl`, `.3mf` | 3D printing | Out (STL also in) | In and out |
| `.step` | CAD | Out, with exact curved surfaces on tagged primitives | Out; in via the `sculta-cad` crate |
| `.png`, `.svg` | Previews and dimensioned blueprints | Out | Out; SVG and DXF profiles in, extruded to 3D |
| `.usda` / `.usdz` | OpenUSD, Apple AR | No | In and out |
| `.fbx` | What most asset stores sell | No | In (pure Rust); out only through a local Blender |
| `.dae`, `.ply`, `.off`, `.amf`, `.x3d`, `.wrl` | Older and research formats | No | In and out |
| `.vox` | MagicaVoxel | No | In, and out as voxels |
| `.blend` | Hand-off to Blender | Out, through a local Blender | In and out, through a local Blender |

For a game, GLB is the format that matters, so the details of what survives matter more than the count. From the [format reference](https://github.com/wrong-nebula/sculta/blob/main/docs/reference/language-and-formats.md#what-survives-a-glb-import--export-round-trip):

- **Kept:** positions, names, node hierarchy and instancing, PBR colour and value factors, base-colour and emissive images on imported meshes, the first UV set, and vertex colours.
- **Recomputed:** normals, which smooth edges under 35° by default, and tangents.
- **Dropped:** normal, metallic-roughness and occlusion maps, skeletons, skin weights, morph targets, animations, cameras and lights.

Imports are capped at 32 MB and 200,000 faces. That's fine for a prop and rules out bringing in a detailed scan to edit.

## Sculta vs Blender with MCP

There are two ways to give an agent Blender. The popular one is [MCP for Blender](https://github.com/ahujasid/mcp-for-blender), a community add-on (40,500 stars, GPL-3.0) that renamed itself from `blender-mcp` in September so it wouldn't "be confused with the official Blender Lab". It exposes 14 tools. The central one, `execute_blender_code`, runs any Python inside the open Blender. Others search Poly Haven and Sketchfab, generate models through Hyper3D Rodin, Hunyuan3D, Tripo or Meshy, and, as of a commit this morning, auto-rig a model through Tripo or Meshy. Its README warns that the socket "has no authentication or encryption, so anyone who can reach that port can run Python inside Blender".

Blender Lab, the foundation's own team, also has an official MCP server, listed in Claude's connector directory. Write-ups describe it as needing Blender 5.1 or later and aimed at analysis and scripting more than modelling. Its pages returned 403 when I tried them, so I'm leaving it out of the detail.

![Table comparing Sculta 0.4.7 with Blender driven through MCP for nine game-asset jobs, my reading rather than a benchmark. Hard-surface props: Sculta yes, its strongest job; Blender yes, with longer bpy scripts. Organic shapes and characters: Sculta no, hard seams, asked for in issues; Blender yes, with sculpting, metaballs and AI generators. UVs for a texture atlas: Sculta partly, auto unwrap only; Blender yes. Textures and materials: Sculta partly, colours and PBR values but no image from a script; Blender yes. LODs and collision: Sculta partly, decimate in core and hulls in the separate Hullyeah; Blender yes. Rigging and animation: Sculta no, dropped, with BoneDry a separate v0.2; Blender yes, and the MCP can auto-rig through Tripo or Meshy. Export to the engine: both yes; Sculta's FBX export goes through Blender. Runs headless and small: Sculta yes, 1.9 MB WASM and a 3 to 4 MB download; Blender partly, 953 MB and the MCP add-on needs the app open. Feedback an agent can trust: Sculta yes, text checks, strict mode and rollback; Blender partly, screenshots and arbitrary Python with no rollback.](/assets/images/scb-capabilities.svg)

The two tools give an agent very different things.

**Blender + MCP is a full workshop with a remote control.** Anything Blender can do, the agent can do, because it's writing `bpy`. That includes sculpting, UV layout, node materials, baking, rigging and every export format. What the agent can't do easily is know whether it worked. It gets screenshots and scene listings back. A boolean that leaves open edges raises no error, and there's no undo the agent can call when a script half-runs.

**Sculta is a narrow tool that checks its own work.** The agent has fewer verbs, but every step reports whether the mesh is closed, how many shells it has and how big it is, and a bad step rolls back. It runs in a CI job, an edge worker or a browser tab without a 953 MB install or an open window.

The project's benchmark says the narrow tool wins for agents. Across 12 models from 9 labs on six exact-dimension parts, it reports Pass@3 of 95.5% for Sculta against 79.1% for `bpy`, with 3.49 times fewer completion tokens. Those are still its own numbers on its own tasks, which are mechanical parts like flanges and hex nuts, not game art.

The more useful evidence is an outside one. In [#167](https://github.com/wrong-nebula/sculta/issues/167), a team rebuilt two of their game assets from their own `bpy` scripts on v0.4.5 and scored the results against the Blender originals:

| Asset | `bpy` original | Sculta rebuild | Result |
|---|---:|---:|---|
| Crate stack: 2 slatted crates (34 boards), 21 lathed apples, 3 LODs | ~247 lines | 40 lines, 0.07 s eval | Silhouette IoU 0.97–0.99, 1.01–1.19× the triangles per LOD |
| Lantern creature: lobed paper globe, twig cage, leaf cap, staff | ~700 lines | 138 lines, 0.1 s eval | Silhouette IoU 0.92–0.94, 1.6× the triangles |

Their summary is the clearest statement of where Sculta stands for games: "Geometry wasn't the problem. Getting the result to look right in the engine was, and that is what kept Blender in the pipeline." Their crate's wood sampled a shared texture atlas. With no UVs the whole model read one texel, and with `unwrap()` it rendered as a patchwork. Most lines of the original Blender script were UVs and vertex colours.

Some of their list has since been fixed. 0.4.7 has seeded random numbers and the math functions they asked for, and `vcolor()` can bake gradients and ambient occlusion. The rest is still open: hand-placed atlas UVs ([#67](https://github.com/wrong-nebula/sculta/issues/67)), images on materials from a script ([#471](https://github.com/wrong-nebula/sculta/issues/471)), and single-sided sheets for leaves and paper. Strict mode refuses `sheet(t=0)`, so every leaf costs double the triangles.

Two more gaps from the tracker matter for a game:

- **Organic shapes.** A user who built a figure from about 100 ellipsoids got hard seams at every join, and strict mode rejected the overlapping fingers ([#135](https://github.com/wrong-nebula/sculta/issues/135)). Blender's metaballs handled the same input cleanly. A smooth-union request is open, and so is [#337](https://github.com/wrong-nebula/sculta/issues/337), which just asks for sculpting.
- **Bevels cost triangles.** A box with a 32-segment hole has 144 triangles. `bevel(all)` takes it to 864 ([#226](https://github.com/wrong-nebula/sculta/issues/226)), while beveling only the `sharp` edges gives 304. On a game budget, pick the selector carefully.

## Using it in this series

The engines note settled on Godot, a coding agent and free asset packs. Here's how I'd fit Sculta into that.

**Pick an art style that plays to it.** Flat-coloured, low-poly props with baked vertex-colour shading need no textures and no UV layout, and the Kenney packs I planned to start from look like that anyway. Sculta covers that style end to end: shape, bevel, `vcolor(ao=…)`, pivot, export.

**Keep the scripts in the repo and build the GLBs.** Each prop is a `.sculta` file next to the game code. One command builds them all:

```bash
for f in art/props/*.sculta; do
  sculta eval --strict --scene --out "game/assets/props/$(basename "$f" .sculta).glb" "$f"
done
```

The agent changes a crate by editing six lines of text, the diff shows what changed, and strict mode fails the build if a prop stops being watertight. That's the same "everything is a text file" reason I picked Godot. Godot imports GLB directly and can generate collision shapes on import.

**Give the agent the MCP server for modelling sessions.** Four tools, a short spec, and the agent checks its own geometry before I look. The four-view PNG is enough for me to approve a prop without opening anything.

**Pin the version.** Install v0.4.7 from the release with its SHA-256 checksum and don't move until a release I've checked. `main` changed 18,986 lines today.

**Keep Blender for the rest.** Characters, anything rigged or animated, textured assets that need a real UV layout, and editing FBX models bought from a store all stay in Blender. If those turn into a lot of the work, MCP for Blender is the way to hand them to the agent.

**Mind the licence in one case.** Sculta is GPL-3.0. Running it as a tool to make GLB files doesn't put the game under the GPL; the FSF's FAQ says a program's output isn't covered unless it copies parts of the program. Shipping `sculta.wasm` inside the game to generate meshes at runtime is different, and would mean following the GPL for the game.

## Is it mature enough?

**For hard-surface props and level pieces in a small game, yes.** The kernel is the most solid part of the project: deterministic output, a fuzzer, 695 tests, and watertight results in every test I've seen, mine included. GLB export carries what a flat-shaded game needs: names, hierarchy, pivots, instancing, PBR values, vertex colours and tangents. The field report shows it rebuilding real game props from Blender scripts at a sixth of the length with near-identical silhouettes.

**As the only 3D tool for a game, no.** There are no characters, rigs, animation or sculpting, and textured work stops at an auto-unwrap. The project's own docs say to hand those jobs to Blender or to its companion engines. Those companions are younger still: [Hullyeah](https://github.com/wrong-nebula/hullyeah) for LODs and collision hulls is at v0.4 with 135 stars, and [BoneDry](https://github.com/wrong-nebula/bonedry) for rigging is at v0.2.

**As a dependency, it's a risk I'd take with a pin.** It's 19 days old, the name and licence have already changed once, outside contributors can only file issues, and the README's figures lag the code. None of that breaks a pinned binary that turns text into GLB files. If the project stalls, the GLBs it already made still work, and the scripts are short enough to port.

So the plan for the next note: Godot, one small game, Kenney packs for most of the art, and Sculta for every prop the packs don't have. I'll count how many of those the agent gets right on the first `eval`, and how many I end up opening in Blender.

## References

**Sculta**

- [wrong-nebula/sculta](https://github.com/wrong-nebula/sculta) on GitHub, with [ROADMAP.md](https://github.com/wrong-nebula/sculta/blob/main/ROADMAP.md), [CONTRIBUTING.md](https://github.com/wrong-nebula/sculta/blob/main/CONTRIBUTING.md), [SKILL.md](https://github.com/wrong-nebula/sculta/blob/main/SKILL.md) and the [v0.4.7 release](https://github.com/wrong-nebula/sculta/releases/tag/v0.4.7)
- Docs: [language, units and formats](https://github.com/wrong-nebula/sculta/blob/main/docs/reference/language-and-formats.md), [why Sculta exists](https://github.com/wrong-nebula/sculta/blob/main/docs/explanation/why-sculta.md), [autoresearch hill-climb log](https://github.com/wrong-nebula/sculta/blob/main/docs/AUTORESEARCH_HILLCLIMB.md), [extended benchmark report](https://github.com/wrong-nebula/sculta/blob/main/docs/EXTENDED_BENCHMARK_REPORT.md)
- Issues: [#167 game assets rebuilt from bpy](https://github.com/wrong-nebula/sculta/issues/167), [#471 GLB textures and mat() images](https://github.com/wrong-nebula/sculta/issues/471), [#67 box and triplanar UVs](https://github.com/wrong-nebula/sculta/issues/67), [#135 smooth blending for organic shapes](https://github.com/wrong-nebula/sculta/issues/135), [#337 sculpting](https://github.com/wrong-nebula/sculta/issues/337), [#226 bevel polygon growth](https://github.com/wrong-nebula/sculta/issues/226)
- npm: [sculta-3d](https://www.npmjs.com/package/sculta-3d) (formerly [forma-3d](https://www.npmjs.com/package/forma-3d))
- Companion engines: [Hullyeah](https://github.com/wrong-nebula/hullyeah), [BoneDry](https://github.com/wrong-nebula/bonedry), [Jolteon](https://github.com/wrong-nebula/jolteon), [Goal Planner](https://github.com/wrong-nebula/planner)

**Blender**

- [MCP for Blender](https://github.com/ahujasid/mcp-for-blender) (formerly blender-mcp) and its [rename notice](https://github.com/ahujasid/mcp-for-blender/issues/366)
- Blender Lab's [Blender connector](https://claude.com/connectors/blender) in Claude's directory

**Earlier in this series and licensing**

- [Forma: a 3D engine built for AI agents, tested by building a galaxy in the browser](/notes/2026-12-05-forma-3d-engine-ai-agents-galaxy-playground)
- [Game dev with AI: the engines, the process and where the assets come from](/notes/2026-12-17-game-dev-with-ai-engines-process-assets)
- [GNU GPL FAQ: is the output of a GPL program covered?](https://www.gnu.org/licenses/gpl-faq.html#GPLOutput)

---
title: "Sculta vs Blender, tested on one crate, and where Claude 3D Builds fits"
date: 2026-12-22
series: game-dev-with-ai
tags: [sculta, blender, claude-3d-builds, 3d, ai-agents, game-dev, gltf, step, 3mf]
summary: "Yesterday I picked Sculta as the main 3D modeller for this series from reading its source. Today I built it and had the same agent make the same supply crate in Sculta and in Blender. Sculta needed 20 lines against 69 and ran in 10 ms against 535, but took three attempts to Blender's one, and one of its wrong answers passed the watertight check. Anthropic also launched Claude 3D Builds yesterday. My plan doesn't include it, so I couldn't test it, but its help page lists STL, 3MF and STEP exports and no GLB, so I measured what those formats lose on the way to a game engine."
---

Yesterday I compared [Sculta with Blender](/notes/2026-12-21-sculta-vs-blender-game-dev) and chose Sculta as the main modeller for the props in this series. That was a verdict from reading: the source, the docs and the issue tracker. The install was blocked on my machine, so I hadn't built a single prop with it.

The same day, Anthropic launched [Claude 3D Builds](https://claude.com/resources/articles/claude-3d-builds), a beta that turns a chat into a 3D model you can edit, try in a physics scene and export. That made a rematch obvious: one prop, three tools.

I got two of the three. 3D Builds is only on Pro, Max and Ultra plans, and my Claude account is a company workspace, which doesn't have it. **So Sculta and Blender below are tested, and everything about 3D Builds comes from Anthropic's pages.** I did test one thing that bears on it: what happens to a prop when it reaches a game engine through the file formats 3D Builds exports.

Short version:

1. **Sculta is shorter and faster.** 20 lines against 69, and 10 ms against 535 ms from script to GLB.
2. **Blender was right first time. Sculta took three attempts.** One of the wrong ones passed Sculta's strict check, because a mesh can be perfectly closed and still be the wrong shape.
3. **Changing the prop later cost the same.** Three lines in either script.
4. **3D Builds lists no game format.** STL, 3MF and STEP are for printers and CAD. On the way back to GLB, each one lost something the crate needs.
5. **The verdict holds, with a new rule.** Sculta stays the main modeller, and I look at a render of every prop before it goes in.

## The test

The prop is a supply crate with exact dimensions: 1.2 × 0.8 × 0.76 m, seven named parts, three materials. The body is hollow with recessed panels, and the lid is a separate part whose origin sits on the back edge, so a game can swing it open by rotating it.

Claude Opus 5.6 wrote both scripts in Claude Code on an Apple M5. I built Sculta 0.4.8-dev from commit `9c1fc5c`, which took 55 seconds. Blender is 5.3.1, run as its Python module with no window. I didn't go through the Blender MCP server, but its main tool runs the same kind of Python. A separate library, trimesh, checked the finished files so that neither tool marked its own work.

![Two renders of the same green supply crate with two steel latches, a side handle and recessed front panels, almost identical. Left: Sculta, 20 lines, 656 triangles, script to GLB in about 10 milliseconds. Right: Blender, 69 lines, 592 triangles, about 535 milliseconds.](/assets/images/tdb-renders.jpg)

Side by side, the only difference I can see is slightly thinner handles on the Blender one. All seven parts are watertight in both, and both GLB files kept the names, the three materials and the lid's hinge point.

![Paired bars for Sculta and Blender on one crate. Lines in the script: 20 against 69. Script size: 1,113 against 3,530 bytes. Median script to GLB: 10 against 535 milliseconds. Triangles: 656 against 592. Attempts until correct: 3 against 1. Lines touched by the edit: 3 each.](/assets/images/tdb-scores.svg)

Yesterday's post quoted a team that rebuilt a crate stack in 40 lines instead of about 247, roughly a sixth. I got a bit under a third. My crate has no UVs or painted vertex colours, and those made up most of the lines in their Blender script.

Much of the Blender script is setup: creating materials, converting colours, linking objects, applying modifiers. In Sculta the whole crate body is six short lines:

```text
body = box(W, D, 0.6, z0=0.06)
  | bevel(vertical, 0.03)
  | shell(0.04, open_top=true)
  | cut(_panel, at=[(-W/4, -D/2, 0.36), (W/4, -D/2, 0.36),
                    (-W/4, D/2, 0.36), (W/4, D/2, 0.36)])
  | mat("paint_green", color=(0.29, 0.38, 0.24), roughness=0.7)
```

The speed gap sounds bigger than it feels. Half a second is fine for one prop. It starts to matter when a build script regenerates two hundred of them, or an agent tries ten variations in a row.

## Watertight isn't the same as right

Sculta's first failure was harmless. The agent wrote a nested loop inside a list, Sculta doesn't support that, and it stopped with a line number.

The second failure is the one to remember. To make the left handle, the agent mirrored the right one. In Sculta, `mirror(x)` keeps the original and adds the copy, so the "handle" became a closed ring, half of it poking through the wall into the crate.

![The crate from above with its lid removed, before and after the fix. Before: the left handle is a closed ring that passes through the crate wall, because mirror kept the original handle and added the copy. After: rotating the handle instead gives a plain U-shaped handle outside the wall. Both versions passed the watertight check.](/assets/images/tdb-ring.jpg)

Sculta reported `WT=ok`, and it was right. A ring is a perfectly closed shape. Strict mode checks that the mesh is sound, and has no way to know I wanted a handle.

There were clues. The report gave the left handle a genus of 1, meaning one hole through it, where the right one had 0, and it was twice as wide. The linter did warn that the handle crossed the body, but it gave the same warning for the right handle, the feet and the latches, which are meant to overlap.

With the lid on, you'd never see this in a render. It would turn up in the game, the first time somebody opened the crate.

Yesterday I wrote that Sculta "checks its own work". That needs narrowing: it checks its geometry. So I'm adding two steps to the workflow. The agent compares parts that should match, such as left and right, on size and genus. And I look at each prop with its lids and doors open.

Blender's clean first run deserves a caveat too. I had it written second, after Sculta's version had already forced the details to be worked out. Models have also seen years of Blender Python and only 20 days of Sculta. One prop can't separate those effects.

## Changing it later

Props change, so I asked for an edit: make the crate 1.6 m wide, move the feet out, add a third latch.

It took three lines in each script, and both came out right first time. Sculta's advantage in length didn't carry over. What made the edit cheap was having a script at all, with the width defined once at the top.

## What Claude 3D Builds is

This part is from [Anthropic's help page](https://support.claude.com/en/articles/19151300), which I read on 22 December. I haven't used the product.

You describe an object in a chat, and Claude builds a model you can change by asking, by circling a spot, by typing an exact size for a part, or by editing by hand. It keeps versions you can go back to. "Try it" puts the model in a scene with simulated physics, and you can ask for a stress test. "Build it" lists the parts, gives assembly steps and prepares a file for your printer.

It's built for making real objects. The help page opens with "designing physical objects", and the examples are a headphone hook and a bookshelf with a shopping list.

- **Cost:** it counts toward your plan's limits, and "a design uses more than a typical chat". Anthropic gives no figure. A first design "usually takes several minutes".
- **Exports:** STL, 3MF and STEP. GLB isn't listed, and neither are FBX and OBJ, although it can open OBJ files.
- **Refusals:** Claude is "designed to decline requests for weapons or weapon parts, including replicas, props, and scale models". For many games that rules out a good share of the prop list.

## From 3D Builds formats to a game engine

Godot, the engine I picked for this series, imports GLB. So a 3D Builds model needs converting first. I couldn't export one, but I could save the Sculta crate in the same three formats, convert each back to GLB with Sculta, and check what survived.

![Matrix of four routes to GLB. Straight from the script: separate parts, names, colours, metal and roughness, and the lid hinge point are all kept. STEP then GLB: the feet split into four parts, names and colours kept, metal and roughness lost, hinge lost. 3MF then GLB: parts and names kept, colours kept if they are in the file, metal and roughness lost, hinge lost. STL then GLB: everything lost, leaving one merged mesh. 3D Builds exports STEP, 3MF and STL.](/assets/images/tdb-routes.svg)

The shape survived every route. All of them came back watertight and the right size. The rest didn't:

- **The hinge point is always lost.** The lid's origin moves to the centre of the scene, so rotating it swings it around the wrong spot. You'd have to set it again in the engine or in Blender.
- **STL gives you one lump.** No parts, names or colours, so the lid can't open at all. It doesn't store units either.
- **STEP and 3MF are the usable ones.** Both kept parts and names. STEP kept colours. For 3MF, Sculta writes no colours, so I added two by hand to check, and they came through. Anthropic says 3D Builds puts colours in its 3MF files.
- **Metal and roughness get replaced with defaults**, so steel stops looking like steel.

These are Sculta's files, so real 3D Builds exports may do better or worse. I'd also expect many more triangles, since a printable model has no reason to be low-poly, but I haven't measured that.

If you have the plan and want to try it, this is the conversion:

```bash
sculta convert crate.3mf crate.glb          # colours and parts
sculta-cad convert crate.step -o crate.glb  # if the 3MF looks wrong
```

## Where a chat tool wins, and where it can't

**For working something out, I'd reach for 3D Builds first.** A drawbridge, a folding ladder, a chest with a working latch: seeing the mechanism move before modelling it is something neither script gives me. Pointing at a spot and saying "thicker here" beats describing it in text. And if the object is going to a 3D printer, it does the steps after modelling as well.

**For a game's props, a script wins, for reasons a better chat tool won't change.** A `.sculta` file lives in git next to the code. The diff shows what changed, one command rebuilds every prop, and it costs no plan usage to run again. A chat artifact has versions, but they live in the artifact. When I decide all forty crates need thicker handles, I want to change one number.

## The updated verdict

![Three cards. Sculta, main modeller, tested: crates, doors, railings, level pieces; short scripts in git, rebuilt in milliseconds, GLB out; look at every prop, because watertight doesn't mean correct. Blender, fallback, tested on this prop: characters, rigs, animation, sculpting, textures and UVs, and any Sculta prop that takes more than two or three tries; 3.5 times the script, but it can do the whole job. Claude 3D Builds, concept sketches, not tested: working out a mechanism, trying it in physics, printing it; no GLB listed, no script to keep in git, designed to decline weapons even as props, Pro, Max and Ultra plans only.](/assets/images/tdb-verdict.svg)

Sculta stays the main modeller for hard-edged props. The test backs up the claims I'd only read about: short scripts, quick builds, and a GLB that arrives with its parts, materials and hinge intact. It also turned up a weakness that reading didn't.

I trust Blender more than I did yesterday. It took 3.5 times the script and got the crate right in one go. If a Sculta prop isn't right after two or three attempts, I'll switch instead of arguing with it.

3D Builds isn't competing for this job. I'd use it to sketch a mechanism, then have the agent write the prop in Sculta from the measurements.

One crate is a small sample. The scripts, the scoring code and the prompt I wrote for 3D Builds are in [the lab folder](https://github.com/inotives/inotives.github.io/tree/master/notes/researches/2026-12-22--3d-builds-lab), and when I get access to a plan that has it, I'll run the same crate and add the third column.

## References

**Claude 3D Builds**

- Anthropic, [Turn ideas into physical objects with Claude 3D Builds](https://claude.com/resources/articles/claude-3d-builds), 21 December 2026
- Claude Help Center, [Get started with Claude 3D Builds](https://support.claude.com/en/articles/19151300)
- MacRumors, [Anthropic launches Claude Opus 5.6](https://www.macrumors.com/2026/12/21/anthropic-claude-opus-5-6/), 21 December 2026

**Tools used**

- [wrong-nebula/sculta](https://github.com/wrong-nebula/sculta), built from commit `9c1fc5c`
- [Blender as a Python module (`bpy`)](https://pypi.org/project/bpy/), 5.3.1
- [trimesh](https://trimesh.org/), 5.2.6
- [MCP for Blender](https://github.com/ahujasid/mcp-for-blender)
- [Lab folder: scripts, scorer, results and the 3D Builds prompt](https://github.com/inotives/inotives.github.io/tree/master/notes/researches/2026-12-22--3d-builds-lab)

**Earlier in this series**

- [Sculta vs Blender with MCP: can a 2 MB Rust modeller be the main 3D tool for an AI-built game?](/notes/2026-12-21-sculta-vs-blender-game-dev)
- [Game dev with AI: the engines, the process and where the assets come from](/notes/2026-12-17-game-dev-with-ai-engines-process-assets)
- [Forma: a 3D engine built for AI agents, tested by building a galaxy in the browser](/notes/2026-12-05-forma-3d-engine-ai-agents-galaxy-playground)

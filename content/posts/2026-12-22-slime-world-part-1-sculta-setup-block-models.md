---
title: "Slime world, part 1: set up Sculta and build the blocks for a small 3D game"
date: 2026-12-22
series: game-dev-with-ai
series_order: 1
tags: [sculta, three-js, game-dev, ai-agents, 3d, voxel, gltf, tutorial]
summary: "The first part of a small 3D game built in the open: you'll play a box-shaped slime in a block world, in the browser. This part sets up Sculta 0.4.7, builds a grass block step by step, then makes seven more blocks and the slime from 35 lines of script. The nine files come to 183 KB and are already live in the playground, with an island built from them. I also count what the pixel look costs: a grass block is 558 triangles where a plain box is 12, so these models are not optimized for a full-size game yet."
---

I've spent two posts deciding which 3D tool to use for games in this series. [Reading about Sculta](/notes/2026-12-21-sculta-vs-blender-game-dev) got it picked, and [testing it on a crate](/notes/2026-12-22-claude-3d-builds-vs-sculta-vs-blender) kept it there. Time to make a game with it.

The game is small. You're a box-shaped slime in a world made of blocks, in the style of Minecraft, and it runs in the browser on this site's playground. All the models are original and made with Sculta.

The [first post](/notes/2026-12-17-game-dev-with-ai-engines-process-assets) leaned towards Godot as the engine. This one uses three.js instead, so you can play it here without downloading anything. The models would load in Godot too, since it reads the same GLB format.

This part covers setup and models. By the end you'll have eight blocks, a slime and a command that rebuilds them all. You can see the result now: [open Slime world](/mocks/slime-world.html#models), click a block to read its script, or switch to the Island tab.

![An island made of blocks, on a dark background: grass over dirt and stone, a stepped hill at the back with two blocks of cyan crystal, two trees, a blue pond with a sandy shore at the front, and a small green box-shaped slime with a face standing in the middle.](/assets/images/swb-island.jpg)

In this part you can't play it yet: the slime hops on the spot. Moving, jumping and attacking come in [part 2](/notes/2026-12-23-slime-world-part-2-physics-controls), on the Play tab.

> **These models aren't optimized.** They're built to be easy to read and change. In a full-size game, blocks this detailed would use a lot of graphics power and memory, and the game could lag, most of all on phones and older laptops. Optimizing them isn't part of this post. I show [what they cost](#what-the-pixels-cost) near the end.

## The plan

1. **Part 1, this one:** set up Sculta, build the blocks and the slime.
2. **Part 2:** generate a bigger world, then move, jump and collide.
3. **Part 3:** collect crystals, and turn it into something with a goal.

Parts 2 and 3 may shift once I'm building them.

![Four steps from left to right. Script: grass.sculta, a few lines of text kept in git. Sculta 0.4.7 builds the mesh and rejects it if it isn't watertight. GLB file: grass.glb, 26 KB, with named parts and materials inside. Playground: three.js loads the file and stamps out copies on a grid. Changing a number means running the build again and reloading the page.](/assets/images/swb-pipeline.svg)

If you're new to this: Sculta is a program with no window. You give it a text script and it writes a 3D file. GLB is the file format that browsers and most game engines read. [three.js](https://threejs.org) is the library that draws it on a web page.

## Set up Sculta

Pick one of these. All three give you version 0.4.7, and I'd pin it, because the project changes quickly.

**The prebuilt program**, for macOS and Linux. The script downloads the release, checks its SHA-256 and puts it in `~/.local/bin`:

```bash
curl -fsSL https://raw.githubusercontent.com/wrong-nebula/sculta/main/scripts/install.sh -o install-sculta.sh
less install-sculta.sh          # read it before you run it
SCULTA_VERSION=v0.4.7 sh install-sculta.sh
```

**Through npm**, if you have Node 18 or newer and don't want to install anything:

```bash
npx -y sculta-3d@0.4.7 --version
```

**From source**, if you have Rust. This is the one I used, and it took 40 seconds on an Apple M5:

```bash
git clone --branch v0.4.7 --depth 1 https://github.com/wrong-nebula/sculta.git
cd sculta && cargo build --release --locked -p sculta-cli
./target/release/sculta --version
```

I read the install script and checked that the npm version exists, but I haven't run either route. Get Sculta from its GitHub page or npm only: the project warns that `sculta.cc` isn't theirs.

Either way, the check is the same. It should print `sculta 0.4.7`:

```bash
sculta --version
```

**If an agent is writing your models**, have it run `sculta spec` first. That prints the whole language on about one page. It matters because a model trained before December has never seen Sculta. The scripts below were written by Claude Opus 5.6 in Claude Code with that page in front of it, and all nine built on the first run.

## Your first block

Save this as `block.sculta`:

```text
dirt = box(1, 1, 1, z0=0) | mat("dirt", color=(0.42, 0.27, 0.16), roughness=1)
```

It makes a box 1 metre on each side with its bottom on the ground (`z0=0`), then gives it a colour. The `|` passes the result of one step to the next. Colours are red, green and blue from 0 to 1. Build it:

```bash
sculta eval --scene --out block.glb --render block.png --view iso block.sculta
```

You get a model, a picture of it and a short report. The part to look for is `WT=ok`, which means the mesh is watertight, with no holes. If it isn't, Sculta stops with an error.

`--scene` tells Sculta to export every part. Without it you only get the last one, which will confuse you the first time a model has two.

## From dirt to grass

A block needs some texture, and Sculta scripts can't put an image on a surface. So I make the pixels out of geometry: each one is a thin square plate standing 1.5 cm proud of the block.

![A grass block built in four steps. 1: a plain brown box, 12 triangles. 2: the box is lowered and gets a flat green cap, 24 triangles. 3: green drips of random heights hang down each side. 4: lighter green pixels are scattered on top, 558 triangles in total.](/assets/images/swb-grass-steps.jpg)

Three short macros do the work. Each face is treated as an 8 × 8 grid, `cell` turns a grid number into a position, and `pick` chooses a random cell:

```text
def cell(i) = (i - 3.5) / 8
def pick(i, seed) = floor(rand(i, seed) * 8)

def _top(n, s) = [box(0.11, 0.11, 0.015,
                      at=(cell(pick(i, s)), cell(pick(i, s + 50)), 1.0075))
                  for i in range(n)]
```

`_top(12, 3)` means "twelve random pixels on the top face, using random set 3". The same set gives the same pixels every time, so a rebuild never shuffles your textures. If you don't like a pattern, change the 3. Two pixels sometimes land in the same cell: this grass block asked for 12 and got 11.

The grid cells are 12.5 cm wide and the plates 11 cm, so there's a thin gap between neighbours. That's only for looks. I tried full-size pixels and Sculta built those too.

The grass block itself is then:

```text
dirt = box(1, 1, 0.85, z0=0) | mat("dirt", color=(0.42, 0.27, 0.16), roughness=1)
grass = box(1, 1, 0.15, z0=0.85)
  | add([_drip(20 + k) | rot(0, 0, 90 * k) for k in range(4)])
  | mat("grass", color=(0.30, 0.55, 0.20), roughness=1)
blades = union(_top(12, 3)) | mat("grass_light", color=(0.42, 0.68, 0.27), roughness=1)
```

`_drip` makes one side's worth of drips. The second line of `grass` makes it four times, turning it 90 degrees each time.

## Seven more blocks

With the macros in place, most blocks take two lines: a coloured box and some pixels. This is all of stone:

```text
stone = box(1, 1, 1, z0=0) | mat("stone", color=(0.48, 0.49, 0.51), roughness=0.95)
chips = spots(7, 27) | mat("stone_dark", color=(0.36, 0.37, 0.40), roughness=0.95)
```

`spots(7, 27)` puts seven pixels on the top and on each of the four sides. Crystal is the same stone with fewer, glowing pixels, using `emissive` in its material. Water is one see-through box, 12 cm lower than the others so you can see the edge of the shore.

![Nine models rendered by Sculta in a three by three grid: grass, dirt, stone, sand, a log with bark strips and square rings on top, leaves, stone with cyan crystal pixels, a plain blue water block, and a see-through green slime with a darker core, two eyes and a small mouth.](/assets/images/swb-models.jpg)

The bottom faces have no pixels. You'd only see them from underneath, and leaving them out saves triangles.

## The slime

You'll be looking at this one the most, so it gets a face.

![Front view of the slime with four named parts. Jelly: 0.9 metres wide, 0.8 metres tall, see-through. Eyes: two boxes in one part. Mouth: a little off centre. Core: solid, hidden inside the jelly. In Sculta up is Z and the face looks along minus Y. In GLB and three.js up is Y and the face looks along plus Z, and Sculta converts this on export. The feet are at z equals 0, so a squash stays on the ground.](/assets/images/swb-slime.svg)

```text
jelly = box(0.9, 0.9, 0.8, z0=0)
  | bevel(all, 0.05)
  | mat("slime_jelly", color=(0.45, 0.85, 0.35), alpha=0.55, roughness=0.15)
core = box(0.5, 0.5, 0.44, z0=0.16) | bevel(all, 0.03) | mat("slime_core", ...)
eyes = box(0.13, 0.03, 0.17, at=[(-0.2, -0.455, 0.5), (0.2, -0.455, 0.5)]) | mat("slime_eye", ...)
mouth = box(0.13, 0.03, 0.06, at=(0.06, -0.455, 0.3)) | mat("slime_eye", ...)
```

Three choices here are for later parts:

- **It's 0.9 m wide.** A slime exactly as wide as a block would scrape both walls of a one-block gap.
- **Its parts are separate.** The game can blink the eyes, or let the core lag behind the jelly, without touching the rest.
- **It stands on zero.** Squash it for a jump and it flattens towards the ground, with no extra maths.

If you run Sculta's linter with `--critique`, it warns that the core intersects the jelly. That's what we want here. It also calls the pixels "disconnected shells", which they are.

## One command for all of it

Nine models means nine commands, so a [small Node script](https://github.com/inotives/inotives.github.io/blob/master/scripts/mocks/slime-world/build.mjs) runs them:

```bash
node scripts/mocks/slime-world/build.mjs
```

It puts the shared macros in front of each model, runs Sculta, and writes the GLB files plus a list of parts and triangle counts for the playground page. Building all nine takes about 0.2 seconds on my machine.

It does two more things I'd copy into any project like this. It refuses to run on any Sculta version except 0.4.7. And it writes nothing until every model has passed: I broke a copy of the stone script to check. The build stopped, named the file and the line, and wrote nothing.

## What the pixels cost

![Bar chart of triangles per model. Leaves 684, grass 558, dirt 420, stone 408, sand 348, crystal 288, log 268, slime 124, water 12. A plain box is 12. A flat field of 64 by 64 grass blocks would be 2,285,568 triangles, against 49,152 with plain boxes.](/assets/images/swb-triangles.svg)

Each pixel is a real box with real triangles, so a grass block costs 46 times as much as a plain one.

On the island it doesn't matter. It has 446 blocks. The page skips the 42 that are buried on all sides, and draws the rest with 184,000 triangles in 22 draw calls. A draw call is one request to the graphics chip, and the number stays that low because three.js can draw every copy of a block's part in one go.

A real world is another matter. A flat field of 64 × 64 grass blocks would already be 2.3 million triangles, before hills or trees. Most of those are on sides pressed against the next block, where nobody can see them.

So don't drop these blocks into a real game as they are. Games in this style usually draw only the faces you can see, paint the pixels on as a small image instead of modelling them, and use simpler blocks in the distance. I've left all of that out on purpose, to keep this part about making models. It has to be dealt with before the world gets big.

## Try it

- [Open Slime world](/mocks/slime-world.html#models) in the playground. Every model has its script and a download button.
- The [scripts and the build](https://github.com/inotives/inotives.github.io/tree/master/scripts/mocks/slime-world) are in this site's repo. A good first change is a snow block: copy `stone.sculta`, make it white and give it a new random set. It will build straight away, but to show it on the page you'll also need to add its name to the list in `slime-world.html`.

## References

- [wrong-nebula/sculta](https://github.com/wrong-nebula/sculta) and its [0.4.7 release](https://github.com/wrong-nebula/sculta/releases/tag/v0.4.7)
- [Sculta's setup guide for agents](https://github.com/wrong-nebula/sculta/blob/main/docs/agent-setup.md)
- [`sculta-3d` on npm](https://www.npmjs.com/package/sculta-3d)
- [three.js: InstancedMesh](https://threejs.org/docs/#api/en/objects/InstancedMesh)
- [Slime world in the playground](/mocks/slime-world.html#models)
- [Slime world scripts and build](https://github.com/inotives/inotives.github.io/tree/master/scripts/mocks/slime-world)
- [Sculta vs Blender, tested on one crate](/notes/2026-12-22-claude-3d-builds-vs-sculta-vs-blender)
- [Sculta vs Blender with MCP](/notes/2026-12-21-sculta-vs-blender-game-dev)
- [Game dev with AI: the engines, the process and where the assets come from](/notes/2026-12-17-game-dev-with-ai-engines-process-assets)

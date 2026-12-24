---
title: "Slime world, part 3: generate an island, then make it cheap to draw"
date: 2026-12-24
series: game-dev-with-ai
series_order: 3
tags: [game-dev, procedural-generation, three-js, voxel, performance, ai-agents, tutorial]
summary: "The slime gets a real world: an island up to 128 blocks wide, made from a seed number, with hills, stone peaks, forests and lakes you can swim in. A script checks 500 of these worlds for places the slime can't get out of, and a bot plays its way to 240 crystals to prove they can be reached. Then the drawing: the same world goes from 12.8 million triangles to 29,362, and I measure what that's worth on a fast laptop and on a slow renderer."
---

In [part 2](/notes/2026-12-23-slime-world-part-2-physics-controls) the slime learned to walk, jump and knock down trees on an island 15 blocks wide. Now it has somewhere to go: [open Slime world](/mocks/slime-world.html#play).

![A round floating island made of blocks, seen from above at an angle. Grassy terraced hills, two stone peaks in the middle, more than a hundred trees, and two lakes with sandy shores.](/assets/images/swg-world.jpg)

The island fits in a square of 128 × 128 blocks and is built from 135,174 of them. Press **New world** for a different one. **C** is new: it dives. The small island and its jumping platforms are still there, under **Test course**.

Two problems take up most of this post: making land the slime can actually get around, and drawing it without millions of triangles.

## Hills from noise

You can't pick a random height for each column. You'd get a bed of nails. What you want is *noise*: random numbers on a coarse grid, blended smoothly in between.

One layer of it looks like soft dunes. So you add a second layer with smaller shapes at half the strength, and a third at a quarter. [Red Blob Games has the best explanation of this](https://www.redblobgames.com/maps/terrain-from-noise/) I know, with sliders to play with.

![Three wavy lines, each smaller and faster than the last: big shapes at full strength, medium at half, small at a quarter. Below them, the same row as blocks: grassy ground with sandy shores and a lake where the ground is below water level.](/assets/images/swg-noise.svg)

Round the height to whole blocks and you have hills. The rest is a list of rules:

- Ground below level 10 is filled with **water**, and gets **sand** instead of grass.
- A second noise pattern decides where **stone peaks** rise.
- A third decides where **forests** grow, with at least 4 blocks between trunks.
- The land near the edge is kept above water, so lakes can't pour off the side.

It all starts from one number, the **seed**. The same seed always gives the same world, so when a test fails on seed 39, I can go and look at seed 39.

![Four floating islands from different seeds. The first is mostly one big lake with small islands in it. The second is thick forest with three lakes. The third has a stone ridge in the middle. The fourth is mostly dry with stone peaks around its edge.](/assets/images/swg-seeds.jpg)

Those are seeds 1, 2, 5 and 7. Making one takes about 14 milliseconds.

## Can the slime get there, and back?

Part 2 ended with a table of what the slime can do. It climbs a step of 1 and can't climb a step of 2. Now a script can use that: start where the slime starts, and spread out to every place it could walk, jump up to, drop down to or swim to.

I expected to find places it couldn't reach. The worse problem was places it could reach and **not leave**.

![Two side views of a hollow in the ground. Before: the hollow is two blocks deep, so the slime can drop in but cannot jump out. After: the floor is raised by one block and the slime can jump out. 57 of 500 worlds had at least one trap before the repair, none after.](/assets/images/swg-trap.svg)

To find these, the script follows every step backwards from the start as well. Anywhere you can get to but not return from is a trap. The generator raises the floor of a trap by one block and checks again until there are none left.

That fixed the ground, and then trees turned out to make traps too. On a narrow ledge, a trunk can block the only way back up. If a tree does that, it's removed. That happened 16 times in 500 worlds.

![Two maps from above. Seed 4: the slime can reach 100.0 percent of the land. Seed 104, the worst of 500: 93.0 percent, with the unreachable parts on steep stone peaks shown in red. Every crystal is on land it can reach.](/assets/images/swg-reach.svg)

In a typical world you can reach all the land, to one decimal place. In the worst of the 500 it's 93%, because one big peak has walls that are too steep. I left that alone. A mountain you can't climb is fine, as long as nothing you need is on top of it. Each world has 24 crystals, and they're only placed where the slime can get to and come back from.

### A bot that plays it

The check above is only as good as its rules, so I didn't want to trust it alone. The second test is a bot. It takes the path the check found and plays it with the real physics and the same controls you have.

It reached all 240 crystals in the first ten worlds, using 2,329 jumps and 67 minutes of game time. The script runs all of that, and the 500 worlds, in about 10 seconds:

```bash
node scripts/mocks/slime-world/world.mjs 500
```

(Part 4 added caves to the generator and to this script, so today it takes longer and prints different totals.)

## Lakes you can swim in

The deeper the slime is, the harder the water pushes it up. At about 71% under, that push equals its weight, and it floats. Hold **Space** to swim up, or **C** to dive.

![Two views of the slime in a lake. On the left it floats with its top above the water. On the right it sits on the sandy bottom, tinted blue by the water above it.](/assets/images/swg-swim.jpg)

Getting out needed its own rule. The shore is a little higher than the water, and a floating slime has nothing to push off from. So holding Space at the surface makes it hop, just high enough to land on the bank.

## What the pretty blocks cost

Part 1's blocks have every pixel modelled as a tiny box. A grass block is 558 triangles. I wrote then that a real world would be another matter, and now there's a real world to count.

![Bar chart on a scale where each step is ten times the last. Every block as a model: 56 million triangles. Buried blocks skipped, as in part 1: 12.8 million. Only the faces you can see, painted: 87,438. Neighbouring faces merged: 29,362.](/assets/images/swg-triangles.svg)

**First, draw faces and not blocks.** Most sides of most blocks press against another block. Only faces next to air or water get drawn, at two triangles each.

**Second, paint the pixels on.** A flat face needs a picture. I didn't want to draw new ones and have them drift away from the models, so the page makes them when it loads. It looks straight at each side of each Sculta model, reads the colour at 16 × 16 points, and saves that as a small image. Change a model, and its picture changes too.

![The same tree and slime drawn two ways. Left: part 1's models, where bark strips and leaf pixels stand out from the surface. Right: the painted version, with the same colours and patterns but flat.](/assets/images/swg-paint.jpg)

The models are on the left and the paint is on the right. You lose the small raised edges. My first try read only 8 × 8 points and all the logs came out bald, because the bark strips sit exactly between those points.

**Third, merge neighbours.** A flat lawn doesn't need two triangles per block. If faces next to each other show the same picture, one big rectangle can cover them all and repeat the picture. This is called *greedy meshing*, and [Mikola Lysenko's post from 2012](https://0fps.net/2012/06/30/meshing-in-a-minecraft-game/) is still the one to read.

![The same hillside twice with triangle edges drawn in white. Left: every block face has its own two triangles, so the ground is a dense grid. Right: long rectangles cover many blocks at once.](/assets/images/swg-merge.jpg)

## Did it matter?

I timed one frame from the starting position, where the camera sees part of the world:

| | Triangles on screen | Apple M5 | Software renderer |
| --- | --- | --- | --- |
| Part 1's models | 5.7 million | 6.3 ms | 1,375 ms |
| Visible faces | 37,000 to 39,000 | 2.8 ms | 23.8 ms |
| Merged faces | 11,000 to 12,000 | 2.1 ms | 14.7 ms |

At 60 frames a second you have 16.7 ms for each one. **On the M5, part 1's models were already fast enough.** I'd warned that the game could lag, and on this laptop it wouldn't have.

The last column is Chrome drawing without a graphics chip at all. It's the slowest case I could set up, not a stand-in for any particular phone. There, the old way takes over a second per frame and the new way just about keeps up. A real phone will land somewhere between the two columns, and I haven't measured one.

You can try this yourself. The Play panel has a **Drawing** section that switches between the three and times a frame.

## Chunks, for when things change

Merging has a price: a tree is no longer a set of blocks you can take away one by one. It's part of a bigger mesh. Building the mesh for the whole world takes about 76 ms, which you'd feel as a hitch on every hit.

So the world is cut into 64 **chunks** of 16 × 16 blocks, and each has its own mesh. Knock down a tree and only the chunks it touches are rebuilt. For a tree on a chunk border, that took 7.7 ms. Chunks also let the graphics chip skip everything behind the camera.

## What it doesn't do yet

- **The camera still gets blocked.** It no longer ends up inside a tree, which filled the whole screen with green, but a tree can stand between you and the slime. You see its outline through it.
- **Water doesn't flow.** It's placed once and stays there.
- **You can only break trees.** The ground is solid.
- **Crystals are scenery.** You can find them and climb on them, but not collect them.

[Part 4](/notes/2026-12-24-slime-world-part-4-caves-light-first-person) goes underground. It adds caves, darkness, and a key to switch between the view from behind and the slime's own eyes, which is also the proper fix for the camera.

## References

- [Slime world](/mocks/slime-world.html#play), and [its scripts](https://github.com/inotives/inotives.github.io/tree/master/scripts/mocks/slime-world), including the world test
- [Making maps with noise functions, Red Blob Games](https://www.redblobgames.com/maps/terrain-from-noise/)
- [Meshing in a Minecraft Game, Mikola Lysenko](https://0fps.net/2012/06/30/meshing-in-a-minecraft-game/)
- [three.js: DataArrayTexture](https://threejs.org/docs/pages/DataArrayTexture.html), which holds the block pictures
- [Slime world, part 2: physics, controls and knocking down a tree](/notes/2026-12-23-slime-world-part-2-physics-controls)
- [Slime world, part 1: set up Sculta and build the blocks](/notes/2026-12-22-slime-world-part-1-sculta-setup-block-models)

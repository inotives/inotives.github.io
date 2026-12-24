---
title: "Slime world, part 4: caves, light, and seeing through the slime's eyes"
date: 2026-12-24
series: game-dev-with-ai
series_order: 4
tags: [game-dev, procedural-generation, three-js, voxel, lighting, ai-agents, tutorial]
summary: "The slime goes underground. Press V to look through its eyes, find a way into one of about nine caves per world, and follow the lamps to crystals in the dark. 498 of 500 worlds had cave floors the slime could drop onto and never leave, so the generator repairs them. Light spreads block by block and is stored in one small 3D picture, which avoids adding about half as many triangles again."
---

[Part 3](/notes/2026-12-24-slime-world-part-3-generated-world) ended with an island, a camera that trees could block, and solid ground. Now there's something under it: [open Slime world](/mocks/slime-world.html#play).

![Inside a large dark cave. An amber lamp set in the rock lights the wall around it. Two crystals on the floor give off a weaker cyan light, and the far corners fade to black.](/assets/images/swc-cave.jpg)

Amber squares on the map are ways in. Press **V** for first person, or use the round button on a phone. That room is in seed 7, so you can [go and find it](/mocks/slime-world.html?seed=7#play).

## Two views, one slime

From behind, you can see where you'll land. In a tunnel, that view mostly shows you the ceiling. So the game has both.

![Two pictures from the same spot beside a stone hill. From behind: the slime on a grass ledge, with a crystal below it and an amber lamp at a cave entrance. First person: the same entrance seen at eye level, with a crosshair in the middle and blue sky above the hill.](/assets/images/swc-views.jpg)

The jumping and walking code didn't change at all. Both views share one number, the direction you're looking, and **W** always walks that way. The browser hands the mouse over to the game in first person, and **Esc** gives it back.

Attacks did change. From behind, the slime hits the nearest tree block in front of it. In first person it hits the one under the crosshair, up to 1.8 blocks away. You can now pick a leaf over your head, which the old attack couldn't reach.

### When something is in the way

The game walks along a line from the slime to the camera, block by block, and stops at the first solid one. What happens next depends on how much room it found:

![Three side views. With nothing in the way the camera sits up and back from the slime. With a block in the way it uses a steeper angle and looks over the top. In a low tunnel there is no room, so it moves to the slime's eyes until there is.](/assets/images/swc-camera.svg)

My first version only moved the camera closer. That was fine in caves and annoying outside, where any small slope behind the slime pushed the view into first person. Looking over the top fixed it.

To check, I had a script walk the slime from the start to three underground crystals while watching the camera. That's 50 seconds of walking. The view switched to first person only inside caves, never outside, and the camera was never inside a block.

## Digging with noise

Part 3 made hills from noise: random numbers, blended smoothly. Caves use the same idea with one more direction, so every block in the ground gets a number, not just every column.

How do you get a *tunnel* out of that? Take only the places where the number is close to its middle value. That gives you a thin wavy sheet. Do it again with a second noise, and you have two sheets. **Where two sheets cross, you get a line**, and a line through rock is a tunnel.

![Three maps of the same area from above. The first noise near its middle value makes wavy bands. The second makes different wavy bands. Where both are near the middle at once, only short winding pieces remain: the tunnels.](/assets/images/swc-noise.svg)

Larger rooms come from a third noise, wherever it's high. Then a few rules:

- Leave at least **two blocks of rock** between a cave and any lake. Water doesn't flow yet, so a cave that touched one would show a wall of water standing still.
- Leave a roof, so the ground above doesn't turn into a sieve.
- Give each cave a **way in**. The generator looks for the shortest straight staircase from the cave floor to open ground, and digs it.
- Fill in any cave that's tiny or that still can't be reached. Nobody would ever see it.

A typical world ends up with 9 caves and 12 ways in.

## Almost every world was a trap

In part 3, 57 of 500 worlds had a hollow the slime could drop into and not climb out of. Caves are full of drops. This time it was **498 of 500**, with about 1,800 bad spots in a typical world.

The repair is the one from part 3. Find every place the slime can get to but not come back from, raise that floor by one block, and check again.

![A side view through a real cave in seed 10, 46 blocks wide. The slime stands at an entrance on the grass. Below are two levels of open space, and 63 orange blocks along the lower floors show where the repair filled them in.](/assets/images/swc-slice.svg)

The orange blocks were open before. It flattens some of the drama out of the deepest caves, and I think that's a fair price for never having to restart because you fell in a hole.

After the repair, none of the 500 worlds has a trap and no cave touches water. The bot from part 3 also got a harder job, because up to 10 of the 24 crystals in each world are now underground. It reached all 240 in the first ten worlds, 90 of them in caves.

## Light that spreads

A cave lit like a meadow doesn't feel like a cave. Here is that room with and without the light from this part:

![The same cave twice. With daylight everywhere it is flat grey and every corner is visible. With light that spreads, the wall around the amber lamp is warm, the floor near the crystals is cyan, and the rest is dark.](/assets/images/swc-dark.jpg)

The method is the [one Minecraft uses](https://minecraft.wiki/w/Light), and it's mostly counting. Open sky is 15. Step sideways into a tunnel and it's 14, then 13, until it runs out. A lamp does the same from 14.

![A side view of a tunnel running into a hill from the left. Daylight is 15 outside and drops by one per block inside. The lamp at the right end gives 14 beside it and also drops by one per block going left, so the two lights overlap in the middle.](/assets/images/swc-light.svg)

The lamps are a new block, a glowing crystal set into the cave walls. Like every other model here, it's a [Sculta](/notes/2026-12-22-slime-world-part-1-sculta-setup-block-models) script:

```python
stone = box(1, 1, 1, z0=0) | mat("stone", color=(0.40, 0.38, 0.37), roughness=0.95)
amber = spots(17, 61) | mat("amber", color=(1.00, 0.70, 0.22), roughness=0.3, emissive=(1.00, 0.52, 0.10))
```

They're spaced so that light pools around them with dark stretches between. About 7% of the cave floor gets no light at all. It isn't pure black, because I left a faint glow everywhere so you can find the walls.

## Where do you keep the light?

The usual place is on each face: this face is 9, the next one is 8. That clashes with part 3's biggest saving. Neighbouring faces were merged into one big rectangle when they looked the same, and with light on them they mostly don't.

So the faces don't know about light here. It lives in **one small 3D picture**, one dot per block, and the graphics chip looks up the dot in front of whatever it's drawing.

| Seed 4, without water | Triangles |
| --- | --- |
| Light in a 3D picture | 35,626 |
| Light stored on each face | 52,904 |

Storing it on each face would take 48% more triangles. The picture has two other benefits. The chip blends between neighbouring dots for free, so light fades smoothly and not in squares. And I can store which blocks are solid in the same picture, which gives slightly darker corners where walls meet.

It isn't free to draw, though. One frame from the starting position:

| Merged faces | Apple M5 | Software renderer |
| --- | --- | --- |
| Part 3 | 2.1 ms | 14.7 ms |
| Part 4, with light | 2.4 to 2.7 ms | 19.2 ms |

On the M5 you won't notice. Chrome drawing without a graphics chip is now over the 16.7 ms you get at 60 frames a second, so on a machine like that the game would no longer keep up. I still haven't timed a real phone.

### A bug I wouldn't have seen

When you knock down a tree, the light under it changes. Redoing the whole world takes about 45 ms, which you'd feel. Light travels at most 15 blocks, so the game redoes only a square around the change, in about 2 ms.

I added a test that does it both ways and compares every block. They didn't match. A lamp standing *just outside* the square was being forgotten, so cave walls near a fallen tree would have gone dark for no visible reason. I'd never have spotted that by playing.

## What it doesn't do yet

- **You can't dig.** Only trees break.
- **Water still doesn't flow.**
- **Crystals still can't be collected.** You can find them, and now they light your way.
- **The way into a cave can be hard to spot** from a distance. The map helps more than the view does.
- **Touch controls are only tested in a simulated phone.** Tell me if the first-person button is in a bad place.
- **Making a world is slower:** about 0.2 seconds, up from 14 milliseconds. Nearly all of the new time goes on caves and their repair.

You can run every check in this post yourself:

```bash
node scripts/mocks/slime-world/world.mjs 500
```

[Part 5](/notes/2026-12-24-slime-world-part-5-digging-flowing-water) is digging and flowing water. The two-block wall around every lake is there for now. Once you can dig, you can knock it down.

## References

- [Slime world](/mocks/slime-world.html#play), and [its scripts](https://github.com/inotives/inotives.github.io/tree/master/scripts/mocks/slime-world), including the world test
- [Light, Minecraft Wiki](https://minecraft.wiki/w/Light), for the counting rule
- [Ambient occlusion for Minecraft-like worlds, Mikola Lysenko](https://0fps.net/2013/07/03/ambient-occlusion-for-minecraft-like-worlds/), on darker corners, and how they get in the way of merging faces
- [Data3DTexture, three.js docs](https://threejs.org/docs/pages/Data3DTexture.html)
- [Pointer Lock API, MDN](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_Lock_API), how a page asks for the mouse
- [Part 1: models](/notes/2026-12-22-slime-world-part-1-sculta-setup-block-models), [part 2: physics](/notes/2026-12-23-slime-world-part-2-physics-controls), [part 3: the world](/notes/2026-12-24-slime-world-part-3-generated-world)

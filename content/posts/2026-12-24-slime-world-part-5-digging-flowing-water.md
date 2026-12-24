---
title: "Slime world, part 5: digging, building, and water that flows"
date: 2026-12-24
series: game-dev-with-ai
series_order: 5
tags: [game-dev, voxel, water-simulation, three-js, testing, ai-agents, tutorial]
summary: "The slime can now dig, carry blocks and put them back, and lakes pour through any hole you make. Three small rules move all the water, using four spare bits per block. I flooded caves in 297 worlds, and every one settled within about 8 seconds and dried up completely once the hole was blocked. The tests also found lakes that had been leaking since part 3."
---

Since [part 3](/notes/2026-12-24-slime-world-part-3-generated-world), the lakes in this game have been blue blocks that never move. [Part 4](/notes/2026-12-24-slime-world-part-4-caves-light-first-person) even kept two blocks of rock around each one, so that no cave could touch the water. Now [you can knock that wall down](/mocks/slime-world.html#play).

![Seen from outside the island: a three-block-wide waterfall pours out of a hole in the dirt and stone edge and drops into empty space. The slime stands on the grass above it.](/assets/images/swd-falls.jpg)

That's seed 42, with a tunnel dug from a lake out through the edge of the island.

## Digging and building

**K** used to hit only trees. Now it breaks almost anything:

| Block | Hits |
| --- | --- |
| Sand, leaves | 1 |
| Grass, dirt | 2 |
| Log | 3 |
| Stone, glowing crystal | 4 |

In first person, you dig the block under the crosshair. From behind, you dig what's in front of the slime, and holding **C** as well digs straight down. Whatever you'd hit gets a thin outline, and cracks show how far along you are.

![First person view of a grass field. One block has a thin white outline and dark cracks. Along the bottom is a row of seven blocks with counts: grass, dirt, stone, sand, log, leaves and glowing crystal.](/assets/images/swd-dig.jpg)

Broken blocks go into a bag, and **F** or a right-click puts one back. I hadn't planned that for this part. But without it, there's no way to stop a leak or build yourself out of a hole. You can also pull a lamp out of a cave wall and take it with you.

Two things don't break. The crystals are being saved for part 6. And the lowest block in every column stays put, so you can't dig through the bottom of the world.

Is it possible to dig yourself into a spot you can't leave? The test script tried. It dug 12 blocks down, to the lowest layer, in 42 hits, then cut a staircase back up in 82.

### What one block costs

Taking out one block is one byte in an array. The work is in what depends on it:

![A map of three by three chunks, to scale, with one dug block. Its own chunk is redrawn, plus up to two neighbours. The light is redone in a square of 33 by 33 blocks around it. Eleven blocks are asked whether their water should move.](/assets/images/swd-update.svg)

On my M5 that takes about 3.6 ms, well inside the 16.7 ms you have for a frame. The two big parts, merged faces from part 3 and the light square from part 4, already worked this way for falling trees.

## Water in three rules

The water follows [Minecraft's](https://minecraft.wiki/w/Water), slightly simplified. Each block of water has a strength. A lake is 8, and it runs down from there:

![A side view of a lake spilling over two ledges. Water spreads at strengths 7, 6, 5, falls two blocks, spreads again from 7 down to 2, falls three blocks and spreads again from 7.](/assets/images/swd-rules.svg)

In code, a block works out what it should hold by looking only at its neighbours:

```js
if (wasLake)          return LAKE;
if (above is water)   return FALLING;
return max(strength of each side neighbour that is a lake or stands on something solid) - 1;
```

There's no list of rivers and no memory of where water came from. Five times a second, the blocks near a change ask themselves that question. If the answer is different from what they hold, they change, and their neighbours ask next. When nobody changes, the water costs nothing at all.

The strength needed somewhere to live. Back in part 3, I kept block types under 16 so each byte would have four bits free. This is what they were for. The whole world is still one byte per block.

**Lakes never run out.** That's a choice. Tracking real volume would let a cave fill to the roof, but it means moving water between thousands of blocks, and it can slosh for a long time before it settles. With these rules, you get streams and shallow pools.

![The same cave twice. Before: a dry stone floor with a small pit and a lamp. After two blocks were dug: a sheet of blue water covers the floor, coming down from the right.](/assets/images/swd-flood.jpg)

This cave is in [seed 21](/mocks/slime-world.html?seed=21#play). Two blocks of sand kept it dry, at the bottom end of the big lake on the map.

## Drying up is the harder half

Spreading is easy. When you block the leak, how does the water downstream find out?

It can't just ask "is there water next to me?" Two wet blocks side by side would answer yes for each other, forever. The numbers prevent that. Water can only be held up by a *stronger* neighbour, so without a lake behind it, the strongest block has nothing to lean on and has to drop.

![A stream in a trench after it is blocked, one row per move. The strengths 6, 5, 4, 3, 2, 1 drop in steps: first the 6 becomes 4, then the 5 becomes 3, and so on, until after six moves everything is dry.](/assets/images/swd-dry.svg)

For a moment, neighbours still prop each other up a bit, which is why the numbers zigzag. But each round they lose strength, and after six moves this stream is gone.

## Making it feel like water

- **Slopes.** Each corner of the surface takes the average height of the water around it, so blocks meet without steps. These faces can't be merged like the rest, but the biggest flood I saw was 217 blocks.
- **Movement.** The picture on the water slides the way it flows.
- **Currents.** A stream carries the slime at up to 1.6 m/s. You can still walk against it.
- **Wading.** Under part 2's rules, any water counts as swimming, and the slime couldn't jump properly in a puddle. Below strength 6 it now walks and jumps as on land.
- **Waterfalls.** They pull you down gently, and holding **Space** climbs them, slowly. It's a way out of a flooded cave.

One shortcut turned out well. Lakes dim the daylight a little, but I decided flowing water doesn't. So the light never has to be redone when water moves, and one move of a flood takes about 1.2 ms, including rebuilding its shapes.

## What the tests found

For each world, the script finds the shortest dig from a lake to a cave, floods it, then blocks the hole again:

| 300 worlds | Typical | Most |
| --- | --- | --- |
| Blocks of water in the flood | 50 | 217 |
| Time to settle | 3.8 s | 8.2 s |
| Time to dry up | 5.4 s | 12.2 s |

Three of the 300 had no cave low enough to flood. In the other 297, the water settled, dried up completely, and left the world exactly as it was once the blocks were put back.

I also wanted to know the water ends up in the *right* place. So the script works out the answer a second way, layer by layer from the top, with no time involved. The two have to match on every block, and also when the blocks are updated one by one in a random order. They do.

Two of the things it caught are worth telling.

**Some lakes were already leaking.** Before digging anything, the script asks every block in a new world whether its water wants to move. In 2 of the first 150 worlds, one did. The island's underside curves up towards the edge, and there it was higher than the bottom of a lake, so one block of water was open to the side. It had been like that since part 3, and nobody could notice while water stood still.

**My test had a hole in it.** When you dig under a stream, the water falls there and the rest of the stream should dry up. That needs an extra rule about which blocks to ask. I deleted the rule to see the test fail, and it passed. The random digging almost never hit ground under running water. Now half of it aims there, and without the rule the test fails.

I'll keep doing that. A test you've never seen fail hasn't told you much.

## What it doesn't do yet

- **Reloading resets the world.** Your tunnels aren't saved.
- **Caves don't fill up.** Water covers floors, and that's all.
- **Water doesn't look for the nearest drop.** Minecraft's heads for a ledge up to four blocks away. Mine spreads evenly.
- **Sand doesn't fall.** Neither does anything else except trees.
- **Without a graphics chip it's still too slow** for 60 frames a second. That was true in part 4, and this part didn't make it better or worse.
- **Touch controls are only tested on a simulated phone.** There are now five buttons, a stick and a bag on that screen, so tell me if it's too crowded.

You can flood all the worlds yourself:

```bash
node scripts/mocks/slime-world/water.mjs 300
```

[Part 6](/notes/2026-12-24-slime-world-part-6-crystals-dark-slimes) makes it a game: something to collect, something to run from, and sound.

## References

- [Slime world](/mocks/slime-world.html#play), and [its scripts](https://github.com/inotives/inotives.github.io/tree/master/scripts/mocks/slime-world), including the water test
- [Water, Minecraft Wiki](https://minecraft.wiki/w/Water), for how far it flows, how fast, and how it picks a direction
- [Fluid, Minecraft Wiki](https://minecraft.wiki/w/Fluid), on source blocks and flowing blocks
- [DataArrayTexture, three.js docs](https://threejs.org/docs/pages/DataArrayTexture.html), where the block pictures live
- [Part 1: models](/notes/2026-12-22-slime-world-part-1-sculta-setup-block-models), [part 2: physics](/notes/2026-12-23-slime-world-part-2-physics-controls), [part 3: the world](/notes/2026-12-24-slime-world-part-3-generated-world), [part 4: caves and light](/notes/2026-12-24-slime-world-part-4-caves-light-first-person)

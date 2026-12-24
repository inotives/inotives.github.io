---
title: "Slime world, part 6: crystals to find, and dark slimes that hate the light"
date: 2026-12-24
series: game-dev-with-ai
series_order: 6
tags: [game-dev, voxel, pathfinding, web-audio, indexeddb, testing, ai-agents, tutorial]
summary: "Five parts in, the slime finally has something to do. There are 24 crystals to find, enemies in the caves that won't step into lamplight, sounds made from code, and a world that's still there after a reload. A bot played 100 worlds to the end to check that every one can be won. It lost all its hearts in 10 of them when it never fought back."
---

After [part 5](/notes/2026-12-24-slime-world-part-5-digging-flowing-water), you could dig, build and flood a cave. But there was no reason to go into one. Now [there is](/mocks/slime-world.html#play), and something lives down there.

![First person view in a dark cave. Five purple see-through slimes with glowing orange eyes stand close together where the lamplight ends. The bar at the bottom shows five full hearts and 0 of 24 crystals.](/assets/images/swe-edge.jpg)

I'm standing in lamplight here. All five want to get to me, and none of them will take the last two steps.

## The rules

- Find all **24 crystals**. Up to 10 of them are in caves. Walk into one to collect it.
- You have **5 hearts**. A dark slime's touch costs one, and so does falling off the island. Each crystal gives one back.
- With no hearts left, you go back to the start. You keep your crystals and your bag.
- **K** hits dark slimes too. Three hits beat one, and another shows up somewhere else 45 seconds later.
- There's a clock, and a best time for every seed.

If you'd rather build in peace, a **Peaceful** switch in the panel turns off the dark slimes and the hearts. It has its own best time.

## Light is the safe zone

Since part 4, every open block has known how much daylight and lamplight reaches it, from 0 to 15. That was only for drawing. Now it's a rule: dark slimes stay where the light is 7 or less, and they can't hurt you above that.

A lamp gives 14 and loses 1 per block, so one lamp keeps about seven blocks around it safe. In part 5 you could already pull lamps out of cave walls and carry them. I hadn't planned what for. Now they're the most useful thing in your bag.

You can use it to attack, too. Put a lamp down next to a dark slime, or open the roof above it, and it has a second and a half to get out before it melts.

The crystals glow as well, but that light doesn't count. If it did, every crystal would come with its own safe spot.

## One map for all of them

How does a dark slime find its way to you through a cave? The usual answer is a path search for each enemy. With ten of them, that's ten searches, and you've moved before they're done.

Turn it around. Start at your feet and spread outwards, writing on each floor block how many steps away it is:

![Part of a real cave in seed 7, seen from above, as a grid of 17 by 8 blocks. The player's block is in the middle. Every dark floor block holds its number of steps from the player, up to 13 in this view. 26 orange blocks are lit by lamps and have no number.](/assets/images/swe-map.svg)

Each dark slime then only has to look at the blocks beside it and step to a lower number. Roguelike developers call this a [Dijkstra map](https://www.roguebasin.com/index.php/The_Incredible_Power_of_Dijkstra_Maps). Where the numbers jump, like the 7 next to a 4, there's a step too high to climb.

The map is redone five times a second and stops 18 steps out. It takes about 0.1 ms, for one dark slime or for all ten. Because it's always fresh, your digging and building count at once. Wall yourself in, and no number leads to you any more.

When you stand in the light, the map covers lit ground as well, but they still won't step on it. So they come as close as they can, and wait. That's the picture at the top.

They move with the same physics code as you do. Water carries them off, and a hit can knock them over an edge.

## Sounds without files

There isn't a single audio file in the game. Every sound is built from two parts, using the browser's Web Audio: a tone that slides up or down, and a short burst of noise through a filter.

| Sound | How it's made |
| --- | --- |
| Digging sand | Noise around 2,600 Hz, wide |
| Digging a log | Noise around 520 Hz, narrow, so it rings a little |
| Jump | A tone from 210 up to 430 Hz |
| Crystal | Three notes, 70 ms apart, higher with each one you find, then starting over after five |
| Dark slime noticing you | A rough tone from 95 up to 210 Hz |
| Running water | One endless loop of noise, louder the more flowing water is near |

Sounds in the world come from the left or right, so you can hear a dark slime hopping towards you before you see it.

I had Claude write this, and it can't hear. What it could do is render every sound to numbers and compare the loudest points. In the first version, hitting a log was 25 times quieter than the crystal chime. It's now about 4 times. Whether it sounds *good* is up to your ears and mine. **M** turns it off.

## Saving only what changed

A world is 720,896 blocks, one byte each. But the seed can make it again in about a quarter of a second. So a save only holds the blocks that are different now: where, and what's there. That's four bytes for each. Dig out 500 blocks and it's 2 KB.

The rest is small: where you are, your bag, hearts, crystals and time. It's stored in your browser with IndexedDB every five seconds while you play, and nothing is sent anywhere. Each seed has its own save, so you can leave a world and come back to it.

Water needed one extra thing. If you reload in the middle of a flood, the blocks alone don't say which water was still moving. So the list of blocks waiting for their next move is saved too, and the flood carries on where it stopped.

There's a catch with this kind of save. If I ever change how worlds are made, your tunnel could end up inside a mountain. So each save includes a checksum of the untouched world. If it doesn't match any more, the game tells you and starts fresh.

## Can you win?

A bot plays every world to the end, with the real physics and the dark slimes on. It walks to the nearest crystal it can reach, then the next one. It never digs, and it never uses a lamp.

| 100 worlds | Fights back | Never fights |
| --- | --- | --- |
| Found all 24 crystals | 100 | 100 |
| Times hurt, typical | 1 | 5 |
| Times hurt, most | 5 | 14 |
| Worlds where it ran out of hearts | 0 | 10 |

It takes the bot about 4 minutes per world, but it knows where everything is and never gets lost. You'll need longer.

So the enemies aren't very dangerous if you hit back. I left it there. The caves should make you nervous, not make you quit.

On every step, the script also checks that no dark slime is inside a block, appears near you, or walks into the light.

### Trying to break it

After part 5, I promised to see each test fail. So I broke seven rules on purpose, one at a time. The test caught five.

One it missed was a rule against cutting corners through the light. It turned out nothing needed that rule, so I deleted it.

The other was the main one: dark slimes hurting you in the light. In my test, you stood on a lamp from the start, so they never came close enough to touch you. The new version turns the lamp on when one is already touching you, and now it fails when it should.

It also went wrong the other way. The test said a dark slime in seed 57 had walked into the light, but it was standing still. The bot had just taken a crystal. Crystals are solid, so with it gone, lamplight came through to where the slime stood. The light had walked into *it*.

## What it doesn't do

- **Peaceful can't be undone for a run.** Switch it on once and your time counts as a Peaceful one.
- **Dark slimes aren't saved.** After a reload, they start in new places.
- **Clearing your browser's data deletes your worlds.** There's no export.
- **Dark slimes don't swim after you.** Get into water and they lose track of you.
- **Not tested on a real phone**, only a simulated one.

You can let the bot play too. A hundred worlds take about a minute on my M5:

```bash
node scripts/mocks/slime-world/game.mjs 100
```

The game now has a beginning and an end. What I'd like next is a reason to dig for something other than crystals: a proper inventory, and things to craft. That's [part 7](/notes/2026-12-24-slime-world-part-7-crafting).

## References

- [Slime world](/mocks/slime-world.html#play), and [its scripts](https://github.com/inotives/inotives.github.io/tree/master/scripts/mocks/slime-world), including the bot
- [The Incredible Power of Dijkstra Maps, RogueBasin](https://www.roguebasin.com/index.php/The_Incredible_Power_of_Dijkstra_Maps), on one map for many enemies
- [Web Audio API best practices, MDN](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices), including why sound has to wait for a key or a tap
- [IndexedDB API, MDN](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API), where the saves live
- [Light, Minecraft Wiki](https://minecraft.wiki/w/Light), where monsters also need the dark to appear
- [Part 1: models](/notes/2026-12-22-slime-world-part-1-sculta-setup-block-models), [part 2: physics](/notes/2026-12-23-slime-world-part-2-physics-controls), [part 3: the world](/notes/2026-12-24-slime-world-part-3-generated-world), [part 4: caves and light](/notes/2026-12-24-slime-world-part-4-caves-light-first-person), [part 5: digging and water](/notes/2026-12-24-slime-world-part-5-digging-flowing-water)

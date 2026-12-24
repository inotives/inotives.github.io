---
title: "Slime world, part 7: crafting, and what I learned from building the whole game"
date: 2026-12-24
series: game-dev-with-ai
series_order: 7
tags: [game-dev, voxel, crafting, sculta, testing, ai-agents, tutorial]
summary: "The last part. Press E and turn logs, stone and sand into five things: planks, bricks, a lantern, a pickaxe and a sword. The recipes were the easy bit. The work was in thin lines that vanished from the new blocks, keeping old saves alive, and a bot that kept digging itself into holes. At the end, I look back at all seven parts."
---

At the end of [part 6](/notes/2026-12-24-slime-world-part-6-crystals-dark-slimes), I wanted a reason to dig for something other than crystals. Press **E** in the [game](/mocks/slime-world.html#play) and there are five.

![A small hut on the grass next to a lake. It has log corners, plank walls and a stepped plank roof, a stone brick floor and base, and two glowing lanterns above the door. The slime stands beside it.](/assets/images/swh-hut.jpg)

A script placed the blocks for this picture, but it only uses blocks you can dig up or make.

## Five recipes

| Item | Made from | What it does |
| --- | --- | --- |
| 4 planks | 1 log | Building block |
| 4 stone bricks | 4 stone | Building block |
| Lantern | 2 planks, 2 sand | A light you can make |
| Pickaxe | 3 planks, 5 stone | Stone, bricks and cave lamps break in 2 hits, not 4 |
| Sword | 2 planks, 3 stone | Dark slimes take 2 hits, not 3 |

There's no grid to arrange things in. You see what each item needs, how much you have, and a button:

![The bag and crafting menu. The bag holds 21 dirt, 17 stone, 6 sand, 1 log and 2 planks. Below are the five recipes, each with its ingredients and a Make button. The pickaxe can't be made: planks are at 2 of 3, in red.](/assets/images/swh-menu.jpg)

The game waits while the menu is open, so nothing sneaks up on you. On a phone, there's a **Bag** button next to the hearts.

The lantern matters most. Until now, light came from cave lamps, and a cave only has so many. Lanterns are weaker: one keeps dark slimes away for 4 blocks, a cave lamp for 7. But you can make as many as you like. Tools never wear out, because I didn't want to add a chore.

## Three new blocks, and lines that vanished

The new blocks are [Sculta](https://github.com/wrong-nebula/sculta) scripts, like the ones in [part 1](/notes/2026-12-22-slime-world-part-1-sculta-setup-block-models). A plank block is a box with dark gaps between the boards.

But the game doesn't draw those models directly. Since part 3, it makes a small picture of each face first, by looking at the model in 16 × 16 points. My gaps were 5 cm wide, and the points are 6.25 cm apart:

![Two close-ups of a plank with sample points 6.25 cm apart. On the left, a 5 cm gap centred at 25 cm sits between two points, so the drawn picture is plain wood. On the right, a 6 cm gap centred at 21.9 cm covers one point, so the picture has one dark pixel.](/assets/images/swh-grid.svg)

Most of the lines would have fallen between two points and disappeared. The model would look right in the Models tab and plain in the game. Moving each line onto a point fixed it.

## Old saves still work

People may have saved worlds from part 6. Two decisions made there paid off:

- **Blocks go into the save by name**, so "planks" could join the list without shifting anything.
- **The checksum** of the untouched world tells the game whether a save still fits. I compared 60 worlds from before and after this change, and all 60 were identical.

The new test also keeps the checksums of four worlds. If I ever change the generator by accident, it fails before anyone loses a tunnel.

There's room for three more kinds of block. The type gets four bits of each byte, so there are 16 values, and 13 are now taken, counting air.

## Can everything be made?

First, the recipes themselves. Could some loop of crafting give you more than you put in? The test gives every item a worth, then crafts at random about 15,000 times. The total never goes up.

Then a bot starts with nothing in 200 worlds. It has to find a tree, sand and stone, dig what it needs with the real physics, and make all five. It managed in every one, in 36 seconds of play for a typical world and 55 at most. It knows where everything is, so expect to take longer.

Getting there took a few tries, and all of the failures were the bot's own:

- It planned its next walk while still falling into the hole it had just dug.
- It dug two blocks of sand from the same spot, and couldn't jump out of a pit two deep.
- It dug straight down for stone in places that were mostly dirt.

A player would shrug and dig a step. But I checked the last failing world anyway, in case it really was missing something. It had 155 logs, 212 blocks of sand and 2,912 of stone within reach.

As in part 6, I then broke eight things on purpose. The test caught seven. The one it missed let you make the same tool twice and lose the materials. It catches that now too.

## Looking back

That's the whole game, in seven parts:

1. [Models](/notes/2026-12-22-slime-world-part-1-sculta-setup-block-models): blocks and a slime from short scripts
2. [Physics](/notes/2026-12-23-slime-world-part-2-physics-controls): moving, jumping, knocking down trees
3. [The world](/notes/2026-12-24-slime-world-part-3-generated-world): a 128 × 128 island from a seed
4. [Caves](/notes/2026-12-24-slime-world-part-4-caves-light-first-person): light, and seeing through the slime's eyes
5. [Water](/notes/2026-12-24-slime-world-part-5-digging-flowing-water): digging, building and floods
6. [The game](/notes/2026-12-24-slime-world-part-6-crystals-dark-slimes): crystals, enemies, sound, saving
7. Crafting

It's one HTML file of about 1,900 lines, plus the models, with three.js for the drawing and no game engine. Claude wrote the code. I decided what to build, played it, and said what felt wrong.

Three things I'd do again:

**Keep the rules apart from the drawing.** Everything that decides what happens sits in one block that never touches the screen. That's why a script can play 100 worlds in a minute. An agent can't feel whether a jump is good, but it can measure one.

**Let a bot play.** Most of the bugs I'm glad we found came from bots and random worlds, not from looking at screenshots. In part 4, 498 of 500 test worlds had a spot you could fall into and never leave, until the generator learned to repair them.

**Break the code to test the test.** I only started this in part 5, and it found a hole in the tests in every part since.

The part no script could do was the feel. The hearts were too small, and the controls hint was in the way. Every test passed with both. It took someone playing to see it.

## What I left out

- **Sand doesn't fall**, and caves don't fill up with water.
- **There's no night**, and only one kind of enemy.
- **Saves can't be exported.** They live in one browser.
- **Without a graphics chip**, it still can't reach 60 frames a second.
- **I haven't tested it on a real phone**, only a simulated one.

To run the crafting test yourself:

```bash
node scripts/mocks/slime-world/craft.mjs 200
```

## References

- [Slime world](/mocks/slime-world.html#play), and [all its scripts and models](https://github.com/inotives/inotives.github.io/tree/master/scripts/mocks/slime-world)
- [Sculta](https://github.com/wrong-nebula/sculta), which turns the scripts into 3D models
- [three.js](https://threejs.org), which draws them
- [Crafting, Minecraft Wiki](https://minecraft.wiki/w/Crafting), for how the original does it, with a grid

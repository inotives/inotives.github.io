---
title: "Slime world, part 2: physics, controls and knocking down a tree"
date: 2026-12-23
series: game-dev-with-ai
series_order: 2
tags: [game-dev, physics, three-js, collision, ai-agents, voxel, controls, tutorial]
summary: "The slime can move now: W, A, S, D to walk, Space to jump, K to attack, and three hits bring down a tree. This part writes the physics by hand, without an engine: a fixed time step, collision one direction at a time, two small cheats that make jumping feel fair, and a rule for what holds a tree up. The same code runs in the browser and in a Node script, so every number here is measured: a jump goes 1.29 m up and 3.22 m along, and those two numbers decide what the terrain in part 3 can look like."
---

[Part 1](/notes/2026-12-22-slime-world-part-1-sculta-setup-block-models) ended with a slime hopping on the spot. Now you can play it: [open Slime world on the test course](/mocks/slime-world.html#course).

| Key | What it does |
| --- | --- |
| **W A S D** | Walk. W is always away from the camera |
| **Space** | Jump |
| **K** | Attack. Hold it to keep hitting |
| **Drag** | Turn the camera |

On a touch screen you get a stick and two buttons instead.

Walk up to a tree and hit the trunk three times. Then try the stone platforms to the east, where the gaps get wider as you go.

![The island seen from above at an angle, with the green slime standing between a grassy hill and a blue pond. There are two trees, and to the right the first stone platforms of the test course, labelled gap of 1 and gap of 2.](/assets/images/swp-play.jpg)

The plan in part 1 was to do movement and a bigger world together. I split them, because how high and how far the slime jumps decides how tall a step or how wide a gap can be. Terrain comes next.

## Do you need a physics engine?

Not for this. Everything in the game is a box, every box except the slime sits on a grid, and nothing rotates. To find out what the slime is touching, you look up the few grid cells it overlaps.

An engine like [Rapier](https://rapier.rs/docs/user_guides/javascript/rigid_bodies) is worth adding when things tumble, roll, stack or hang from each other. It also has a [ready-made character controller](https://rapier.rs/docs/user_guides/javascript/character_controller) that handles slopes and stairs. We have neither. If a later part needs a trunk that topples sideways, I'll look at it again.

What we have instead is one block of plain JavaScript, 136 lines including the island's layout, with no three.js in it. Claude Opus 5.6 wrote it in Claude Code, as it did the models. Keeping the drawing code out means a [Node script](https://github.com/inotives/inotives.github.io/blob/master/scripts/mocks/slime-world/physics.mjs) can pull the same lines out of the page, run them without a browser and measure what they do:

```bash
node scripts/mocks/slime-world/physics.mjs
```

I'd do this in any game an agent helps you write. An agent can't feel whether a jump is right, but it can run a test that says it's 1.29 m high.

## Step 1: always move time by the same amount

Physics in a game is a loop: add gravity to the speed, add the speed to the position, repeat. The easy version does that once per screen frame. Then the game plays differently on different screens.

![Two bar charts of what happens if the physics takes one step per screen frame. Jump height: 1.17 metres at 20 frames per second, 1.23 at 30, 1.29 at 60, 1.32 at 120, 1.32 at 144 and 1.33 at 240. Share of falls at 20 metres per second that go through a floor one metre thick: 0 percent with steps of 17, 33 and 50 milliseconds, 9 percent at 100, 49 percent at 150 and 65 percent at 250.](/assets/images/swp-frame-rate.svg)

On a 240 Hz monitor you'd jump 17 cm higher than on a machine struggling at 20 frames a second. The second chart is worse. If the page freezes for a quarter of a second while you're falling fast, one step moves you 5 metres, and the slime can go straight past the floor without ever touching it.

The fix is old and well described in [Fix Your Timestep](https://gafferongames.com/post/fix_your_timestep/). Save up real time, and spend it in steps of exactly 1/60 of a second:

```js
play.left += Math.min(sec, 0.1);            // real time since the last frame
while (play.left >= RULES.step) {
  stepPlay();                               // always 1/60 s
  play.left -= RULES.step;
}
```

The `Math.min` matters. After a long freeze it throws the extra time away, so the game doesn't have to run hundreds of steps to catch up.

There's usually a bit of time left over, so the slime is drawn part of the way between the last two steps. Without that, movement looks jerky on a 144 Hz screen.

## Step 2: collide one direction at a time

The slime's collision box is 0.9 m wide and 0.8 m tall. If it walks diagonally into a wall, it should slide along it. You get that for free by moving in one direction, fixing any overlap, and only then moving in the next.

![Three drawings seen from above. 1: the slime wants to move diagonally into a wall. 2: it is moved sideways only, overlaps the wall, and is pushed back to the wall face. 3: it is moved forward only, nothing is in the way, so it slides along the wall.](/assets/images/swp-axes.svg)

Sideways, forward, then up or down. The last one also answers "am I on the ground?": you are if you were moving down and something stopped you.

This works because a step is always short. At its top speed of 20 m/s the slime falls 33 cm per step, which can't skip a block that's a metre thick.

To check it, the script walks the slime around the real map at random for a million steps, about four and a half hours of play, and looks for any moment when it's inside a block. It found none.

## Step 3: a jump you can plan around

You could set gravity and jump speed by trying numbers until it feels right. I find it easier to say what the jump should do and work backwards. I asked for 1.35 m up, reached in 0.36 seconds:

```js
const GRAVITY = (2 * 1.35) / 0.36 ** 2;   // 20.8 m/s², about twice Earth's
const JUMP    = (2 * 1.35) / 0.36;        // 7.5 m/s
```

Twice Earth's gravity sounds wrong. With the real value, the same jump would take over a second, and the slime would seem to float.

![A running jump drawn to scale from the side. It goes 1.29 metres up and 3.22 metres along, and takes 0.72 seconds. It crosses a gap of three blocks. It clears a step of one block but not of two.](/assets/images/swp-jump.svg)

The measured height is 1.29 m, not 1.35, because sixty steps a second only approximate a smooth curve. It's the same 1.29 on every screen, so I left it. It clears one block with room to spare and never clears two.

### Two cheats that make it fair

People press Space slightly too late, or slightly too early, and blame the game. The developers of Celeste wrote up [the small ways they forgive you](https://www.maddymakesgames.com/articles/celeste_and_forgiveness/index.html), and I've used two:

- **Grace after an edge.** For 0.1 seconds after you walk off a block, you can still jump. This is often called coyote time.
- **Remembered presses.** If you press Space up to 0.12 seconds before landing, the jump happens when you land.

I measured the first one on the test course by trying a jump at every 5 mm of the run-up:

![Bar chart of how long the window to press jump is, in milliseconds, without and with a 0.1 second grace period. Gap of 1: 683 and 720. Gap of 2: 467 and 567. Gap of 3: 250 and 350. Gap of 4: 17 and 117. A gap of 5 cannot be crossed either way.](/assets/images/swp-gaps.svg)

Look at the gap of 4. Without the grace period you'd have 17 milliseconds to get it right, a single step. With it you have 117, which is hard but possible.

### Making it look like slime

None of this touches the physics. The slime squashes when it lands and stretches when it takes off, using a small spring. The core trails behind the jelly as it moves. It blinks. Part 1 kept those parts separate for this.

There's also a round shadow straight below it, and that one is for you. Without it, it's hard to tell where you'll land.

## Step 4: attack

K checks a box in front of the slime, as wide as the slime and 60 cm deep, and hits the nearest tree block inside it. A log takes three hits, leaves take one, and ground blocks don't break. Tick "Show the collision box and the attack box" in the panel to see both boxes.

My first version of the attack box was only 50 cm wide, and it had a bug the tests didn't catch. If you walked into a trunk slightly off centre, the trunk stopped you but your attack missed it. I only saw it when I drove the slime up to a tree in the browser. The box is now the slime's full width, and the script checks that wherever a trunk blocks you, you can hit it.

## Step 5: what holds a tree up

Break the bottom log and the rest of the tree shouldn't hang in the air. The rule is short: **a tree block stays up if you can get from it to a log standing on the ground by going through other tree blocks.** After each break the game starts at the logs on the ground, visits everything connected to them, and drops whatever it didn't reach.

![Three drawings of a slice through a tree of 26 blocks. Before: every log and leaf block connects to the bottom log, which stands on the ground, so all are held up. Third hit: the bottom log is gone. Next step: no remaining block links to the ground, so all 25 are loose and fall.](/assets/images/swp-tree.svg)

The loose blocks fall straight down with the same gravity as the slime, and burst into small cubes when they hit something. The cubes bounce a little and disappear.

![Three frames of the slime at a tree. First the tree is standing. Then the bottom log is gone and the whole tree is dropping. Then it is a cloud of small green and brown cubes on the grass.](/assets/images/swp-tree-falls.jpg)

You don't have to start at the bottom. Jump and hit the second log, and the bottom one stays standing while the rest comes down. I didn't write anything for that case; the rule covers it.

## What it doesn't do yet

- **Falling blocks go through the slime.** They don't hurt it or push it.
- **The camera doesn't avoid trees.** You see a faint outline of the slime through whatever is in the way, which is cheaper than moving the camera.
- **Broken trees leave nothing behind.** There's nothing to collect. The Reset world button brings them back.
- **Touch controls are lightly tested.** I tried them at phone size in a desktop browser, not on a real phone.

The models are also still the expensive ones from part 1.

## What this means for part 3

The terrain now has rules to follow, and they came out of a test:

| Terrain | What the slime can do |
| --- | --- |
| A step of 1 block | Clears it |
| A step of 2 blocks | Can't. It needs a ledge halfway |
| A gap of up to 3 | Comfortable |
| A gap of 4 | Hard. Good for hiding something |
| A gap of 5 | Impossible, so it works as a border |

[Part 3](/notes/2026-12-24-slime-world-part-3-generated-world) will generate a bigger world that follows this table, and deal with the triangle count, which that world will force. Crystals and a goal come after that.

## References

- [Slime world, test course](/mocks/slime-world.html#course)
- [Slime world scripts, including the physics test](https://github.com/inotives/inotives.github.io/tree/master/scripts/mocks/slime-world)
- [Slime world, part 1: set up Sculta and build the blocks](/notes/2026-12-22-slime-world-part-1-sculta-setup-block-models)
- [Fix Your Timestep, Glenn Fiedler](https://gafferongames.com/post/fix_your_timestep/)
- [Celeste & Forgiveness, Maddy Thorson](https://www.maddymakesgames.com/articles/celeste_and_forgiveness/index.html)
- [Rapier: rigid bodies](https://rapier.rs/docs/user_guides/javascript/rigid_bodies) and [character controller](https://rapier.rs/docs/user_guides/javascript/character_controller)
- [MDN: KeyboardEvent.code](https://developer.mozilla.org/en-US/docs/Web/API/KeyboardEvent/code), which is how W, A, S and D stay in the same place on other keyboard layouts
- [three.js: InstancedMesh](https://threejs.org/docs/#api/en/objects/InstancedMesh)

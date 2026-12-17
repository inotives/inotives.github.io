---
title: "Game dev with AI: the engines, the process and where the assets come from"
date: 2026-12-17
series: game-dev-with-ai
series_order: 1
tags: [game-dev, ai-agents, godot, roblox, unity, unreal-engine, mcp, game-assets, claude-code]
summary: "The first note in a series on building games with AI agents. Roblox Studio has an MCP server built in, Unreal 5.9 ships one as experimental, Unity's is free through its CLI, and Godot leaves it to community plugins. I compare what each engine gives an agent and what it asks of your computer, measured against my 32 GB Mac mini M6, walk the process from one-page idea to store page, and list where art and sound come from, free libraries first, with the licence traps in the AI generators. Agents solve about half of gameplay-logic tasks on a Godot benchmark and a third of the 2D art ones, and nobody I read got an agent to tell them whether a game was fun."
---

I want to build games with AI agents, and I want to write down how it goes. This is the first note in a new series, and it's the map: which engines an agent can drive, what the process looks like when an agent does most of the typing, and where the art and sound come from. The next notes are for building.

I haven't built anything for this one. I read the engine makers' docs, the licence pages, one benchmark paper and three accounts from people who built games this way. Where I couldn't open a source, I say so.

Short version:

1. **Every big engine now has a way in for agents.** Roblox, Unity and Unreal ship their own. Godot leaves it to the community.
2. **Agents are better at rules than at pictures.** On a Godot benchmark they solved 51% of gameplay-logic tasks and 33% of 2D graphics tasks, on average.
3. **Getting a game to run is quick. Getting it fun isn't.** All three builders hit a limit that more code didn't fix.
4. **Start with free asset packs.** Generators are useful for gaps, but several free tiers don't let you sell what you make.
5. **I'd start in Godot**, for reasons that have more to do with text files than with graphics. It also runs on almost anything: 4 GB of memory is the minimum, against 16 GB for Unreal on a Mac.

## The engines, from an agent's point of view

The usual engine comparison is about graphics, price and which language you like. When an agent does the typing, two other questions matter more. Can it change the game without clicking through an editor? And can it see the result?

![Diagram of the two ways a coding agent reaches a game engine. Route 1, files and command line: the agent edits scripts and text scene files, then runs the engine without a window to check, test and export. Godot and browser engines such as Phaser and three.js suit this route. Route 2, MCP into a live editor: the agent calls tools that add objects, change properties and press play inside the open editor. Roblox Studio has this built in, Unreal 5.9 ships it as experimental, Unity offers it free through its command line tool, and Godot gets it from community plugins. Both routes lead to the running game, which sends screenshots, logs and test results back to the agent. A person plays the build and decides whether it is fun.](/assets/images/gda-agent-routes.svg)

MCP, the Model Context Protocol, is the standard plug between an agent and an outside tool. Here the outside tool is the game editor.

| Engine | You write | Cost | How an agent gets in |
|---|---|---|---|
| [Godot 4.8](https://godotengine.org/download/) | GDScript, C# | Free, MIT licence | Text files and the command line; community MCP plugins |
| [Roblox Studio](https://create.roblox.com/docs/studio/setup) | Luau | Free | Built-in Assistant and [built-in MCP server](https://create.roblox.com/docs/studio/mcp) |
| [Unity 6](https://unity.com/features/ai) | C# | Free under $200K a year in revenue or funding, then Pro from $2,310 a year | Official CLI and MCP server, both free; in-editor assistant is extra |
| [Unreal 5.9](https://forums.unrealengine.com/t/unreal-engine-5-9-released/2880274) | Blueprints, C++ | 5% of revenue above $1M (second-hand, see below) | Official MCP server (experimental) and Unreal Assistant |
| [Phaser 4](https://github.com/phaserjs/phaser) | JavaScript, TypeScript | Free, MIT licence | It's a web project; 33 official agent skills |
| [three.js](https://threejs.org) | JavaScript, TypeScript | Free, MIT licence | It's a web project |
| [GDevelop](https://gdevelop.io/pricing) | No code | Free, MIT licence; paid plans add AI credits | AI built into the editor, 40 free credits a month |

**Godot** is the easiest to drive from outside. Its scene files are text, which the [docs](https://docs.godotengine.org/en/stable/engine_details/file_formats/tscn.html) call "mostly human-readable", so an agent can read and edit a level the way it edits code. It also runs without a window: `godot --headless` can run scripts and [export a build](https://docs.godotengine.org/en/stable/tutorials/editor/command_line_tutorial.html). For live-editor control there are two popular community servers, both MIT licensed. [godot-ai](https://github.com/hi-godot/godot-ai) (4.2K stars, 47 tools, Godot 4.7 or later) works inside the running editor, takes screenshots and runs tests. [godot-mcp](https://github.com/Coding-Solo/godot-mcp) (7.1K stars) is simpler, works through the command line, and hasn't had a commit since April.

The Godot project itself doesn't want AI-written code. Its [June policy](https://godotengine.org/article/contribution-policy-2026/) says "we require all code to be human authored", because reviewers can't keep up with the pull requests coming in. That's about contributions to the engine. The [licence](https://godotengine.org/license/) says its terms don't apply to the content you make with it, so your game is your business.

**Roblox Studio** has gone furthest in building AI into the editor. The Assistant answers questions, generates content and edits your place directly, and its [Planning Mode](https://create.roblox.com/docs/assistant/guide) shows you the steps before it runs them. The MCP server sits in the same menu, so Claude Code, Codex or Cursor can drive Studio too. I counted 33 tools on the docs page. They cover script edits, mesh, material and animation generation, starting and stopping a playtest, moving the character and taking a screenshot. That last group means the agent can play what it made.

Roblox is also a platform, and that changes the deal. Your game lives there, and you earn Robux that convert to money at [$0.0038 each](https://create.roblox.com/docs/en-us/production/monetization/developer-exchange.md), or $114 for the minimum cash-out of 30,000. It also hands generation to players: in February it opened a [beta](https://about.roblox.com/newsroom/2026/02/accelerating-creation-powered-roblox-cube-foundation-model) where someone types a prompt and gets a car they can drive.

**Unity** retired the "Unity AI" name and split the product up. The command-line tool, the MCP server and the official plugin for Claude Code, Codex and Grok are free. The assistant inside the editor is $10 a month on the free Personal plan and included with Pro. All of it is still labelled beta and needs Unity 6. Older guides point at an MCP server inside the assistant package, which Unity has [deprecated](https://docs.unity.com/en-us/unity-cli/replace-mcp-server-unity-cli) in favour of the CLI one.

**Unreal** 5.9 came out a week ago. Its MCP server now starts with the editor, lets agents see the viewport, and is marked experimental. Unreal Assistant puts Claude Code, Codex, Cursor or OpenCode in a panel next to your scene. Epic updated its licence the same week and the licence page blocked me, so treat the 5% figure as second-hand, from [Wikipedia](https://en.wikipedia.org/wiki/Unreal_Engine), and check the current terms.

**Browser engines** skip most of the problem. A Phaser or three.js game is a web project, which agents already know how to write, run and screenshot. Phaser's README is honest about the catch: agents have read far more Phaser 3 than Phaser 4, so "you can easily get v3 code that won't run on v4". Its fix is a set of 33 official skills that teach the current version.

## What your computer needs

I'll be building on a Mac mini M6 with 32 GB of memory and a 512 GB SSD, so that's my yardstick. On a Mac the graphics chip shares that 32 GB with everything else. There's no separate video memory, and by default the GPU can use about 22 GB of it.

![Bar chart of the memory each engine's maker asks for on a desktop computer, against a 32 GB Mac mini M6. Roblox Studio: 3 GB minimum, 8 GB recommended. Godot 4.8: 4 GB minimum, 8 GB recommended. Unity 6: 8 GB minimum, no recommended figure given. Unreal 5.9 on a Mac: 16 GB minimum, 32 GB recommended. A dashed line marks 32 GB, which Unreal's recommendation reaches and the others stay well below.](/assets/images/gda-hardware.svg)

| Engine | Minimum on a Mac | Recommended | Disk | On my Mac mini M6 |
|---|---|---|---|---|
| [Roblox Studio](https://create.roblox.com/docs/studio/setup) | macOS 10.14, 3 GB RAM | macOS 14, 8 GB | Not stated | Plenty to spare |
| [Godot 4.8](https://docs.godotengine.org/en/stable/about/system_requirements.html) | Apple M1, macOS 13, 4 GB RAM | Apple M1, macOS 14, 8 GB | 200 MB, or 2 GB with export templates | Plenty to spare |
| [Unity 6](https://docs.unity3d.com/6000.0/Documentation/Manual/system-requirements.html) | Apple M1, macOS 11, 8 GB RAM, Rosetta 2 | More for bigger projects, no figure given | 9.2 GB for the editor, [one developer's figure](https://www.dan-malone.com/blog/ai-agents-game-godot-to-unity) | Comfortable; disk fills first |
| [Unreal 5.9](https://dev.epicgames.com/documentation/en-us/unreal-engine/macos-development-requirements-for-unreal-engine) | M1 or M2, macOS 14.5, 16 GB RAM | Apple M3, 32 GB or more | No official figure found | Meets the recommendation with nothing left over |
| Phaser, three.js | Whatever runs a browser and Node.js | Same | Small | Plenty to spare |
| [GDevelop](https://gdevelop.io/download) | No figure found; there's a web version | Same | Small | Should be fine |

These are the makers' numbers for opening the editor and working on something simple. I haven't installed any of them on the Mac mini yet, so the last column is my reading, not a test.

**Agents raise the bill.** One editor is fine. Several agents, each with its own copy of the project, is where 32 GB gets tight. Dan Malone, who is [building a submarine game with agents](https://www.dan-malone.com/blog/ai-agents-game-godot-to-unity), has an M2 Max with the same 32 GB, and four Unity jobs at once was the ceiling. A single job could peak around 10 GB, and every copy of the project needed another 5.7 GB of disk for Unity's cache. Four copies and the editor come to about 32 GB before any art, which a 512 GB drive handles as long as you clean up.

**Unreal has Mac strings attached.** Epic lists Nanite, its detailed-geometry system, as beta on M2 and later, and hardware ray tracing as experimental. It also says Xcode 26.4 doesn't work with the engine, so check your Xcode version before you update anything. For scale, the typical workstation Epic describes for its own staff is a Windows machine with [256 GB of RAM](https://dev.epicgames.com/documentation/en-us/unreal-engine/hardware-and-software-specifications-for-unreal-engine).

**Local asset generators want more than the engines do.** Hunyuan3D 2.1, the free 3D generator in the assets section below, [asks for](https://github.com/Tencent-Hunyuan/Hunyuan3D-2.1) 10 GB of video memory to make a shape, 21 GB to texture it and 29 GB to do both in one go. It lists macOS as supported but was tested on NVIDIA cards. On my Mac I'd expect shapes to work, texturing to be touch and go, and the combined run not to fit. Close the game editor first.

If you're buying for this, 16 GB covers Godot, Roblox and browser games with one agent. I'd want 32 GB for Unity and wouldn't start Unreal with less.

## The process

The stages are the old ones. What changes is who does the work at each, and how cheap it becomes to throw something away.

![Process diagram with six stages and who leads each one, my reading of the build accounts in this post rather than measured data. 1 Idea: you write a one-page design and the core loop; the agent asks questions. 2 Grey box: the agent builds the loop with plain shapes; you play it. 3 Fun check: you decide to keep, change or delete; the agent has little to offer. 4 Assets: free packs first, generators for gaps; you pick one reference style. 5 Feel and polish: the agent adds one effect at a time; you play after each. 6 Ship: the agent handles exports, sizes and store text; you handle disclosure and licences. An arrow loops from the fun check back to the idea stage.](/assets/images/gda-process.svg)

**Write the page yourself.** Lucca Sanwald tried to have [Claude write all the code for a strategy game](https://dev.to/datadeer/part-1-building-an-rts-in-godot-what-if-claude-writes-all-code-49f9) in Godot and kept one thing handwritten: the design notes. "Claude needs a ground truth to work with and I can't risk the truth changing behind my back." When the notes contradicted each other about movement, the agent built a character that couldn't move freely. Sanwald later dropped the experiment because they no longer understood the code well enough to fix it.

**Grey-box first.** Build the rules with plain shapes and play them before any art exists. Frederik Roessell, a designer who has now [built six games this way](https://froessell.substack.com/p/how-i-build-games-with-claude-code), had a parking game with combos, confetti, sound and a high score after one evening. Then they played it. The cars sat still and the routes were obvious, so they deleted it. "Getting each game to run was the quick part."

**Let the agent see and play the game.** In Malone's [submarine game](https://www.dan-malone.com/blog/ai-agents-game-godot-to-unity), agents wrote every line, about 38,450 of them in the Godot version. Malone says the most useful thing in the repo isn't game code. It's a small bridge that lets a script step the game a few frames, press a button and take a screenshot. "If you're building a game with agents, build this first." When they switched to Unity, the new build answered the same commands, so most of the tests carried over.

**Stop it guessing the API.** Models learned from older engine versions. They write Godot 3 code in a Godot 4 project and Unity calls that have been renamed. Malone gave the agents a lookup tool for the exact version in use, plus a hook that blocks outdated calls on every edit, and calls it the biggest single jump in output quality. Phaser's skills solve the same problem.

**Add feel one piece at a time.** Roessell asks the agent to list the "game feel" elements a genre needs, rank the five that are missing, then: "Implement the top one only. Then stop so I can play it." I like that prompt because it puts a person between every two changes. Without it the effects piled up until bullet trails alone hit about 2,300 particles and nothing was readable.

**Check the dull limits early.** Roessell's first browser build was 20.5 MB, and the portal they were submitting to hides games of 20 MB or more on its mobile homepage. About 8 MB of it was models and textures nothing used. Malone's target was 30 frames a second on a Steam Deck, and the first Unity test scene ran at 16.9.

## How good are the agents?

The benchmark I found most useful is [GameDevBench](https://arxiv.org/abs/2602.11103), from Carnegie Mellon and Princeton. It gives agents 333 tasks in Godot taken from tutorials and tests the result.

![Two bar charts from GameDevBench, 333 Godot tasks. Left, average success across eight agents by task type: gameplay logic 51.4 percent, 3D graphics and animation 38.4 percent, 2D graphics and animation 33.0 percent, user interface 32.0 percent. Right, GPT-5.4 solved 41.1 percent of tasks without seeing the game and 52.0 percent when given screenshots and video. The project leaderboard's top entry in December 2026 is 70.6 percent.](/assets/images/gda-bench.svg)

Rules are the strong side. Anything you have to look at is weaker, and menus score lowest of all. Giving the same model screenshots and video of the running game took it from 41.1% to 52.0%, which is Malone's bridge with a number on it. Newer models score higher: the [project's leaderboard](https://github.com/waynchi/gamedevbench) is topped by 70.6% this month.

None of these tests asks whether the game is any good. Roessell's shooter has 137 passing tests. "Those tests tell me the game works. They don't tell me whether it's fun."

## Where the assets come from

A small game needs sprites or models, animations, sound effects, music, fonts and interface art. I'd go through three sources in this order.

**1. Free libraries.** They're consistent, made by people who know what a game needs, and the licences are simple. CC0 means public domain: use it, sell it, no credit needed.

| Source | What's there | Licence |
|---|---|---|
| [Kenney](https://kenney.nl/support) | 2D, 3D, interface and audio packs in matching styles | CC0 |
| [Poly Haven](https://polyhaven.com/license) | Textures, 3D models, lighting environments | CC0 |
| [OpenGameArt](https://opengameart.org/content/faq) | Community art, music and sound | Varies per item; commercial use is fine if you follow it |
| [Freesound](https://freesound.org/help/faq/) | Sound effects and recordings | CC0, CC BY, or CC BY-NC, which rules out commercial use |
| [itch.io assets](https://itch.io/game-assets) | 183,000 free and paid packs | Set by each seller |
| [Godot Asset Library](https://godotengine.org/asset-library/) | 5,500 add-ons, templates and demos | Shown per item |

**2. Your engine's store.** Roblox has the Creator Store and its MCP server can search it. Unreal has Fab, and 5.9 lets agents search that too. Roessell's shooter runs on a paid Unity kit that already handles movement, weapons and enemy AI, so the agent joins up working parts instead of inventing physics.

**3. Generators, for what you can't find.** Read the licence before you fall for the output.

| Tool | Makes | Free tier | Paid from |
|---|---|---|---|
| [Meshy](https://www.meshy.ai/pricing) | 3D models with rigging; exports GLB, FBX | Commercial use if you credit them (CC BY 4.0) | $20 a month |
| [Hunyuan3D 2.1](https://github.com/Tencent-Hunyuan/Hunyuan3D-2.1/blob/main/LICENSE) | 3D models, on your own machine | Licence doesn't cover the EU, UK or South Korea | Free to run |
| [PixelLab](https://www.pixellab.ai/termsofservice) | Pixel sprites, 4 and 8 direction turns, tilesets; has an MCP server | You own what you make | Price wouldn't load |
| [Scenario](https://www.scenario.com/pricing) | Images and 3D in a set style | Personal and evaluation only | $15 a month |
| [ElevenLabs](https://elevenlabs.io/pricing) | Voices, sound effects, music | No commercial licence | $6 a month |
| [Suno](https://suno.com/pricing) | Music | No commercial rights | $10 a month |

[Blender](https://github.com/ahujasid/blender-mcp) belongs on the list too. A community MCP server with 39.6K stars lets an agent run Blender code, pull from Poly Haven and call several of the generators above. It's handy for the boring middle: resizing, cleaning up, renaming and exporting forty models the same way.

The hard part of generated art is making forty pieces look like one game. Roessell's rule is the best I found: "pick your best image early and use it as the reference for every image after it."

Keep a plain text file listing every asset, where it came from and its licence. An agent can maintain it, and you'll want it on the day you fill in a store form.

## Labels, ownership and the mood

**Steam** asks you to [declare AI content that ships to players](https://partner.steamgames.com/doc/gettingstarted/contentsurvey), whether it was made beforehand or is generated while the game runs. Tools that only made you faster aren't the focus. If your game generates content live, you also have to describe your guardrails. About half of new releases now carry the label: [52.8% in November](https://gameschart.com/data/steam-ai-disclosure-count/) by one count and [55.5%](https://www.pcgame.com/steam-ai-statistics) by another that uses a different method.

**itch.io** [requires an AI tag](https://itch.io/docs/creators/quality-guidelines) on asset packs, soundtracks, comics and books, and may delist pages that skip it.

**Roblox** wants a [visible notice](https://create.roblox.com/docs/en-us/generative-AI.md) when players are talking to an AI inside your game. I found no rule there about labelling AI-made assets.

**Ownership is thin.** The US Copyright Office [concluded](https://www.copyright.gov/ai/) in January 2025 that "prompts alone do not provide sufficient human control" to make you the author of the output. A bigger human-made work can still be protected with AI pieces inside it. If one character is the thing you'd mind someone copying, draw it or pay someone to.

**Plenty of developers hate this.** In the [November GDC survey](https://gdconf.com/state-of-the-game-industry-november-2026/), 40% use generative AI at work and 55% think it's bad for the industry. A [write-up of the full report](https://gamedevreports.substack.com/p/gdc-the-state-of-the-game-industry-52b) says the common uses are research, summaries and code, and only 8% use it for final in-game art. Players read those labels too. I'd rather use other people's CC0 art with thanks than flood a store with things nobody looked at twice.

## Where I'd start

For a first project: **Godot, a coding agent, a Kenney pack, and one screen of gameplay.** The files are text, so every change shows up in a diff. It runs headless, so the agent can test without me. The engine costs nothing, it barely touches a 32 GB Mac mini, and the benchmark above was run on it.

There are good reasons to pick something else:

- **Roblox** if you want friends or kids playing together this weekend and don't mind living on one platform.
- **Phaser or three.js** if you already write web code or want to share a link.
- **Unity or Unreal** if the look is the point. Malone left Godot because it wasn't getting close to the concept art, and the Unity version won a blind comparison 12 to 0. The judges were agents, which the post admits.

Next in the series I'll do exactly that Godot setup and build one small game up to the fun check, including the part where I probably delete it.

## References

**Engines**

- [Godot download](https://godotengine.org/download/), [licence](https://godotengine.org/license/), [command line docs](https://docs.godotengine.org/en/stable/tutorials/editor/command_line_tutorial.html), [scene file format](https://docs.godotengine.org/en/stable/engine_details/file_formats/tscn.html), [2026 contribution policy](https://godotengine.org/article/contribution-policy-2026/)
- [godot-ai](https://github.com/hi-godot/godot-ai) and [godot-mcp](https://github.com/Coding-Solo/godot-mcp)
- Roblox: [Studio MCP server](https://create.roblox.com/docs/studio/mcp), [Assistant](https://create.roblox.com/docs/assistant/guide), [Developer Exchange](https://create.roblox.com/docs/en-us/production/monetization/developer-exchange.md), [4D generation](https://about.roblox.com/newsroom/2026/02/accelerating-creation-powered-roblox-cube-foundation-model)
- Unity: [AI tools](https://unity.com/features/ai), [plans and pricing](https://unity.com/products/pricing-updates), [moving to the CLI's MCP server](https://docs.unity.com/en-us/unity-cli/replace-mcp-server-unity-cli)
- System requirements: [Godot](https://docs.godotengine.org/en/stable/about/system_requirements.html), [Roblox Studio](https://create.roblox.com/docs/studio/setup), [Unity 6](https://docs.unity3d.com/6000.0/Documentation/Manual/system-requirements.html), [Unreal on macOS](https://dev.epicgames.com/documentation/en-us/unreal-engine/macos-development-requirements-for-unreal-engine)
- Unreal: [5.9 announcement](https://forums.unrealengine.com/t/unreal-engine-5-9-released/2880274), [5.9 release notes](https://dev.epicgames.com/documentation/unreal-engine/unreal-engine-5-9-release-notes?lang=en-US)
- [Phaser](https://github.com/phaserjs/phaser), [three.js](https://threejs.org), [GDevelop pricing](https://gdevelop.io/pricing)

**Build accounts and benchmark**

- [Dan Malone: AI agents built my game in Godot, then ported it to Unity](https://www.dan-malone.com/blog/ai-agents-game-godot-to-unity), with the [ai-gamedev-kit](https://github.com/Danm72/ai-gamedev-kit) repo
- [Frederik Roessell: How I build games with Claude Code](https://froessell.substack.com/p/how-i-build-games-with-claude-code)
- [Lucca Sanwald: Building an RTS in Godot](https://dev.to/datadeer/part-1-building-an-rts-in-godot-what-if-claude-writes-all-code-49f9)
- [GameDevBench paper](https://arxiv.org/abs/2602.11103) and [repository](https://github.com/waynchi/gamedevbench)

**Assets**

- [Kenney](https://kenney.nl/support), [Poly Haven](https://polyhaven.com/license), [OpenGameArt](https://opengameart.org/content/faq), [Freesound](https://freesound.org/help/faq/), [itch.io assets](https://itch.io/game-assets), [Godot Asset Library](https://godotengine.org/asset-library/)
- [Meshy](https://www.meshy.ai/pricing), [Hunyuan3D 2.1 licence](https://github.com/Tencent-Hunyuan/Hunyuan3D-2.1/blob/main/LICENSE), [PixelLab terms](https://www.pixellab.ai/termsofservice), [Scenario](https://www.scenario.com/pricing), [ElevenLabs](https://elevenlabs.io/pricing), [Suno](https://suno.com/pricing), [Blender MCP](https://github.com/ahujasid/blender-mcp)

**Rules and surveys**

- [Steamworks content survey](https://partner.steamgames.com/doc/gettingstarted/contentsurvey), [GamesChart AI disclosure count](https://gameschart.com/data/steam-ai-disclosure-count/), [PCGame Steam AI statistics](https://www.pcgame.com/steam-ai-statistics)
- [itch.io quality guidelines](https://itch.io/docs/creators/quality-guidelines)
- [US Copyright Office: Copyright and Artificial Intelligence](https://www.copyright.gov/ai/) (Part 2, copyrightability)
- [GDC State of the Game Industry, November 2026](https://gdconf.com/state-of-the-game-industry-november-2026/) and [GameDev Reports' summary](https://gamedevreports.substack.com/p/gdc-the-state-of-the-game-industry-52b)

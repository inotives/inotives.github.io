---
title: "Horizon: Minecraft rewritten in Rust by agents in eleven weeks"
date: 2026-12-19
tags: [rust, ai-agents, minecraft, game-dev, open-source, verification]
summary: "Horizon is a from-scratch Rust rewrite of Minecraft Java 26.3, client and server, started on 3 October 2026. Eleven weeks later it has about 54,000 commits, 13,109 merged pull requests (up to 90% of them from AI agents) and 15,000 stars. I read the repo to see how it was built: 691 differential harnesses that compare it against the real game, a launcher that builds the game data from your own copy, and server benchmarks where both Rust servers hold 20 TPS at 100 bots. Then the other side: Java mods don't run, the project says its code was written by reading decompiled Minecraft, borrowed code from Iris and OpenJDK had to be rewritten, and the forums mostly hate it."
---

This morning I wrote about [why so many projects are rewriting their core in Rust](/notes/2026-12-19-why-everything-is-being-rewritten-in-rust), and how agents made those rewrites cheap. Bun's 535,000 lines took 11 days. GitHub's Copilot runtime took 14.5 weeks. Those are big ports, but they're ports of a team's own code with its own test suite.

Horizon is a stranger case. It's Minecraft Java Edition 26.3, client and dedicated server, rewritten from scratch in Rust, mostly by AI agents, by people who don't work at Mojang. The repository was created on 3 October 2026. By today it has about 54,000 commits, 13,109 merged pull requests and 15,253 GitHub stars.

I read through the repo, its docs, and what people are saying about it, because it's the clearest picture I've found of what agent-built software at full speed looks like, good and bad. I haven't installed it or played it; everything below comes from the repository (read through the GitHub API) and public discussion.

Short version:

1. **It's a real reimplementation.** It's not a launcher wrapped around the Java game. A wgpu renderer, a Rust server, and no JVM while you play. It ships no Mojang code or assets; the launcher builds the game data from your own copy.
2. **Agents wrote most of it, and the real game reviews it.** Up to 90% of merged PRs carry an agent marker. Correctness comes from 691 harnesses that feed the same inputs to Horizon and to real Minecraft and compare the results.
3. **The server numbers are good.** In the project's own benchmark, Horizon and Pumpkin (another Rust server) hold 20 ticks per second at 100 bots while vanilla, Paper and Fabric drop to 13–15, using a quarter of the memory.
4. **The ecosystem isn't there.** Fabric, NeoForge and Forge mods don't run. 302 of the 495 mods in All the Mods 10 would need their Java code ported.
5. **Provenance is the weak point.** The project says its game code is written by reading Minecraft's decompiled code, not in a clean room. Code taken from Iris and OpenJDK was found and rewritten. Mojang has said nothing either way.

## How it runs without shipping Minecraft

![Flow diagram. The GitHub repo ships Rust code in 95 crates, Java exporter classes and a GPUI launcher, but no Mojang code or assets, and a CI check blocks game files. Your own Minecraft 26.3 jar, or the pinned version from Mojang's servers, goes into a prepare step on your machine: Horizon's exporters and Mojang's data generator run on Java 25, about 5 JVMs, 45 to 180 seconds on Linux, about 1 GB RAM peak. That produces block, item, collision and worldgen tables, textures, models and about 380 MB of sounds, which stay local; whether they may be shared is unsettled. Horizon's Rust client and server then run with a wgpu renderer and no JVM. Sign-in uses the founder's Azure app, approved in Mojang's App ID review, the normal path for third-party launchers and not an endorsement.](/assets/images/hzn-prepare-flow.svg)

The legal design is clever. The repository contains Horizon's own Rust code plus some small Java "exporter" classes. The first time you press Play, the launcher takes your own Minecraft 26.3 jar (or downloads the pinned version from Mojang's servers), runs the exporters and Mojang's own data generator against it on a JVM, and writes out the tables Horizon needs: blocks, items, collision shapes, world generation. It copies textures and sounds out of your install. The project's measurements put this at 45 to 180 seconds on Linux and about 1 GB of RAM at peak. After that, the game runs in Rust with no Java.

There's a "prepare without Java" path in the code, but nothing is published for it. Whether those computed tables can be distributed is, in the project's words, an open legal question.

Sign-in goes through Microsoft with a device code, using the founder's own Azure app. Mojang approved that app through its App ID review, which is the normal process for third-party launchers. The governance doc treats it as a liability to guard: that approval "never moves without Mojang's written agreement."

If you want to try it, you need a Microsoft account that owns Java Edition and Windows, macOS 12+ or Linux x86-64. The binaries aren't code-signed or notarized, so you'll click through an OS warning. Get the launcher only from the sources listed in the repo's `docs/security.md`. There's already been a credential-stealer campaign on a look-alike domain, `horizonlauncher.net`, with a fake GitHub repo that drops an infostealer aimed at crypto wallets.

## How it's built: the real game is the reviewer

This is the part I came for.

![Flow diagram. Agent sessions run by maintainers or contributors' own tools open PRs ending with an Agent marker. The verify check runs on every PR: format, lints as errors, tests and no Minecraft files committed. The parity check runs differential harnesses that give the same inputs to Horizon and real Minecraft 26.3 and compare outputs, 691 harnesses as of November 2026, plus a port ledger with a verdict for every 26.3 method; the project's caveat is that passing them all does not prove nothing else differs. Then merge. Eleven weeks: about 54,000 commits since 3 October 2026, 13,109 merged PRs, up to 90% with the agent marker (11,910), 537 contributors, 15,253 stars. Two committers made 27,017 of the commits: arismoko with 14,799 and the founder ludovic111 with 12,218.](/assets/images/hzn-build-loop.svg)

Horizon's `docs/how-horizon-is-built.md` is unusually direct. "Most of the code is written by AI agents: sessions run by maintainers, and contributors' own AI tools." And: "Not every line is read by a person."

What checks the code instead is the original game. A harness gives the same inputs to Horizon and to real Minecraft 26.3, then compares the results. There were 691 of them in November, covering world generation, mobs, redstone and commands. Every PR runs a `verify` job (formatting, lints as errors, tests, and a check that no Minecraft files got committed). PRs that touch game behaviour also run `parity`, the harnesses that change could affect, on a machine that holds a copy of Minecraft. A "port ledger" walks every method in 26.3 and records whether Horizon has it.

Agent PRs end with a `🤖 Agent:` line. A GitHub search for that marker matches 11,910 of the 13,109 merged PRs. Search is fuzzy, so I'd read that as "up to 90%." The repo also ships `CLAUDE.md`, `AGENTS.md`, Claude skills for vanilla parity and porting mods, and an `llms.txt` for mod makers.

It's the same pattern as Bun and the Copilot runtime, pushed to the limit. Those teams kept their old test suites as the referee. Horizon's referee is the original program, used as an oracle. I [wrote last week](/notes/2026-12-08-reading-summaries-not-code) about labs replacing line-by-line review with checks that run the thing. Horizon is what that looks like when the check is a whole game and almost nobody reads the code.

The project's own caveat is the right one: passing every harness "does not prove that nothing else differs." The status page says 0 of the 833 player-visible gaps the ledger found are still open, and every subsystem scores 1 out of 1. But those scores were last audited on 13 October, and open issues include "Sniffer crashes my game" and old saves that crash on load.

## Eleven weeks, in commits

![Bar chart of commits per week to Horizon's GitHub repo: 35 in the week of 27 September, 704 on 4 October, 2,224 on 11 October, 1,854 on 18 October, 10,176 on 25 October, 13,409 on 1 November, 7,898 on 8 November, 2,220 on 15 November, 1,355 on 22 November, 1 on 29 November during the move to GitLab, 738 on 6 December and 2,537 so far on 13 December. Events: repo created 3 October; first release 12 October; Iris-derived shader code removed 24 October; OpenJDK-derived code rewritten in November; council of equals adopted 9 November; GitHub auto-flagged the organisation around 24 November, not a DMCA notice; development on GitLab from 30 November to 10 December with 797 commits; launcher 0.2.110 on 14 December.](/assets/images/hzn-commits.svg)

13,409 commits in the first week of November is about 80 an hour, around the clock. No team of humans commits at that rate; this is what the agent loop looks like from the outside.

Then it nearly stops. Around 24 November GitHub's automated systems flagged the organisation and all public repos and downloads returned 404. It wasn't a DMCA notice, but Reddit blamed Mojang anyway, in a thread the moderators removed. The project moved to GitLab from 30 November to 10 December (797 commits, credited in `docs/gitlab-period-credits.md`) and then came back. By then the founder, Ludovic Marie, had adopted a "council of equals" as his "last decision as head of the project", effective when he announces he's stepping down. He still holds the GitHub org, the Discord, the domains, the Mojang-approved sign-in app and the signing certificates.

The latest launcher, 0.2.110 from 14 December, has about 63,000 downloads across its assets.

## The performance claims

The README says Horizon starts 3.5x faster than modded Java and gets 38% more FPS than Java with Sodium, Lithium, FerriteCore and ImmediatelyFast, on a Ryzen 7 9800X3D with an RTX 5080. Those are self-measured on a high-end machine, and press that dug into the project's own numbers found mixed results: Java was faster at render distance 32 (849 FPS against 672) and loaded new terrain faster on an old ThinkPad (46.9 s against 59.7 s), even though Horizon's frame rate there was higher. That write-up came from a site whose byline is a disclosed AI persona, so weigh it accordingly. Nobody has published an independent benchmark yet.

The server benchmark is more careful, and more interesting.

![Horizon's server benchmark, 7 December 2026, Ryzen 5 5600X pinned to 4 cores, 100 bots. Average tick time in milliseconds against a 50 ms budget for 20 TPS: Horizon 46.7, Pumpkin 44.2, Paper 73.9 at 14.6 TPS, Fabric plus Lithium 70.4 at 14.2 TPS, vanilla 74.6 at 13.4 TPS. CPU cores used: Horizon 1.8, Pumpkin 2.4, Paper 3.5, Fabric 3.8, vanilla 3.4. Memory in GB: Horizon 1.25, Pumpkin 1.40, Paper 4.76, Fabric 4.28, vanilla 4.17. Start time: Pumpkin 0.1 s, Horizon 1.6 s, vanilla 6.1 s, Fabric 7.3 s, Paper 7.7 s. Up to 50 bots Pumpkin has the fastest ticks, with Horizon 11 to 18% behind and 34 to 44% ahead of vanilla. The project's ROADMAP still says Horizon drops to about 10 TPS at 100 bots.](/assets/images/hzn-server-bench.svg)

It compares five servers under the same bots and world seed: Horizon, Pumpkin (an independent Rust server), and vanilla, Paper, and Fabric with Lithium on Java 25. At 100 bots only the two Rust servers hold 20 TPS. Horizon uses the least CPU (1.8 cores against 3.4–3.8 for the Java servers) and the least memory (1.25 GB against 4.2–4.8 GB). It starts in 1.6 s against vanilla's 6.1 s.

I like that the doc doesn't hide Pumpkin: up to 50 bots Pumpkin ticks fastest, and Horizon trails it by 11–18%. That tells me the advantage here is mostly Rust and a fresh design, not something unique to Horizon.

But the same repo's `ROADMAP.md` still says Horizon "drops to about 10 at 100" bots. One of the two documents is stale. When agents write the docs as fast as the code, nobody's checking that page three still agrees with page nine.

## Mods: the thing players actually care about

![Stacked bar of the 495 jars in All the Mods 10 by what Horizon would need to run each: 125 need nothing (libraries, performance mods, tooling), 68 are data only, 72 need logic callbacks and events, 101 need block entities and menus, 91 need entities and renderers, 38 need client UI. 302 need code ported, and the plan is one AI agent per mod. Today Fabric, NeoForge and Forge jars don't run because there's no JVM; a Java bridge was decided on 9 November, optional and off by default, but no code for it exists on main. Horizon's own .hmod format has three kinds: content mods with data and assets only, which the launcher can port from Java mods today; native Rust mods compiled on your machine, full speed, not sandboxed, with a trust prompt; and WebAssembly mods with the same Rust API, sandboxed with time and memory limits.](/assets/images/hzn-modpack.svg)

Minecraft Java is as much its mod ecosystem as the game, and none of that runs on Horizon. There's no JVM at run time, so Fabric, NeoForge and Forge jars don't load. Horizon has its own `.hmod` format in three kinds: content mods (data and assets, no code), native Rust mods that the launcher compiles on your machine against the exact game build, and WebAssembly mods with the same API in a sandbox. The official mods so far are an FPS counter, keystrokes, zoom, a minimap, a recipes panel and a coordinates HUD.

The ambition is big. On 16 October the founder wrote that the goal is to "support modpacks like All the Mods 10 far better than Minecraft does, and be able to port any of them." The modpack design doc inventories ATM10's 495 jars: 125 need no port (Horizon replaces the performance mods and absorbs the libraries), 68 are data only, and 302 need Java code ported to Rust. The plan for those is one AI agent per mod, checked against the original Java mod running in a dev-only NeoForge or Fabric oracle. It's the same harness idea, applied to every mod.

Today the launcher can port content mods with data and assets only. A Java bridge for unchanged Fabric jars was decided on 9 November, as an optional download that's never on by default, but there's no code for it on main yet.

## Provenance: the part agents don't check

![Comparison table. Claim: 0 open player-visible gaps of 833, every subsystem scored 1 of 1; also on the record: scores last audited 13 October, the page says passing harnesses does not prove nothing else differs, and crash issues are open. Claim: 38% more FPS than modded Java and 3.5x faster start; also: self-measured on a Ryzen 7 9800X3D and RTX 5080, and press found Java faster at render distance 32, 849 against 672 FPS, and faster terrain loading on an old ThinkPad, 46.9 against 59.7 s. Claim: server holds 20 TPS at 100 bots; also: ROADMAP.md says about 10 at 100. Claim: ships no Mojang code or assets, true of the repo; also: in issue 1555 the project said its game code is written by reading Minecraft 26.3 including its decompiled code, not a clean room, and Mojang hasn't commented. Claim: provenance fixed when found; also: shader code written from Iris's source removed on 24 October, OpenJDK-derived math and a copy of Java's HashMap rewritten in November, and the licence moved from MIT to LGPL-3.0-or-later.](/assets/images/hzn-claims.svg)

A harness checks that Horizon *behaves* like Minecraft. It can't check where the code came from, and that's where Horizon has had the most trouble.

On 24 October an Iris developer showed that Horizon's shader-pack code had been written from Iris's source. The project removed it (#1561) and rewrote it from a description of the format. In November contributors found math code translated from OpenJDK, which is GPL, and a copy of Java's `HashMap` (#6741). Both were rewritten, the math from fdlibm's C source and the map from a description of its behaviour. The licence moved from MIT to LGPL-3.0-or-later, and code merged before the switch stays MIT.

The game code itself is the bigger question. In issue #1555, the repo's most down-voted issue, the project's reply (posted by the founder's agent) was: "Not a clean room, and we don't claim one for the game. Horizon's game code is written by reading Minecraft 26.3 itself, including its decompiled code." The issue's author also objected that an agent, not a person, had closed a related issue, and later published a fork that doesn't need Minecraft's assets at all.

I'm not a lawyer and won't guess how this ends. What I can say: Mojang and Microsoft haven't made any public statement, DMCA notice or endorsement that I could find. The only formal link is the approved sign-in app. And the general lesson stands without a verdict: an agent told to match a program's behaviour will read whatever source is in reach, including code under licences you can't use. Behavioural tests can't tell you that happened, so you need a separate check for it.

## What the forums think

The GitHub numbers and the discussion forums tell two different stories.

On Hacker News every submission flopped. The October "decompiled and rewritten in Rust" post got 2 points, and the top comment said "'Rewritten' seems an incorrect verb here... 'Machine-translated' would be more accurate." On r/Minecraft, a thread comparing Horizon's FPS against vanilla and Fabulously Optimized split hard. "They're BEGGING for a lawsuit" got +23, "can we get a rust minecraft made by an actual dev and not just ai" got +9. On the other side: "They do not pack any Minecraft Files or Assets" (+16) and "Do you think a group of unpaid devs could rewrite the whole game... as fast as AI?" (+47). On r/feedthebeast, where the modded players are, the mood was flatter: "better performing than vanilla but not better than fabric... zero reason to play it other than as a showcase of tech."

The warmest corners are the ones that care about performance on weak hardware: mobile builds (an 18 MB Android APK, with someone reporting shaders at 60 fps on a phone), a port of the Complementary Reimagined shader pack, and r/rust.

## What I take from it

I'm not going to play Horizon this month. I don't play modded Minecraft and my machine runs vanilla fine. But as a case study in agent-built software it's the most complete one I've seen, and four things stuck with me.

**An oracle makes a rewrite possible at this scale.** 691 harnesses against the real game did what a human review team couldn't at 13,000 commits a week. If you have a working original to compare against, agents can port almost anything. Bun, Copilot and Habitat had their old code; Horizon had Minecraft.

**Behaviour checks don't cover provenance.** Every incident above passed the harnesses. If I let agents port code, I now want a separate gate for where it came from: licence scans and similarity checks against the obvious upstreams.

**Docs drift at agent speed.** The status page audited in October, the roadmap contradicting the benchmark: when the agents write the docs as fast as the code, nobody keeps them in agreement. Someone has to own that.

**Stars aren't players.** 15,000 stars and 1.5 million release downloads (inflated by launcher self-updates) sit next to an audience that mostly wants its mods and doesn't trust the provenance. The code was the cheap part. The ecosystem, the trust and the legal footing are slow, and agents don't speed those up.

## References

- [horizon-rust/horizon](https://github.com/horizon-rust/horizon) and [playhorizon.dev](https://playhorizon.dev)
- [How Horizon is built](https://github.com/horizon-rust/horizon/blob/main/docs/how-horizon-is-built.md)
- [Status](https://github.com/horizon-rust/horizon/blob/main/docs/status.md) and [Roadmap](https://github.com/horizon-rust/horizon/blob/main/ROADMAP.md)
- [Server benchmarks](https://github.com/horizon-rust/horizon/blob/main/docs/performance/server-benchmarks.md)
- [Modpacks design](https://github.com/horizon-rust/horizon/blob/main/docs/modpacks.md) and the [modding book](https://github.com/horizon-rust/horizon/tree/main/docs/modding/src)
- [Java bridge decision, #13914](https://github.com/horizon-rust/horizon/issues/13914)
- [Clean-room issue, #1555](https://github.com/horizon-rust/horizon/issues/1555)
- [Look-alike malware warning, #21527](https://github.com/horizon-rust/horizon/issues/21527)
- [Governance](https://github.com/horizon-rust/horizon/blob/main/GOVERNANCE.md) and [GitLab period credits](https://github.com/horizon-rust/horizon/blob/main/docs/gitlab-period-credits.md)
- Hacker News: [the October submission](https://news.ycombinator.com/item?id=50115441) and [Ask HN: What's going on with the Minecraft Rust rewrite?](https://news.ycombinator.com/item?id=50660522)
- Reddit: [r/Minecraft FPS test](https://reddit.com/r/Minecraft/comments/1xwbbr7), [r/feedthebeast](https://reddit.com/r/feedthebeast/comments/1y8omwz), [r/rust](https://reddit.com/r/rust/comments/1xi9slf) (scores read from an archive, so they may be stale)
- Press: [minecraft.pl](https://minecraft.pl/en/news/horizon-fans-rewrite-minecraft-java-edition-in-rust), [Feed The Mods](https://www.feed-the-mods.com/horizon-project-sets-out-to-reimplement-minecraft-java/), [theterminal.space](https://theterminal.space/software/horizon-rust-minecraft-14700-stars-terrain-loading-slower)
- [Pumpkin](https://github.com/Pumpkin-MC/Pumpkin), the other Rust Minecraft server in the benchmark
- [Why everything is being rewritten in Rust](/notes/2026-12-19-why-everything-is-being-rewritten-in-rust) and [I read the summary, then I run it](/notes/2026-12-08-reading-summaries-not-code), on this blog

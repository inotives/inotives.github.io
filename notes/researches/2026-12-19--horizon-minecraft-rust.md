---
title: "Research: Horizon, Minecraft Java 26.3 rewritten in Rust"
date: 2026-12-19
---

# Horizon (horizon-rust/horizon): deep dive

Research for a post. Repo read through the GitHub API on 2026-12-19, not cloned.
Site: https://playhorizon.dev. Licence: LGPL-3.0-or-later (code merged before the switch stays MIT).

## What it is

- "Minecraft 26.3, rewritten from scratch in Rust." A full client and a dedicated server, not a
  launcher wrapper around the Java game. wgpu/Vulkan renderer, GPUI-based launcher.
- Ships no Mojang code or assets. The launcher builds the game data on your machine from your
  own 26.3 copy: it runs Horizon's own Java "exporter" classes and Mojang's data generator on
  a JVM (Java 25) against your jar to compute block/item/collision/worldgen tables, and copies
  assets and sounds out of your install. A CI check (`tools/check_public_tree.py`) keeps game
  files out of the repo.
- A "prepare without Java" path exists (`horizon-prepare pack-facts` / `assemble`) but nothing
  is published: whether those computed tables can be distributed is an open legal question
  the maintainers haven't settled (docs/prepare-without-java.md).
- Microsoft sign-in uses the founder's own Azure app, approved through Mojang's "App ID review"
  (the normal process for third-party launchers, not an endorsement). GOVERNANCE.md: that
  approval "never moves without Mojang's written agreement".
- Claims on the README: 3.5x faster start than modded Java, 38% more FPS than Java with
  Sodium/Lithium/FerriteCore/ImmediatelyFast (Ryzen 7 9800X3D + RTX 5080). Self-measured.
- Extras beyond vanilla: render distance to 1,024 chunks, HDR, controller support, dynamic
  lights, splitscreen on the roadmap.

## How it is built (the striking part)

- Created 2026-10-03. By 2026-12-19: 15,250 stars, 2,548 forks, 537 contributors,
  ~54,000 commits, 15,261 PRs (13,109 merged, 176 open), ~10,000 issues (524 open; 167 open
  `bug`). ~139 MB of Rust, 16 MB Python tooling, 95 crates.
- "Most of the code is written by AI agents" (docs/how-horizon-is-built.md). Agent PRs end with
  a "🤖 Agent:" line; a GitHub search for that marker matches 11,910 of the 13,109 merged PRs
  (search is fuzzy; treat ~90% as an upper-bound estimate). The repo ships CLAUDE.md,
  AGENTS.md, `.claude/skills/` (vanilla-parity, port-mod-to-horizon) and an `llms.txt` for mod makers.
- "Not every line is read by a person." Correctness is checked by 691 differential harnesses
  (Nov 2026) that feed the same inputs to Horizon and real Minecraft 26.3 and compare output.
  A "port ledger" gives every 26.3 method a verdict.
- Status page: "Player-visible gaps: 0 open of the 833" the ledger found, every subsystem
  scored 1/1 (last audited 2026-10-13). Self-audit; the page itself says passing harnesses
  "does not prove that nothing else differs". Open crash issues exist (e.g. #20453 "Game
  crash", #19611 "Sniffer crashes my game", #18510 old save crash).
- Weekly commits: ~700 (w/c Oct 4) → 10,176 (Oct 25) → 13,409 (Nov 1) → 7,898 → 2,220 → 1,355
  → ~0 (Nov 29, GitLab period) → 738 → 2,536 (Dec 13).
- Top committers: arismoko 14,799, ludovic111 (founder) 12,218, then ~2,600 each for
  levzzz5154, rdbtCVS, kacpherek.
- Licence/provenance incidents, documented by the project itself:
  - 2026-10-24: shader-pack code removed (#1561) after an Iris developer showed it had been
    written from Iris's source. Rewritten from a format description in `horizon-shaders`.
  - November: code translated from OpenJDK (GPL) found in `horizon-core` math and a copy of
    Java's `HashMap` in `horizon-world` (#6741). Rewritten from fdlibm C and a behaviour description.
  - MIT → LGPL-3.0+ switch; pre-switch code stays MIT.
- 2026-11-30 to 2026-12-10: development moved to GitLab, then back to GitHub
  (docs/gitlab-period-credits.md, 797 commits). Reason: see community section.
- Governance: founder Ludovic Marie adopted a "council of equals" (2026-11-09) as his "last
  decision as head of the project", effective when he announces stepping down. He still holds
  the GitHub org, Discord, domains, the Mojang-approved app and signing certs.
- Sponsors: Blacksmith (CI), CodeRabbit (reviews). Open Collective for money.

## Maturity

- Releases: launcher@0.2.110 (2026-12-14) is latest; nightlies plus Mod SDK pre-releases.
  First releases v2026.10.12 / launcher-v0.1.1 on 12–13 Oct. 30 releases on the API page.
- Downloads: ~63k for 0.2.110 assets (Windows installer 28k, Linux tar 12k, Windows zip 13k,
  macOS ~4k). ~1.52M across all release assets (inflated by launcher self-update fetches).
- Platforms: Windows x64/ARM64, macOS 12+ (arm64 and x64), Linux x86-64.
- Not code-signed: macOS app isn't notarized, Windows binaries unsigned, so OS warnings on
  first launch. Releases are SHA256SUMS + signature, verified by the launcher.
- Server benchmark (docs/performance/server-benchmarks.md, 2026-12-07, Ryzen 5 5600X pinned to
  4 cores, bots): Horizon vs vanilla, Paper, Fabric+Lithium, Pumpkin. Horizon 34–44% less tick
  time than vanilla up to 50 bots; at 100 bots only Horizon and Pumpkin hold 20 TPS; least CPU
  (1.8 cores at 100 bots); 1.25 GB RAM at 100 bots vs 3.7–4.8 GB for Java servers; start 1.6 s
  vs vanilla 6.1 s. Note: ROADMAP.md still says Horizon "drops to about 10 [TPS] at 100" bots,
  so the docs disagree with each other.
- Official SMP: play.playhorizon.dev, runs Horizon's server, any vanilla 26.3 client can join.
- Roadmap "Now": frame pacing at 32 chunks, modpack worldgen, single-player-as-server parity
  fixes, mods, launcher Java instances. "Next": low-end (Steam Deck, 8 GB), upscaling,
  shader packs rewritten from scratch, a new launcher design, splitscreen.

## Modding

- Fabric / NeoForge / Forge jars **do not run**. No JVM at runtime.
- Own mod format, `.hmod` (zip + `horizon-mod.toml`), three kinds:
  - Content mod: data and assets only (blocks, items, recipes, loot, worldgen). No code.
  - Native mod: Rust source; the launcher compiles it on your machine with its own pinned Rust
    toolchain against the exact prebuilt game. Full speed, not sandboxed; trust prompt, opt-in
    `--trust-native-code`; registry lists one only after a maintainer reads its source.
  - WebAssembly mod: same Rust API compiled to `mod.wasm`, sandboxed with time/memory limits.
- Official mods (horizon-rust/horizon-mods): FPS counter, keystrokes, zoom, minimap, recipes
  panel, coordinates HUD. Shader packs: Horizon's own format, not Iris/OptiFine packs.
- Modpacks (docs/modpacks.md): goal stated by Ludovic on 2026-10-16, "support modpacks like All
  the Mods 10 far better than Minecraft does, and be able to port any of them." The plan is a
  pipeline: import .mrpack / CurseForge / Prism, classify each jar, carry data/assets over
  mechanically, and have one AI agent port each code mod to Rust, checked against the Java mod
  in a dev-only NeoForge/Fabric oracle. ATM10 inventory: 495 jars; 287 content, 80 library,
  44 integration, 32 client-ui, 16 performance (Horizon replaces), 11 server-only. Only 68
  are data-only. Today the launcher can port **content mods with data and assets only**; mods
  whose Java code does more than worldgen don't run.
- Java bridge: decided 2026-11-09 (#13914, design #10216) as a separate optional download for
  unchanged Fabric 26.3 jars, never on by default, benchmarked before promotion. No
  `horizon-jvm` code on main as of today: it does not exist yet.
- Launcher can also manage real Java instances (vanilla now; Fabric/Quilt then NeoForge/Forge
  planned), browse Modrinth (marks Java mods Works / Partly / Doesn't run), CurseForge "coming soon".

## Setup and the launcher

- You need: a Microsoft account that owns Java Edition; Windows, macOS 12+ or Linux x86-64.
- Flow: download launcher (unsigned, so click through the OS warning) → sign in with Microsoft
  (device code) → Play. On first Play it prepares 26.3 from your install, or downloads the
  pinned version straight from Mojang's servers if you have none, plus Mojang's Java runtime
  if Java 25 isn't installed. Preparation spawns ~5 JVMs; the project's own measurements run
  45–180 s on Linux (23,204 resource files), ~1 GB RAM peak. Sounds ~380 MB.
- Launcher features: versions/nightlies, import a fork's build (flagged unsigned), move data
  folder, Mods/Modpacks/Resource/Shader/Data pack tabs with SHA-512 checks, modpack import and
  coverage report, one-click friends-only server hosting with console and web panel.
- Native mods add a Rust toolchain download and a compile step on first install.
- Older Horizon versions still prepared with a Python script needing Python 3.10+.

## Community reaction

Gathered by a research subagent on 2026-12-19. Items marked (verified) I checked myself against
GitHub. Reddit scores come from the Arctic Shift archive (reddit.com blocked), so they may be stale.

**Overall: huge GitHub numbers, a lukewarm-to-hostile reception in discussion forums.**

- **Hacker News: every submission flopped.** The 2026-10-16 "decompiled and rewritten in Rust" post
  got 2 pts. altairprime: "'Rewritten' seems an incorrect verb here... 'Machine-translated' would
  be more accurate." "Ask HN: What's going on with the Minecraft Rust rewrite?" (2026-11-26, 7 pts,
  8 comments) asked about the takedown.
- **r/Minecraft FPS test thread** (Horizon vs vanilla vs Fabulously Optimized, 2026-11-14, 56 comments):
  - Against: "They're BEGGING for a lawsuit" (+23). "can we get a rust minecraft made by an actual dev and
    not just ai" (+9).
  - For: "They do not pack any Minecraft Files or Assets" (+16). "Do you think a group of unpaid devs could
    rewrite the whole game... as fast as AI?" (+47).
  - On mods: "It supports rust mods which are like.. none."
- **r/feedthebeast:** "better performing than vanilla but not better than fabric... zero reason to play it
  other than as a showcase of tech" (+7). "huge pile of stolen garbage" (+5). Modded players mostly
  ignore it.
- **Positive pockets:** mobile/Android and iPhone builds (18 MB APK; "runs shaders on my phone with
  60fps"), a Complementary Reimagined shader port (31 pts), and r/rust curiosity.
- **Clean-room fight, issue #1555 (verified):** the repo's most down-voted issue (13 👎). On 2026-11-08
  Ludovic's agent replied: "Not a clean room, and we don't claim one for the game. Horizon's game code
  is written by reading Minecraft 26.3 itself, including its decompiled code." nanoscopic also complained
  that it was an agent, not a human, that closed a related issue ("A human didn't do it. Just some
  ******* agent"). They then published a fork, horzdet, that needs no Minecraft assets.
- **Iris shader dispute (Oct 24):** a YouTube Short titled "The AI-Written Minecraft Got Caught Copying".
- **GitHub takedown, ~2026-11-24:** the org was auto-flagged by GitHub. It was not a DMCA notice.
  Contributor @NikitaMGrimm: "all public repos & downloads now 404". Reddit wrongly blamed Mojang
  ("Horizon is gone" thread, removed by the subreddit's moderators). The founder had gone quiet on social
  media since ~Nov 9. The project moved to GitLab from 2026-11-30 to 2026-12-10, then came back.
- **Malware (verified):** a credential-stealer campaign used the look-alike domain `horizonlauncher.net`
  and a fake GitHub repo (PowerShell dropper plus an infostealer that targets crypto wallets).
  docs/security.md and #21527 now list the official download sources. A piracy-tutorial video ("play
  without license") and "bypass Microsoft auth" posts also circulate.
- **Benchmarks get pushback:** press reading the project's own numbers found mixed results.
  - A 2016 ThinkPad: 209 vs 126 fps, but new terrain loads in 59.7 s vs 46.9 s (Java faster).
  - Render distance 32: Java 849 fps vs Horizon 672.
  - No independent benchmark exists.
- **Mojang/Microsoft:** no public statement, DMCA notice or endorsement found. The only formal link is the
  approved sign-in App ID. **Fabric/NeoForge/Sodium devs:** no statement found beyond the Iris dispute.
- **Press:** minecraft.pl, pbxscience, Feed The Mods, Kuliz, theterminal.space (byline is a disclosed AI
  persona) and a buildwithneej Substack. Much of it reads as SEO or AI-written.
  - Kuliz: 887,603 launcher downloads and 341 contributors as of 11-18; a peak of 2,858 concurrent players
    on 11-15.

Unverified: the "selling cosmetics" claim (a `horizon-cosmetics` crate exists; I didn't check whether
anything is paid), live Reddit scores, YouTube views, and the Iris developer's original post.

## References

- Repo: https://github.com/horizon-rust/horizon
- Site and docs: https://playhorizon.dev, https://playhorizon.dev/docs/
- How it is built: https://github.com/horizon-rust/horizon/blob/main/docs/how-horizon-is-built.md
- Status: https://github.com/horizon-rust/horizon/blob/main/docs/status.md
- Roadmap: https://github.com/horizon-rust/horizon/blob/main/ROADMAP.md
- Modpacks design: https://github.com/horizon-rust/horizon/blob/main/docs/modpacks.md
- Modding book: https://github.com/horizon-rust/horizon/tree/main/docs/modding/src
- Server benchmarks: https://github.com/horizon-rust/horizon/blob/main/docs/performance/server-benchmarks.md
- Launcher: https://github.com/horizon-rust/horizon/tree/main/launcher
- Java bridge decision: https://github.com/horizon-rust/horizon/issues/13914
- Clean-room issue: https://github.com/horizon-rust/horizon/issues/1555
- Look-alike malware: https://github.com/horizon-rust/horizon/issues/21527
- HN: https://news.ycombinator.com/item?id=50115441, https://news.ycombinator.com/item?id=50660522
- Reddit: https://reddit.com/r/Minecraft/comments/1xwbbr7, https://reddit.com/r/feedthebeast/comments/1y8omwz, https://reddit.com/r/rust/comments/1xi9slf
- Takedown tweet: https://x.com/NikitaMGrimm/status/2125291972420399570
- Press: https://minecraft.pl/en/news/horizon-fans-rewrite-minecraft-java-edition-in-rust, https://www.feed-the-mods.com/horizon-project-sets-out-to-reimplement-minecraft-java/, https://kuliz.com/news/what-is-minecraft-rust-edition-horizon-explained-is-it-official-safe-and-faster, https://theterminal.space/software/horizon-rust-minecraft-14700-stars-terrain-loading-slower
- Governance: https://github.com/horizon-rust/horizon/blob/main/GOVERNANCE.md
- GitLab period: https://github.com/horizon-rust/horizon/blob/main/docs/gitlab-period-credits.md

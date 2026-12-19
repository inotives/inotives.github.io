# Tooling layer for AI game-asset generation: front-ends, ComfyUI node packs, editor/engine plugins, MCP servers (as of 2026-12-19)

Method note: star counts, last push dates, latest releases and licence SPDX IDs were pulled from the GitHub REST API on 2026-12-19 (`gh api repos/<owner>/<repo>`, `/releases/latest`, `/license`). "Last push" is the repo's `pushed_at`, which tracks any branch push, so it can overstate activity slightly. Licences are GitHub's SPDX detection of the LICENSE file unless noted. Stale = no push in 6+ months (before 2026-06-19). Many game-asset repos below are under a year old with under 500 stars; treat those as early signals, not established tools. A few search hits had star counts that look inflated for their age/content (e.g. `wrong-nebula/sculta` 32k, an NSFW Qwen skill at 5.8k) and are left out.

## Front-ends: which are active vs stagnant, and which run well on a 32 GB Apple Silicon Mac

### Takeaway
ComfyUI is the hub everything else connects to (152k stars, weekly releases, v0.49.0 on 2026-12-15), with Krita AI Diffusion, InvokeAI, SwarmUI and mflux also actively shipping in December 2026. Fooocus, Forge, DiffusionBee and A1111 are stagnant or in bug-fix-only mode. On a 32 GB M-series Mac, expect roughly 20-40 s for a 1024px SDXL image and 50-90 s for FLUX.1-dev at 1024px (M4 Pro class); Qwen-Image only barely fits at 8-bit and takes minutes; the fast path in late 2026 is small distilled models (FLUX.2 klein 4B, Z-Image Turbo) in Draw Things or mflux.

### Cited Findings
**Active front-ends**
- ComfyUI (Comfy-Org/ComfyUI): 151,937 stars, GPL-3.0, pushed 2026-12-19, releases v0.47.0 (2026-12-02), v0.48.0 (2026-12-09), v0.49.0 (2026-12-15), i.e. roughly weekly. — [GitHub](https://github.com/Comfy-Org/ComfyUI)
- ComfyUI Desktop: the original `Comfy-Org/desktop` repo (2,355 stars, GPL-3.0) is archived with the description "Superseded by https://github.com/Comfy-Org/Comfy-Desktop"; it shipped a macOS ARM DMG and bundles ComfyUI, ComfyUI_frontend, ComfyUI-Manager and uv. The successor `Comfy-Org/Comfy-Desktop` was created 2026-02-13, 971 stars, pushed 2026-12-19, licence not detected by GitHub (NOASSERTION). — [Comfy-Org/desktop](https://github.com/Comfy-Org/desktop); [Comfy-Org/Comfy-Desktop](https://github.com/Comfy-Org/Comfy-Desktop)
- ComfyUI-Manager (custom-node installer, Comfy Registry client): 17,112 stars, GPL-3.0, pushed 2026-12-18. — [GitHub](https://github.com/Comfy-Org/ComfyUI-Manager)
- Krita AI Diffusion (Acly): 11,057 stars, GPL-3.0, v2.0.1 released 2026-12-13; README lists Windows, Linux, macOS and "Apple Silicon: MPS on macOS 14+". It runs a ComfyUI backend (Acly also maintains comfyui-tooling-nodes, 686 stars, GPL-3.0, pushed 2026-12-14). Good fit for painting-over/inpainting scenes and concept art inside a real paint app. — [krita-ai-diffusion](https://github.com/Acly/krita-ai-diffusion); [comfyui-tooling-nodes](https://github.com/Acly/comfyui-tooling-nodes)
- InvokeAI: 29,382 stars, Apache-2.0, v7.0.0 released 2026-12-06; README advertises Windows/macOS/Linux and NVIDIA/AMD/Intel Arc/Apple Silicon with an arm64 DMG launcher. Canvas-centric UI (layers, inpainting) suits scene/background work. — [GitHub](https://github.com/invoke-ai/InvokeAI)
- SwarmUI (mcmonkeyprojects): 4,907 stars, MIT, pushed 2026-12-18; latest tagged release 0.9.8-Beta is from 2026-02-06 (development continues on main). Mac install is `brew install dotnet` + `./launch-macos.sh`, "only ... M-Series Apple silicon". Uses ComfyUI as its backend. — [GitHub](https://github.com/mcmonkeyprojects/SwarmUI)
- mflux (now `mflux-community/mflux`, formerly filipstrand/mflux): 2,750 stars, MIT, v.0.25.0 released 2026-12-18. MLX-native CLI/library for FLUX-family and other models on Apple Silicon; scriptable, so useful for batch asset generation from an agent or shell. — [GitHub](https://github.com/mflux-community/mflux)
- reForge (Panchovix): 1,045 stars, AGPL-3.0, pushed 2026-12-18, no tagged releases. — [GitHub](https://github.com/Panchovix/stable-diffusion-webui-reForge)
- Draw Things: closed-source App Store app, but `drawthingsai/draw-things-community` (638 stars, GPL-3.0, pushed 2026-12-18) holds "public-facing code that runs the Draw Things app", a `draw-things-cli` for macOS and a gRPC server binary for Mac/Linux. So the engine pieces are GPL but the app itself is not fully open. — [GitHub](https://github.com/drawthingsai/draw-things-community)

**Stagnant / maintenance-only**
- Fooocus: 54,123 stars, GPL-3.0; README: "Project Status: Limited Long-Term Support (LTS) with Bug Fixes Only", SDXL-only; last release v2.5.5 (2024-08-12), last push 2025-12-01 (STALE). — [GitHub](https://github.com/lllyasviel/Fooocus)
- Forge (lllyasviel/stable-diffusion-webui-forge): 13,216 stars, AGPL-3.0, last push 2025-07-31 (STALE). — [GitHub](https://github.com/lllyasviel/stable-diffusion-webui-forge)
- AUTOMATIC1111 stable-diffusion-webui: 165,429 stars, AGPL-3.0, last push 2026-03-02 (STALE by the 6-month rule). — [GitHub](https://github.com/AUTOMATIC1111/stable-diffusion-webui)
- DiffusionBee: 13,596 stars, AGPL-3.0, last release 2.5.3 (2024-08-14), last push 2024-10-30 (STALE, over two years). — [GitHub](https://github.com/divamgupta/diffusionbee-stable-diffusion-ui)

**Apple Silicon speeds reported (secondary sources, methodology thin)**
- M4 Pro 24 GB: ComfyUI SDXL 1024px/25 steps ~20-40 s; ComfyUI FLUX.1-dev Q6_K 1024px/20 steps ~50-90 s; ComfyUI Z-Image-Turbo 1024px/9 steps ~60-80 s; Draw Things FLUX 1024px ~50 s; DiffusionBee FLUX-dev 704px ~6 min and SDXL 1024px ~1-2 min. The article claims Draw Things is ~20% faster than ComfyUI on the same hardware but gives no side-by-side figure, and does not document methodology. — [heyuan110.com, 2026-02-15](https://www.heyuan110.com/posts/ai/2026-02-15-mac-mini-local-image-generation/)
- Qwen-Image 2.1 on Mac: M5 Max via mflux, 1024px/40 steps bf16 ~1.5 s/step, ~78 s total, peak ~46 GB (does not fit 32 GB); mflux `-q 8` peaks ~30.7 GB (no timing published, "leaves almost nothing" on 32 GB); a 32 GB M5 MacBook Pro via a community Core ML conversion took 221-250 s per 1024px image (one tester); M4 Pro 48 GB ComfyUI GGUF 25 steps ~13 s/step, a little over 5 min. — [ModelFit, 2026-09-25](https://modelfit.io/blog/qwen-image-2-1-mac-apple-silicon/)
- FLUX on M4 Max: figures of ~85 s per 1024px (lilting.ch, FLUX.2 klein 9B table) and ~42 s (MacRumors thread, settings unclear) conflict; Apatero repeats the 85 s number. — [lilting.ch](https://lilting.ch/en/articles/flux2-klein-apple-silicon); [MacRumors thread](https://forums.macrumors.com/threads/m4m-and-m3u-for-image-generation-speed-sd-flux-etc.2454524/); [Apatero](https://apatero.com/blog/flux-apple-silicon-m1-m2-m3-m4-complete-performance-guide-2025)
- FLUX.2 klein 4B on M1 Max: 1024px in 30-40 s with mflux / iris.c (per search snippet; page not opened). — [lilting.ch](https://lilting.ch/en/articles/flux2-klein-4b-mflux-iris-m1-max)
- Draw Things "Lightning Draft" (2026-03-24, app v1.20260323.0): on M5 Max, FLUX.2 klein 4B/9B and Z-Image Turbo at recommended settings give "interactive latency of around or under one second locally"; Draw Things claims M5 Max is >3.3x faster than M4 Max for AI workloads. Chart values are in an image, not text. — [Draw Things release notes](https://releases.drawthings.ai/p/introducing-lightning-draft-interactive)
- Draw Things says Qwen-Image runs ~10% slower than FLUX.1 apples-to-apples, and Z-Image Turbo is 1.31-1.41x faster per step than Qwen-Image. — [Draw Things: Qwen Image support](https://releases.drawthings.ai/p/introducing-qwen-image-support); [Draw Things: Z-Image Turbo](https://releases.drawthings.ai/p/quantify-z-image-turbo-efficiency)
- Game-asset-specific Mac timings (SpriteKiln on Apple M5 Pro 48 GB, ComfyUI 0.41 on MPS): text-to-pixel-art 64x64 sprite with Z-Image Turbo 8 steps @1024 ~15 s warm (76 s cold); 8-direction rotation sheet 138 s; 4-dir walk spritesheet 52-74 s; seamless tile 10-48 s; autotile tilesets 14 s; sprite normal map 10 s; HD 768px transparent PNG 50 s; Wan 2.2 14B Q4 animation (33 frames @640²) 500-640 s; full 8-direction animated sheet ~40 min. — [brunocpf/spritekiln README §5](https://github.com/brunocpf/spritekiln)

### Inferences
- For a 32 GB Mac the practical stack is ComfyUI (or Draw Things / mflux for speed) with SDXL-class or 4B-class distilled models (FLUX.2 klein 4B, Z-Image Turbo). Qwen-Image and 14B video models (Wan 2.2) work but are minutes-per-output and memory-tight.
- New 2D game-asset tooling in 2026 targets ComfyUI as the backend almost universally (Krita AI, SwarmUI, SpriteKiln, Sprite Forge, Spiffy Asset Studio, MCP servers), so "pick ComfyUI" is the low-regret choice; the front-end is a taste question on top of it.
- The ComfyUI Desktop repo move (archived -> Comfy-Desktop) means older install guides point at a dead repo.

### Gaps
- No controlled, same-settings benchmark across ComfyUI vs Draw Things vs mflux on one 32 GB M-series machine was found; all Mac figures are from blogs/forums/README tables with thin methodology.
- Comfy-Desktop's licence is not detected by GitHub (NOASSERTION); LICENSE file not read.
- Draw Things app licence (as opposed to the community repo) not stated on the pages read.

## ComfyUI node packs for game assets (pixel art, sprite sheets, tiling, background removal, 3D)

### Takeaway
General-purpose packs (background removal, tiling, 3D wrappers) are well maintained, but the older pixel-art packs have slowed down. In late 2026 the work moved to full "game-art suites" built on ComfyUI (SpriteKiln, Sprite Forge, Spiffy Asset Studio) that bundle pixel-grid recovery, palettes, rotations, sprite sheets and normal maps. ComfyUI-3D-Pack is going stale; TRELLIS.2 and Hunyuan3D 2.1 wrappers carry 3D.

### Cited Findings
**Pixel art**
- ComfyUI-PixelArt-Detector (dimtoneff): 461 stars, MIT, last push 2025-10-31 (STALE); "Generate, downscale, change palettes and restore pixel art images with SDXL". — [GitHub](https://github.com/dimtoneff/ComfyUI-PixelArt-Detector)
- comfy_pixelization (filipemeneses): 143 stars, no licence detected, last push 2026-02-14 (STALE). — [GitHub](https://github.com/filipemeneses/comfy_pixelization)
- Astropulse/pixeldetector (standalone downscale/restore script, used by several node packs): 374 stars, MIT, last push 2024-04-04 (STALE); Astropulse/sd-palettize 205 stars, no licence, last push 2024-04-18 (STALE). — [pixeldetector](https://github.com/Astropulse/pixeldetector); [sd-palettize](https://github.com/Astropulse/sd-palettize)
- ComfyUI-PixelPipeline (PeaarLi): 9 stars, pushed 2026-09-28; "grid restore, palette quantisation". Very small. — [GitHub](https://github.com/PeaarLi/ComfyUI-PixelPipeline)

**Game-art suites on ComfyUI (2026)**
- SpriteKiln (brunocpf): GPL-3.0 (README §9), 74 stars, pushed 2026-10-22. ComfyUI node pack (41 nodes) + 30 workflows + model downloader (~73 GB for core+anim) + CLI + optional browser UI. Covers text->pixel art (Z-Image Turbo + pixel LoRA), reference/edit/inpaint (FLUX.2 klein 4B), 4/8-direction rotation, walk sheets, Wan 2.2 animation, seamless tiles, autotile tilesets (wang16/blob47), equipment layers, rig parts (SAM 3.1), normal maps. Explicitly modelled on Retro Diffusion and PixelLab features. Developed and tested on Apple M5 Pro 48 GB, MPS; NVIDIA "untested". — [GitHub](https://github.com/brunocpf/spritekiln)
- Separate repo with the same name, LucasJRamos/spritekiln: 220 stars, created 2026-10-21, licence NOASSERTION, "Animated pixel-art sprites (8-direction top-down or side view) from procedural 3D models". Different project; name collision worth flagging. — [GitHub](https://github.com/LucasJRamos/spritekiln)
- Sprite Forge (Noamcelermajer/comfyui-text-to-sprite-mcp): 13 stars, MIT, pushed 2026-11-19. ComfyUI-backed MCP server + CLI: transparent sprites, "true pixel art" via grid recovery (edge-profile cell detection, OKLab palette matching, named palettes PICO-8/GB/NES/Endesga 32/Sweetie 16 or one frozen game palette), 4/8-dir turnarounds, animation sheets, seamless tiles, normal maps, BiRefNet cut-out + defringe, TexturePacker/Phaser JSON atlases. Only installs Apache-2.0/MIT models (excludes Qwen-Image 2.1, FLUX.2 klein 9B, RMBG-2.0 for licence reasons). NVIDIA only ("Everything runs on your own NVIDIA card"). Sister repos for 3D and audio. — [GitHub](https://github.com/Noamcelermajer/comfyui-text-to-sprite-mcp)
- Spiffy Asset Studio (formerly Game Asset Studio, JaySpiffy/GameAssetStudio): 467 stars, MIT (LICENSE file read), Community 1.3.2 Beta released 2026-12-14. Local 2D/2.5D suite: hero sprites, 4/8-dir Wan 2.2 and MiniMax H3 animations, pluggable ComfyUI video workflows, 47-tile autotiles, 2D normal maps; exports to Godot 4 and Unity. Install requires Windows + Docker Desktop + NVIDIA GPU. — [GitHub](https://github.com/JaySpiffy/GameAssetStudio)
- OpenCartridge (camenduru): 40 stars, MIT, created 2026-10-29, "local-first AI game asset suite: a canvas for composing images, sprite...". — [GitHub](https://github.com/camenduru/OpenCartridge)
- Comfy-Org publishes an official "sprite sheet generator" use-case workflow page. — [comfy.org](https://comfy.org/workflows/use-cases/sprite-sheet-generator/) (not opened)
- Comfyui-H3Anim (Ercelcan): 134 stars, Apache-2.0, "MiniMax H3 animation generation, transparency, and sprite-sheet ex[port]". — [GitHub](https://github.com/Ercelcan/Comfyui-H3Anim)

**Tiling**
- ComfyUI-seamless-tiling (spinagon): 297 stars, GPL-3.0, last push 2026-02-12 (STALE). Alternatives: SparknightLLC/ComfyUI-MakeSeamlessTexture (33 stars, no licence, 2026-01-30, STALE), OliverCrosby/ComfyUI-Universal-Seamless-Tiles (16 stars, MIT, 2026-07-14). — [seamless-tiling](https://github.com/spinagon/ComfyUI-seamless-tiling); [MakeSeamlessTexture](https://github.com/SparknightLLC/ComfyUI-MakeSeamlessTexture); [Universal-Seamless-Tiles](https://github.com/OliverCrosby/ComfyUI-Universal-Seamless-Tiles)

**Background removal / transparency**
- ComfyUI-RMBG (1038lab): 2,292 stars, GPL-3.0 (node code; individual models carry their own licences), pushed 2026-12-16. — [GitHub](https://github.com/1038lab/ComfyUI-RMBG)
- LayerDiffuse (native transparent-PNG generation): lllyasviel/LayerDiffuse 2,226 stars, Apache-2.0, last push 2024-06-16 (STALE); huchenlei/ComfyUI-layerdiffuse 1,772 stars, Apache-2.0, last push 2025-02-25 (STALE). — [LayerDiffuse](https://github.com/lllyasviel/LayerDiffuse); [ComfyUI-layerdiffuse](https://github.com/huchenlei/ComfyUI-layerdiffuse)
- WAS Node Suite (general image processing, masking): 1,924 stars, MIT, pushed 2026-12-18 ("v3 Reborn"). — [GitHub](https://github.com/WASasquatch/was-node-suite-comfyui)

**Animation / 3D**
- ComfyUI-AnimateDiff-Evolved: 3,582 stars, Apache-2.0, last push 2026-07-28. — [GitHub](https://github.com/Kosinkadink/ComfyUI-AnimateDiff-Evolved)
- ComfyUI-3D-Pack (MrForExample): 3,952 stars, MIT, last release v0.1.6 (2025-08-07), last push 2025-12-29 (STALE by ~6 months). — [GitHub](https://github.com/MrForExample/ComfyUI-3D-Pack)
- kijai/ComfyUI-Hunyuan3DWrapper: 1,066 stars, licence NOASSERTION, last push 2026-03-16 (STALE). visualbruno/ComfyUI-Hunyuan3d-2-1: 405 stars, NOASSERTION, pushed 2026-12-16 (active). — [kijai](https://github.com/kijai/ComfyUI-Hunyuan3DWrapper); [visualbruno](https://github.com/visualbruno/ComfyUI-Hunyuan3d-2-1)
- TRELLIS.2 wrappers: visualbruno/ComfyUI-Trellis2 909 stars, MIT, pushed 2026-12-16; PozzettiAndrea/ComfyUI-TRELLIS2 581 stars, MIT, pushed 2026-08-24. sakalond/ComfyUI-LATO2 (69 stars, GPL-3.0) does low-poly remeshing of TRELLIS.2/Hunyuan outputs. — [ComfyUI-Trellis2](https://github.com/visualbruno/ComfyUI-Trellis2); [ComfyUI-TRELLIS2](https://github.com/PozzettiAndrea/ComfyUI-TRELLIS2); [ComfyUI-LATO2](https://github.com/sakalond/ComfyUI-LATO2)
- ComfyUI-qwenmultiangle (jtydhr88): 1,482 stars, MIT, 3D camera-angle control for Qwen image edit (useful for character turnarounds). — [GitHub](https://github.com/jtydhr88/ComfyUI-qwenmultiangle)

### Inferences
- The "classic" pixel-art packs (PixelArt-Detector, pixeldetector, sd-palettize) are stale; pixel-grid recovery has moved inside newer suites (Sprite Forge, SpriteKiln) that combine generation, cleanup, and export.
- Many 3D wrappers lack a detected licence (NOASSERTION) and wrap models with restrictive licences (Hunyuan3D's Tencent community licence, outside this scope); check each before commercial use.
- For a Mac user, SpriteKiln is the only game-art suite found that was built and timed on Apple Silicon; Sprite Forge and Spiffy Asset Studio are NVIDIA-only.

### Gaps
- ComfyUI Registry download counts were not checked (registry pages not fetched); stars are the only popularity signal here.
- Licences of NOASSERTION repos (Hunyuan3D wrappers, LucasJRamos/spritekiln) not read.

## Pixel-art editor integrations (Aseprite, Pixelorama, LibreSprite)

### Takeaway
The editors themselves are healthy; the AI layer on top is almost entirely MCP servers that let a coding agent draw pixel by pixel in Aseprite or LibreSprite, rather than diffusion plugins. Aseprite is source-available under a EULA, not open source; Pixelorama (MIT) and LibreSprite (GPL-2.0) are the open options.

### Cited Findings
- Aseprite: 41,662 stars, pushed 2026-12-17; GitHub detects no licence and the repo's EULA.txt is an "END-USER LICENSE AGREEMENT FOR ASEPRITE" with Igara Studio S.A. (i.e. not OSI open source). — [GitHub](https://github.com/aseprite/aseprite); [EULA.txt](https://github.com/aseprite/aseprite/blob/main/EULA.txt)
- Pixelorama: 11,477 stars, MIT, v1.2.4 released 2026-11-03 (built in Godot). — [GitHub](https://github.com/Orama-Interactive/Pixelorama)
- LibreSprite (GPL-2.0 fork of old Aseprite): 9,006 stars, v1.3 released 2026-10-02. — [GitHub](https://github.com/LibreSprite/LibreSprite)
- Aseprite AI Artist (with-pebbly/aseprite-ai-artist): 892 stars, MIT, v0.9.0 released 2026-12-13. Aseprite extension + MCP server; the agent paints into the open Aseprite document, each step is one undo, and it "looks at its own work after every step". Works with Claude Code, Codex CLI, Gemini CLI, Cursor, VS Code, Windsurf, OpenCode; installs as a Claude Code plugin. Needs Aseprite 1.3+, Node 22.6+, macOS/Linux/Windows. — [GitHub](https://github.com/with-pebbly/aseprite-ai-artist)
- willibrandon/pixel-mcp (167 stars, MIT) and willibrandon/pixel-plugin (452 stars, MIT, Claude Code plugin) for Aseprite: last push 2025-10 (STALE). — [pixel-mcp](https://github.com/willibrandon/pixel-mcp); [pixel-plugin](https://github.com/willibrandon/pixel-plugin)
- asugan/aseprite-mcp-rust: 55 stars, MIT, "144 tools", created and pushed 2026-12-14 (brand new). — [GitHub](https://github.com/asugan/aseprite-mcp-rust)
- LibreSprite-MCP (Snehil-Shah): 53 stars, GPL-2.0, pushed 2026-10-22. — [GitHub](https://github.com/Snehil-Shah/LibreSprite-MCP)
- TangTaksin/Aseprite-Sprite-Generator: 19 stars, no licence, "Local AI-powered pixel art sprite generator extension for Aseprite" (diffusion-style, tiny). — [GitHub](https://github.com/TangTaksin/Aseprite-Sprite-Generator)
- Agent-first pixel tools outside editors: skulitom/Pixelbolt (191 stars, MIT, "JSON recipes to PNG, APNG and sprite atlases"), marmikshah/atelier (111 stars, MIT, "Offline pixel art editor for game developers and AI agents... pack textures"), Gamezxz/pixel-art-studio (153 stars, MIT, an Agent Skill, "no Aseprite, no MCP, no diffusion"). — [Pixelbolt](https://github.com/skulitom/Pixelbolt); [atelier](https://github.com/marmikshah/atelier); [pixel-art-studio](https://github.com/Gamezxz/pixel-art-studio)
- Krita MCP servers exist but are small (nanayax3/krita-mcp 69 stars MIT, last push 2026-02-26, STALE; several under 25 stars). — [nanayax3/krita-mcp](https://github.com/nanayax3/krita-mcp)

### Inferences
- Two distinct approaches: (a) LLM draws pixels directly through an editor MCP (crisp, palette-exact, slow, limited to small sprites); (b) diffusion generates then pixel-grid recovery cleans up (richer art, needs cleanup). Pixelorama has no notable AI plugin found.

### Gaps
- No Pixelorama AI extension found via GitHub search; Pixelorama extension store not checked.
- Commercial Aseprite AI options (e.g. Retro Diffusion's Aseprite extension) not reviewed since closed-source.

## Game-engine and Blender integrations

### Takeaway
Engine MCP servers (Unity, Godot, Unreal) and Blender MCP are big and active, but they automate the editor rather than generate images; image generation comes from pairing them with a ComfyUI MCP. Dream Textures is fading; StableGen is the active Blender texturing add-on.

### Cited Findings
- Blender MCP (ahujasid, repo now named `mcp-for-blender`; README: "Community plugin to control Blender 3D with any LLM of your choice. Not affiliat[ed]"): 39,923 stars, GPL-3.0, pushed 2026-12-16, no tagged releases. — [GitHub](https://github.com/ahujasid/mcp-for-blender)
- StableGen (sakalond): 1,916 stars, GPL-3.0, v0.5.0 released 2026-11-04; Blender add-on that projects ComfyUI-generated textures onto 3D models. — [GitHub](https://github.com/sakalond/StableGen)
- Dream Textures (carson-katri): 8,303 stars, GPL-3.0, last release 0.4.1 (2024-08-26), last push 2026-09-17. Releases stale for 2+ years. — [GitHub](https://github.com/carson-katri/dream-textures)
- ComfyUI-BlenderAI-node (AIGODLIKE): 1,617 stars, GPL-3.0, last push 2025-11-28 (STALE). — [GitHub](https://github.com/AIGODLIKE/ComfyUI-BlenderAI-node)
- Unity MCP (CoplayDev): 16,799 stars, MIT, v10.3.0 released 2026-10-04, pushed 2026-12-15. — [GitHub](https://github.com/CoplayDev/unity-mcp)
- Godot AI (hi-godot/godot-ai): 4,196 stars, MIT, created 2026-04-12, pushed 2026-12-18; connects Claude Code/Codex/Cursor to a running Godot 4.7+ editor (scenes, scripts, signals, tests); installs from Godot's Asset Store. Its demo note says "Built entirely in code with Godot AI, no AI-generated art", i.e. it does not generate assets itself. — [GitHub](https://github.com/hi-godot/godot-ai)
- Coding-Solo/godot-mcp: 7,156 stars, MIT, last push 2026-04-16 (STALE). — [GitHub](https://github.com/Coding-Solo/godot-mcp)
- Unreal MCP (chongdashu): 2,173 stars, no licence detected, last push 2025-04-22 (STALE). — [GitHub](https://github.com/chongdashu/unreal-mcp)
- Godot asset-gen plugins are tiny: kbraiden/pixelmaker-godot-plugin (9 stars, MIT, "AI-powered pixel art generator for the Godot 4 editor"), arigbs/Godot-Comfy-AI (13 stars, ComfyUI API front-end in Godot, last push 2024-05, STALE). — [pixelmaker](https://github.com/kbraiden/pixelmaker-godot-plugin); [Godot-Comfy-AI](https://github.com/arigbs/Godot-Comfy-AI)
- genex-games/genex-desktop: 963 stars, MIT, "Open-source desktop app for AI-native game dev. Build in Unreal Engine, Unity, G[odot]". — [GitHub](https://github.com/genex-games/genex-desktop)

### Inferences
- For a Godot workflow, the realistic loop is: ComfyUI MCP (or Sprite Forge/SpriteKiln CLI) writes PNG/atlas files into the project, then Godot AI / godot-mcp wires them into scenes.

### Gaps
- Unity/Unreal open-source plugins that generate images in-editor (not via MCP) were not found in searches beyond the tiny ones above.

## MCP servers for asset generation

### Takeaway
ComfyUI MCP servers are the main bridge from coding agents to local image models; artokun/comfyui-mcp (1,017 stars, MIT, v1.0.0 on 2026-12-18) is the most complete. Dedicated "game asset" MCPs exist but most are small, NVIDIA-only or call hosted APIs.

### Cited Findings
- artokun/comfyui-mcp: 1,017 stars, MIT, v1.0.0 released 2026-12-18. "Local-first, agent-native control plane for ComfyUI": MCP server + sidebar agent; 38 MCP tools, 42 skills (FLUX, WAN, LTX 2.3, Qwen, Z-Image, etc.), installs via `npx -y comfyui-mcp` in Claude Code config; macOS/Linux/Windows; auto-detects ComfyUI install and port; agent builds and runs workflows. Companion "ComfyUI Agent Panel" is on the Comfy Registry. — [GitHub](https://github.com/artokun/comfyui-mcp)
- joenorton/comfyui-mcp-server: 414 stars, Apache-2.0, pushed 2026-12-17. — [GitHub](https://github.com/joenorton/comfyui-mcp-server)
- lalanikarim/comfy-mcp-server: 46 stars, MIT, last push 2025-03-02 (STALE). — [GitHub](https://github.com/lalanikarim/comfy-mcp-server)
- Pixelle-MCP (ATH-MaaS): 1,134 stars, MIT, "Multimodal AIGC Solution based on ComfyUI + MCP + LLM", last push 2025-12-17 (STALE, about 12 months idle). — [GitHub](https://github.com/ATH-MaaS/Pixelle-MCP)
- comfyui_LLM_party (heshengtao): 2,393 stars, AGPL-3.0, includes an MCP server inside ComfyUI, last push 2026-07-29. — [GitHub](https://github.com/heshengtao/comfyui_LLM_party)
- sato942/game-asset-mcp: 169 stars, MIT, 2D pixel art + 3D (InstantMesh, Hunyuan3D-2, Hunyuan3D-2mini-Turbo) via Hugging Face Spaces (remote), last push 2026-05-29 (STALE); README banner "Project owner will look into this repository soon, expect an update in JUNE 2026"; originally by MubarakHAlketbi per Glama link. — [GitHub](https://github.com/sato942/game-asset-mcp)
- Sprite Forge (comfyui-text-to-sprite-mcp), see node-pack section: MIT, 13 stars, NVIDIA-only, most game-specific feature set found (pixel-grid recovery, atlases, normal maps). — [GitHub](https://github.com/Noamcelermajer/comfyui-text-to-sprite-mcp)
- pixellab-code/pixellab-mcp (MCP for the hosted PixelLab service): 56 stars, no licence, last push 2025-08-10 (STALE); closed service, listed only for comparison. — [GitHub](https://github.com/pixellab-code/pixellab-mcp)
- Other listings (mostly hosted/paid, not verified): SpriteForge, Spritefy, SpriteFuse, SpriteCook MCPs on mcpservers.org; ComfyMCP Studio (tuannguyen14/ComfyAI-MCP-GameAssets) and PurlieuStudios/comfyui-mcp (ComfyUI-to-Godot bridge) on Glama. — [mcpservers.org Spritefy](https://mcpservers.org/servers/spritefy-com-mcp); [Glama ComfyAI-MCP-GameAssets](https://glama.ai/mcp/servers/tuannguyen14/ComfyAI-MCP-GameAssets); [Glama PurlieuStudios](https://glama.ai/mcp/servers/@PurlieuStudios/comfyui-mcp/blob/eaa5d9f34160f648da7faf35abd19b6dace520c5/README.md)
- Agent-skill packs (not MCP but same purpose): 0xheycat/isometric-game-skills (68 stars, MIT, "ComfyUI art pipelines, seamless terrain, sprites"), scenario-labs/skills (5,155 stars, MIT, but for the hosted Scenario API). — [isometric-game-skills](https://github.com/0xheycat/isometric-game-skills); [scenario-labs/skills](https://github.com/scenario-labs/skills)
- End-to-end evidence: Spiffy Asset Studio README says its example Godot 4 games used art "made locally with Spiffy Asset Studio" and "their code was written with AI coding agents"; Aseprite AI Artist shows a 500x400, 384-frame, 24-layer animation "drawn by Claude Opus 5.5 through this server". A Claude Code GitHub feature request notes Claude Code "cannot produce game-ready visual assets" on its own. — [GameAssetStudio](https://github.com/JaySpiffy/GameAssetStudio); [aseprite-ai-artist](https://github.com/with-pebbly/aseprite-ai-artist); [claudeissues.com #23077](https://claudeissues.com/issue/23077-feature-request-better-graphics-visual-asset-support-for-game-development)
- pixelartistry/PixelArtistry-Kimi-Game-Pipeline (17 stars): "Kimi Code drives ComfyUI, Blender and Godot" on Windows. — [GitHub](https://github.com/pixelartistry/PixelArtistry-Kimi-Game-Pipeline)

### Inferences
- The typical agent pattern: agent calls a ComfyUI MCP to queue a workflow, gets PNG paths back, then runs cleanup (background removal, pixel snap, atlas pack) via CLI or a game-specific MCP, then an engine MCP places assets. artokun/comfyui-mcp is the only ComfyUI MCP with both high adoption and a fresh 1.0 release.

### Gaps
- No independent blog/Reddit/HN write-up of an agent generating a full game's asset set end to end was found in this pass; the evidence is from project READMEs (self-reported).
- Reddit r/aigamedev, r/comfyui threads were not read (not fetched in this pass).

## Pipeline glue: sprite-sheet packers, palette tools, batch background removal

### Takeaway
rembg (26k stars, MIT, released 2026-12-18) and BiRefNet (MIT) are the default batch background-removal tools; free-tex-packer (MIT) is the main open TexturePacker alternative. Standalone palette/pixel-snap CLIs are small or stale, with the better implementations now inside Sprite Forge and SpriteKiln.

### Cited Findings
- rembg (danielgatis): 26,265 stars, MIT, v2.0.94 released 2026-12-18; Python CLI/library for batch background removal. — [GitHub](https://github.com/danielgatis/rembg)
- BiRefNet (ZhengPeng7): 4,547 stars, MIT, pushed 2026-12-15; used for cut-outs by Sprite Forge. — [BiRefNet](https://github.com/ZhengPeng7/BiRefNet); [Sprite Forge README](https://github.com/Noamcelermajer/comfyui-text-to-sprite-mcp)
- Sprite Forge excludes RMBG-2.0 from default installs because its licence is not Apache/MIT. — [Sprite Forge README](https://github.com/Noamcelermajer/comfyui-text-to-sprite-mcp)
- free-tex-packer (odrick): 1,304 stars, MIT, pushed 2026-11-24; free-tex-packer-core (152 stars, MIT) is the scriptable library. — [free-tex-packer](https://github.com/odrick/free-tex-packer); [free-tex-packer-core](https://github.com/odrick/free-tex-packer-core)
- Other packers: crashinvaders/gdx-texture-packer-gui (712 stars, Apache-2.0, last push 2024-08, STALE); ChevyRay/crunch (321 stars, CLI packer "created for Celeste", last push 2024-04, STALE); wo1fsea/PyTexturePacker (140 stars, MIT, last push 2024-07, STALE). — [gdx-texture-packer-gui](https://github.com/crashinvaders/gdx-texture-packer-gui); [crunch](https://github.com/ChevyRay/crunch); [PyTexturePacker](https://github.com/wo1fsea/PyTexturePacker)
- hyhy111/game-assets-maker: 178 stars, MIT, "Turn videos into game-ready animation frames. Extract, remove backgrounds, align & trim". — [GitHub](https://github.com/hyhy111/game-assets-maker)
- Palette/downscale: Astropulse/pixeldetector (MIT, stale), noelruault/pixelize (6 stars, MIT), yogthos/pixel-mosaic (40 stars). — [pixeldetector](https://github.com/Astropulse/pixeldetector); [pixelize](https://github.com/noelruault/pixelize); [pixel-mosaic](https://github.com/yogthos/pixel-mosaic)

### Inferences
- A minimal open pipeline on a Mac: generate in ComfyUI/mflux -> `rembg` batch -> pixel snap/palette (pixeldetector or SpriteKiln/Sprite Forge's code) -> free-tex-packer-core for atlas + JSON.
- Aseprite's own CLI can also pack sheets, but Aseprite isn't open source.

### Gaps
- Did not verify whether rembg's newer model options (e.g. BiRefNet variants) run on MPS or only CPU on macOS.
- No benchmark of rembg/BiRefNet throughput on Apple Silicon found.

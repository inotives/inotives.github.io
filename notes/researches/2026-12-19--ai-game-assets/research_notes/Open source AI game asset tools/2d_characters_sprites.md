# Open-source AI tools for 2D character sprites and sprite-sheet animation (Dec 2026)

Method note: GitHub numbers (stars, licence SPDX id, last push) were pulled from the GitHub REST API on 2026-12-19. Hugging Face numbers come from the HF models API on the same day: `downloads` there is the **last-30-days** count, `likes` is all-time. Civitai numbers come from the Civitai public API (`downloadCount`, all-time) on the same day. Licences were read from the HF model card licence field or the LICENSE file itself where stated.

## Which pixel-art and sprite LoRAs/fine-tunes are most downloaded/trending right now (HF and Civitai)?

### Takeaway
The pixel-art LoRA scene has moved off SDXL/FLUX.1-dev onto the small Apache-2.0 bases released in late 2025-2026: Z-Image-Turbo, FLUX.2-klein-4B, Qwen-Image(-2512/-Edit-2511) and, newest, MOSS-Image. The old SDXL `nerijs/pixel-art-xl` still has the most monthly downloads on HF by inertia, but every runner-up is a 2025-26 adapter. For sprite *sheets* specifically, the stand-out is svntax-dev's 4-direction walk-sheet LoRAs for FLUX.2-klein-base-4B and Qwen-Image-Edit-2511 (both Apache-2.0 on Apache-2.0 bases, so commercially clean).

### Cited Findings

**Hugging Face, search "pixel-art", sorted by 30-day downloads (2026-12-19)** — [HF models API](https://huggingface.co/api/models?search=pixel-art&sort=downloads&direction=-1)
- `nerijs/pixel-art-xl` (SDXL 1.0 LoRA): 45,940 downloads/30d, 673 likes, last updated 2023-11-09, licence `creativeml-openrail-m` (older, pre-2025; still the most downloaded) — [HF](https://huggingface.co/nerijs/pixel-art-xl)
- `tarn59/pixel_art_style_lora_z_image_turbo` (base Tongyi-MAI/Z-Image-Turbo): 25,736 dl/30d, 62 likes, 2025-11-30, Apache-2.0 — [HF](https://huggingface.co/tarn59/pixel_art_style_lora_z_image_turbo)
- `Limbicnation/pixel-art-lora` (base FLUX.2-klein-4B): 16,302 dl/30d, 68 likes, updated 2026-05-28, Apache-2.0; rank 64/alpha 128; card lists sprite/game-asset prompts with transparent background; trained on a 500-image synthetic pixel-art character dataset built partly with Qwen-Image-Edit-2511 (the dataset page carries a partial-NSFW warning) — [HF model](https://huggingface.co/Limbicnation/pixel-art-lora); [dataset](https://huggingface.co/datasets/Limbicnation/pixel-art-character)
- `e-n-v-y/Krea-2-Pixel-Art` (base krea/Krea-2-Raw): 5,013 dl/30d, 70 likes, 2026-09-16, adapter tagged MIT but base is Krea 2 Community License (see licence notes below) — [HF](https://huggingface.co/e-n-v-y/Krea-2-Pixel-Art)
- `adirik/pixel-art-lora-flux.2-klein-4B` (base FLUX.2-klein-base-4B): 2,900 dl/30d, Apache-2.0, 2026-08-04 — [HF](https://huggingface.co/adirik/pixel-art-lora-flux.2-klein-4B)
- artificialguybr "Pixel Art Redmond" family, re-released 2026-07-20 for several bases: Z-Image-Turbo version 1,551 dl/30d (Apache-2.0), Qwen-Image-2512 version 1,431 dl/30d (Apache-2.0), SDXL version 1,548 dl/30d / 90 likes (openrail-m), SD1.5 version 3,918 dl/30d — [HF Qwen](https://huggingface.co/artificialguybr/PIXELART-REDMOND-QWENIMAGE); [HF Z-Image](https://huggingface.co/artificialguybr/PIXELART-REDMOND-ZIMAGETURBO); [HF SDXL](https://huggingface.co/artificialguybr/PixelArtRedmond)
- `prithivMLmods/Qwen-Image-2512-Pixel-Art-LoRA`: 1,425 dl/30d, 21 likes, 2026-01-05, Apache-2.0, trigger "Pixel Art" — [HF](https://huggingface.co/prithivMLmods/Qwen-Image-2512-Pixel-Art-LoRA)
- `Angais/MOSS-Image-PixelArt-16x16` (base OpenMOSS-Team/MOSS-Image-Base, Apache-2.0): 1,046 dl/30d, 30 likes, 2026-11-08; `ProbablyHumanAB/moss-pixelart-v.0.3` 725 dl/30d, 2026-10-30 — newest base to gain pixel LoRAs — [HF](https://huggingface.co/Angais/MOSS-Image-PixelArt-16x16)
- `UmeAiRT/FLUX.1-dev-LoRA-Modern_Pixel_art`: 1,054 dl/30d, 72 likes, 2024-09-26; adapter MIT but base FLUX.1-dev is non-commercial (older) — [HF](https://huggingface.co/UmeAiRT/FLUX.1-dev-LoRA-Modern_Pixel_art)

**Hugging Face, sprite-sheet-specific (search "sprite"/"spritesheet")** — [HF models API](https://huggingface.co/api/models?search=spritesheet&sort=downloads&direction=-1)
- `svntax-dev/pixel_spritesheet_4walk_small_lora_v1` (base FLUX.2-klein-base-4B): 2,674 dl/30d, 49 likes, Apache-2.0. Generates a 512×512 4×4 sheet of a 32×32 character: 3 walk frames each facing down/left/right/up plus arms-raised, jump-left, jump-right and lying-down frames. Works in ComfyUI's stock FLUX.2 Klein base text-to-image and edit workflows; author says the *distilled* Klein 4B "ruins the quality of the pixels and the consistency", use the base — [HF card](https://huggingface.co/svntax-dev/pixel_spritesheet_4walk_small_lora_v1)
- `svntax-dev/pixel_spritesheet_4walk_combat_32x48_v1` (base Qwen-Image-Edit-2511): 743 dl/30d, 19 likes, Apache-2.0; v2 (2026-11-11) moves to base `Boogu/Boogu-Image-0.1-Edit` (Apache-2.0) — [HF v1](https://huggingface.co/svntax-dev/pixel_spritesheet_4walk_combat_32x48_v1); [HF v2](https://huggingface.co/svntax-dev/pixel_spritesheet_4walk_combat_32x48_v2)
- `Teluv/Wan_Video_Attack_Sprite_Animation` (image-to-video LoRA for Wan2.2-TI2V-5B and Wan2.2-I2V-A14B): 802 dl/30d, 21 likes, Apache-2.0, 2025-08-30 — [HF card](https://huggingface.co/Teluv/Wan_Video_Attack_Sprite_Animation)
- `xocialize/spritesheet-FLUX.2-klein-4B-lora` 352 dl/30d (Apache-2.0); `Mystic07/flux-lora-spritesheet` 379 dl/30d on FLUX.2-klein-base-9B (licence "other": inherits FLUX non-commercial) — [HF](https://huggingface.co/xocialize/spritesheet-FLUX.2-klein-4B-lora); [HF](https://huggingface.co/Mystic07/flux-lora-spritesheet)
- Older sprite-sheet models still downloaded: `Onodofthenorth/SD_PixelArt_SpriteSheet_Generator` (SD 1.x era, 2023-05, 469 likes, 2,926 dl/30d, Apache-2.0); `sWizad/pokemon-trainer-sprite-pixelart` (SDXL, 2024-04, 113 likes; licence "other") — [HF](https://huggingface.co/Onodofthenorth/SD_PixelArt_SpriteSheet_Generator); [HF](https://huggingface.co/sWizad/pokemon-trainer-sprite-pixelart)

**Civitai (query "pixel art"/"sprite sheet", LoRA, sorted Most Downloaded, period Year)** — [Civitai API](https://civitai.com/api/v1/models?query=pixel%20art&sort=Most%20Downloaded&period=Year&types=LORA)
- "[LuisaP] MOSS! PIXEL ART REFINER" (MOSS Image): 13,308 downloads, published 2026-10-21 — [Civitai 10706](https://civitai.com/models/10706)
- "PixelArtRedmond - Pixel Art Loras" (latest version on Qwen): 12,109, 2026-02-17 — [Civitai 144684](https://civitai.com/models/144684)
- "Commodore 64 style pixel art" (Anima): 8,667, 2026-10-24; "Aziib Pixel Style" (MOSS Image): 8,004, 2026-11-24 — [Civitai 304097](https://civitai.com/models/304097); [Civitai 672328](https://civitai.com/models/672328)
- "RPG Character Sprite [Anima] [Illustrious]": 7,683, 2026-05-21; "Pixel Art Sprite - Elin - Style Anima LORA": 3,182; "Krea 2 Pixel Art": 3,584; "Walking Sprite" (Illustrious, 2025-04): 2,221 — [Civitai 1397312](https://civitai.com/models/1397312); [Civitai 2942217](https://civitai.com/models/2942217); [Civitai 1437914](https://civitai.com/models/1437914)
- Civitai's per-model `allowCommercialUse` flags are set by uploaders (e.g. "Image, Rent, Sell" on the MOSS refiner); they do not override the base-model licence — [Civitai API](https://civitai.com/api/v1/models?query=pixel%20art&sort=Most%20Downloaded&period=Year&types=LORA)

**Base-model licences (from HF model card licence field)** — these decide commercial use for every LoRA above
- Apache-2.0 (commercial OK): FLUX.2-klein-4B (507,531 dl/30d), Z-Image-Turbo (842,907 dl/30d, 5,423 likes), Z-Image, Qwen-Image-2512, Qwen-Image-Edit-2511 (215,385 dl/30d), Wan2.2-I2V-A14B, Wan2.2-TI2V-5B, MOSS-Image-Base, Boogu-Image-0.1-Edit — [FLUX.2-klein-4B](https://huggingface.co/black-forest-labs/FLUX.2-klein-4B); [Z-Image-Turbo](https://huggingface.co/Tongyi-MAI/Z-Image-Turbo); [Qwen-Image-Edit-2511](https://huggingface.co/Qwen/Qwen-Image-Edit-2511); [Wan2.2-TI2V-5B](https://huggingface.co/Wan-AI/Wan2.2-TI2V-5B); [MOSS-Image-Base](https://huggingface.co/OpenMOSS-Team/MOSS-Image-Base)
- Non-commercial: FLUX.2-klein-9B and FLUX.2-dev (`flux-non-commercial-license`), FLUX.1-dev and FLUX.1-Kontext-dev (`flux-1-dev-non-commercial-license`) — [FLUX.2-klein-9B](https://huggingface.co/black-forest-labs/FLUX.2-klein-9B); [FLUX.1-Kontext-dev](https://huggingface.co/black-forest-labs/FLUX.1-Kontext-dev)
- **Qwen-Image 2.1 (Sept 2026) is NOT Apache-2.0**: it ships under the "Qwen RESEARCH LICENSE AGREEMENT" (released 2026-09-20), granting use "FOR NON-COMMERCIAL PURPOSES ONLY", with commercial use needing a separate licence from Qwen. Downloads: 340,445/30d on Qwen's repo, 9,973,505/30d on the Comfy-Org repack — [LICENSE](https://huggingface.co/Qwen/Qwen-Image-2.1/raw/main/LICENSE); [HF](https://huggingface.co/Comfy-Org/Qwen-Image-2.1)
- Krea 2 (Raw/Turbo, 12B, Jul 2026): "krea-2-community-license"; Krea's licence page sets a US$1,000,000 trailing-12-month revenue threshold above which an enterprise licence is needed — [Krea licence](https://krea.ai/krea-2-licensing); [HF](https://huggingface.co/krea/Krea-2-Raw). Some secondary sources add a 50-seat limit that I could not confirm in the primary text — [invideo](https://invideo.io/blog/open-source-image-models-licenses/)

### Inferences
- For a commercial solo dev, the safe stack is Z-Image-Turbo / FLUX.2-klein-4B / Qwen-Image-2512 / Qwen-Image-Edit-2511 / MOSS-Image plus Apache-2.0 LoRAs. Anything on FLUX.1-dev, FLUX.2-dev/klein-9B, Kontext-dev or Qwen-Image 2.1 is non-commercial unless licensed, regardless of the LoRA's own tag.
- Civitai's 2026 pixel-art momentum sits with Anima and MOSS Image LoRAs, HF's with Z-Image-Turbo and FLUX.2-klein-4B. SDXL pixel LoRAs remain widely downloaded but are legacy.

### Gaps
- Civitai web pages were not opened; only the API listing was used, so per-model licence text and exact base-model versions per LoRA were not checked.
- Krea 2 licence PDF on HF (`LICENSE.pdf`) was not read in full; the seat-limit question is unresolved.
- HF "trending" score (as opposed to downloads) was not captured.

## Which open models/projects do sprite-sheet or frame animation, and which are trending in 2026?

### Takeaway
The 2026 pattern is "design sheet from an image/edit model, then image-to-video per direction, then cut frames and pixel-snap". The video step is Wan 2.2 (Apache-2.0) or MiniMax H3 (open weights, but its licence excludes the EU, UK, South Korea and USA). Most starred "AI sprite sheet" repos are thin pipelines/agent skills that call closed APIs (Codex/ChatGPT, Grok, fal.ai, Gemini); fully local options are fewer and smaller. Dedicated research models (Sprite Sheet Diffusion, 2026 in-betweening papers) have no usable public code.

### Cited Findings

**Video models used for sprite animation**
- Wan 2.2 (Wan-Video/Wan2.2): 20,246 GitHub stars, code Apache-2.0, last push 2026-09-21; weights Apache-2.0 (TI2V-5B and I2V-A14B) — [GitHub](https://github.com/Wan-Video/Wan2.2); [HF TI2V-5B](https://huggingface.co/Wan-AI/Wan2.2-TI2V-5B)
- kijai/ComfyUI-WanVideoWrapper: 6,873 stars, Apache-2.0, pushed 2026-11-13; used by sprite pipelines for the Wan runs — [GitHub](https://github.com/kijai/ComfyUI-WanVideoWrapper)
- MiniMax H3 (video, Jul 2026): `Comfy-Org/MiniMax-H3` 35,330,393 dl/30d, `MiniMaxAI/MiniMax-H3` 6,541,954 dl/30d, 7,459 likes; MiniMax-H3-Image (Nov 2026) 935,413 dl/30d — [HF](https://huggingface.co/MiniMaxAI/MiniMax-H3); [HF Image](https://huggingface.co/MiniMaxAI/MiniMax-H3-Image)
- MiniMax H3 licence: "Applicable Territory means worldwide, excluding … the European Union, the United Kingdom, the Republic of Korea and the United States of America"; you "may not use, reproduce, modify, distribute, or display the MiniMax H3 Works or any of their Outputs … outside the Applicable Territory"; commercial products must display "MiniMax H3" in the UI; written authorisation needed above US$20M yearly revenue (H3) or US$1M annualised revenue / any hosted service (H3-Image); outputs may not be used to improve other models — [H3 LICENSE](https://huggingface.co/MiniMaxAI/MiniMax-H3/raw/main/LICENSE); [H3-Image LICENSE](https://huggingface.co/MiniMaxAI/MiniMax-H3-Image/raw/main/LICENSE)

**Local / open pipelines (GitHub, stats 2026-12-19)**
- themessie/comfy-sprite-lab: 3 stars, no recognised licence (NOASSERTION), pushed 2026-11-17. ComfyUI pipeline to a 48×64, 4-direction walk sheet: Qwen-Image 2.1 makes a 4-view design sheet, Wan 2.2 I2V walks in place per direction on a magenta canvas keyed out by hue, 4 frames picked by gait, then lossless ÷8 downscale. Reports ~3 min per direction on a 12 GB card. Author found direct ÷8 beat every pixel-pass variant, and the Wan 2.1 Pixel Toolkit LoRA gave no gain. A second "H3 route" (MiniMax H3 + SD1.5 + 8bitdiffuser) is "crisper, exact poses" but its results are not published because of H3's territorial licence. `forge.py` generalises to any animation, 1-8 directions — [GitHub README](https://github.com/themessie/comfy-sprite-lab)
  - Conflict: the README labels its Wan route "Qwen-Image 2.1 + Wan 2.2 (Apache-2.0)", but Qwen-Image 2.1's licence is the non-commercial Qwen Research License — [README](https://github.com/themessie/comfy-sprite-lab); [Qwen-Image 2.1 LICENSE](https://huggingface.co/Qwen/Qwen-Image-2.1/raw/main/LICENSE)
- camenduru/OpenCartridge: 40 stars, MIT, pushed 2026-11-14. Local-first asset suite over ComfyUI workers; "3x3 Sprite Sheet / Animation" cartridge uses Qwen Image 2.1 for the sheet edit and MiniMax H3 (+ Kijai 3-step turbo LoRA) for the walk cycle; also a Krea 2 Turbo "Loop Hero style" cartridge. Requires an NVIDIA GPU (~24 GB VRAM) — [GitHub README](https://github.com/camenduru/OpenCartridge)
- camenduru/TostAI-Sprite-Sheet-Studio: 92 stars, no licence file, 2026-10-02, "Turn a raw video into a game-ready sprite sheet" — [GitHub](https://github.com/camenduru/TostAI-Sprite-Sheet-Studio)
- MANFRI-DEV/sprite-sheep: 30 stars, MIT, 2026-09-27; ComfyUI back end with MiniMax H3 and Wan 2.2 — [GitHub](https://github.com/MANFRI-DEV/sprite-sheep)
- grymmjack/pixelmon: 70 stars, MIT, 2026-11-04; ComfyUI + SDXL + Pixel Art XL, states support for AMD ROCm, NVIDIA CUDA and Mac MPS — [GitHub](https://github.com/grymmjack/pixelmon)
- michyaraque/dotsmith: 8 stars, MIT, 2026-12-16; Windows pixel-art sprite studio, Rust + CUDA engine using Qwen-Image 2.1 (NVIDIA only) — [GitHub](https://github.com/michyaraque/dotsmith)
- cochranblock/pixel-forge: 15 stars, Unlicense, 2026-07-22; three tiny diffusion models (1M-17M params), pure Rust, Metal/CUDA/CPU — [GitHub](https://github.com/cochranblock/pixel-forge)

**Popular repos that are open-source code but call closed/paid models**
- aldegad/sprite-gen: 4,743 stars, Apache-2.0, pushed 2026-12-18. Codex/Claude skill + Python CLI: from one base image, generates state rows with identity lock, chroma-key to alpha, frame extraction, runtime atlas with `manifest.json` frame layout, and a curation webview; video→loop mode with RIFE loop repair. Image providers are `codex` (ChatGPT login), `grok`, `openai`; video uses Grok/xAI. No local model — [GitHub README](https://github.com/aldegad/sprite-gen)
- blendi-remade/sprite-sheet-creator: 1,833 stars, no licence file, 2026-07-01, "powered by fal.ai" — [GitHub](https://github.com/blendi-remade/sprite-sheet-creator)
- NO6KIKO/gorest-2d-animation-spritesheet-generator: 1,568 stars, MIT, 2026-12-06. Codex-driven local workspace that generates spritesheets without a video model and composites scenes; also a hosted version (sprite.gorest.ai); README recommends GPT-5.5 — [GitHub README](https://github.com/NO6KIKO/gorest-2d-animation-spritesheet-generator)
- gykim80/perfectpixel-studio: 670 stars, MIT, last push 2026-06-22; 8-direction sheets, 100+ actions; backends Gemini, OpenRouter, fal.ai, BytePlus — [GitHub](https://github.com/gykim80/perfectpixel-studio)
- lovisdotio/falsprite: 220 stars, no licence, 2026-02-26; Nano-banana-2 + BRIA + OpenRouter on fal.ai — [GitHub](https://github.com/lovisdotio/falsprite)
- gary149/h3-game-sprites: 154 stars, MIT, 2026-08-17; agent skill turning AI video (MiniMax H3) into sprite sheets — [GitHub](https://github.com/gary149/h3-game-sprites)
- GAlbanese09/spritebrew: 107 stars, AGPL-3.0, pushed 2026-12-16; generate/upload → animate → export for Unity, Godot, GameMaker, RPG Maker — [GitHub](https://github.com/GAlbanese09/spritebrew)
- alanfrigo/pixel-studio: 75 stars, MIT, 2026-12-11; self-hosted Next.js + SQLite; wraps any image model (OpenRouter: GPT Image, Gemini, Seedream, FLUX, Qwen; OpenAI; local Codex CLI) with a deterministic grid-recovery pipeline; sprite sheets, autotiles, UI — [GitHub README](https://github.com/alanfrigo/pixel-studio)
- Agent-drawn (no diffusion) pixel art: with-pebbly/aseprite-ai-artist 892 stars (MIT, MCP into Aseprite); mankidev/codixel 511 stars (MIT, Claude Code skill); EYamanS/texel-studio 289 stars (tool-based painting) — [GitHub](https://github.com/with-pebbly/aseprite-ai-artist); [GitHub](https://github.com/mankidev/codixel); [GitHub](https://github.com/EYamanS/texel-studio)

**Multi-view / turnaround and interpolation models**
- Qwen-Image-Edit multi-angle LoRAs: `fal/Qwen-Image-Edit-2511-Multiple-Angles-LoRA` 118,390 dl/30d, 1,627 likes, Apache-2.0; `dx8152/Qwen-Edit-2509-Multiple-angles` 50,084 dl/30d, 1,002 likes, Apache-2.0 — [HF fal](https://huggingface.co/fal/Qwen-Image-Edit-2511-Multiple-Angles-LoRA); [HF dx8152](https://huggingface.co/dx8152/Qwen-Edit-2509-Multiple-angles)
- huanngzh/MV-Adapter (ICCV 2025): 1,307 stars, Apache-2.0, last push 2025-06-26; HF weights 51,087 dl/30d — [GitHub](https://github.com/huanngzh/MV-Adapter); [HF](https://huggingface.co/huanngzh/mv-adapter)
- zjp-shadow/CharacterGen (SIGGRAPH'24, multi-view pose canonicalization): 869 stars, Apache-2.0, last push 2025-04-11 (older, inactive) — [GitHub](https://github.com/zjp-shadow/CharacterGen)
- Doubiiu/ToonCrafter (cartoon interpolation, SIGGRAPH Asia 2024): 6,102 stars, Apache-2.0, last push 2025-03-19 (older, inactive) — [GitHub](https://github.com/Doubiiu/ToonCrafter)

**Research (arXiv)**
- Sprite Sheet Diffusion (arXiv 2412.03685, Dec 2024): adapts Animate Anyone; project page only; related GitHub repo chenganhsieh/SpriteSheetDiffusion has 1 star, no licence, last push 2024-12-06 (no usable release) — [arXiv](https://arxiv.org/abs/2412.03685); [GitHub](https://github.com/chenganhsieh/SpriteSheetDiffusion)
- "Neural Controlled Directional Frame Generation for Sprite Animation" (Alonso & Patow, arXiv 2610.27253, 19 Oct 2026): deterministic single-pass model producing previous/middle/next frames from two inputs, positioned against diffusion for preserving edges, transparency and palettes; no code link on abstract page — [arXiv](https://arxiv.org/abs/2610.27253)
- "Low-Cost Deep Learning for Automated Keyframe Interpolation in Sprite Animation" (same authors, arXiv 2610.16423, 12 Oct 2026): U-Net in-betweening for pixel sprites; no code link — [arXiv](https://arxiv.org/abs/2610.16423)
- "Image Diffusion Models Are Training-Free Pixel Art Generators If Constrained" (arXiv 2611.40102, 29 Nov 2026): constraint-based pixel art from pretrained diffusion; no code link on abstract page — [arXiv](https://arxiv.org/abs/2611.40102)

**Hub list**
- Yuan-ManX/ai-game-devtools: 1,444 stars, MIT, pushed 2026-12-16; curated list of AI game-dev tools incl. image/animation — [GitHub](https://github.com/Yuan-ManX/ai-game-devtools)

### Inferences
- Star counts reward agent skills over local models: the three biggest "sprite sheet" repos (sprite-gen, sprite-sheet-creator, gorest) all depend on ChatGPT/Codex, Grok or fal.ai. For a fully open, local chain, the realistic options are ComfyUI + Wan 2.2 workflows (comfy-sprite-lab style) or the svntax FLUX.2-klein-4B sheet LoRA.
- MiniMax H3 is clearly the most downloaded open-weights video model right now, but a US/EU/UK/Korea-based dev cannot legally use it or display its outputs under the published licence.
- Commercially clean chain: Qwen-Image-Edit-2511 or FLUX.2-klein-4B (design/turnaround) → Wan 2.2 (motion) → pixel snapper. Swapping in Qwen-Image 2.1 makes it non-commercial.

### Gaps
- No Reddit/HN threads were read (no r/aigamedev results surfaced); community sentiment is inferred from download/star counts only.
- I found no open model trained end-to-end for multi-direction sprite-sheet animation with public weights; the 2026 arXiv papers have no linked code.
- ControlNet/OpenPose-driven sprite workflows for 2026 bases were not researched in depth (mflux lists Union ControlNet for Z-Image and Qwen-Image 2.1).

## How do people keep a character consistent across frames?

### Takeaway
In 2026 consistency comes mostly from reference-image editing models (Qwen-Image-Edit-2511, FLUX.2 klein edit, Boogu edit, FLUX 3 Image Klein's multi-reference), from generating all frames in one sheet image so the model shares identity across cells, and from image-to-video starting from a fixed design view. IP-Adapter is legacy. Per-character LoRA training remains an option and runs on Mac via mflux.

### Cited Findings
- The svntax sheet LoRA generates all 16 frames in one 512×512 image and works with the FLUX.2 Klein edit workflow plus an image reference; 3000-step version "more consistent in making humanoid characters" — [HF card](https://huggingface.co/svntax-dev/pixel_spritesheet_4walk_small_lora_v1)
- comfy-sprite-lab gets "the same person from front, right, back and left" by having the image model dress a base body's four standing views, then Wan starts each direction from that view; a "round two" restarts Wan from the finished standing sprites for more takes of the same character — [GitHub README](https://github.com/themessie/comfy-sprite-lab)
- sprite-gen "drives generation row by row, locks the character's identity" from one base image (closed-model backends) — [GitHub README](https://github.com/aldegad/sprite-gen)
- alanfrigo/pixel-studio documents a "character identity from image references" comparison across models and a "candidate + local composite" route for any reference-capable model — [GitHub README](https://github.com/alanfrigo/pixel-studio)
- mflux (Apple MLX) lists: FLUX 3 Image Klein (Oct 2026, 5.6B) "editing with up to 10 reference images in one model"; Qwen Image 2.1 "multi-reference editing, LoRA, and RGBA"; FIBO 2 editing of 1-5 images; plus LoRA finetuning — [mflux README](https://github.com/mflux-community/mflux)
- Multi-angle edit LoRAs for Qwen-Image-Edit (fal 2511 version 118,390 dl/30d) are used for turnarounds from one image — [HF](https://huggingface.co/fal/Qwen-Image-Edit-2511-Multiple-Angles-LoRA)
- tencent-ailab/IP-Adapter: 6,738 stars, Apache-2.0, last push 2024-06-28 (older; SD1.5/SDXL era); h94/IP-Adapter weights Apache-2.0 — [GitHub](https://github.com/tencent-ailab/IP-Adapter); [HF](https://huggingface.co/h94/IP-Adapter)
- FLUX.1 Kontext dev, the open reference-edit model of 2025, is under the FLUX.1-dev non-commercial licence (112,303 dl/30d) — [HF](https://huggingface.co/black-forest-labs/FLUX.1-Kontext-dev)

### Inferences
- For commercial work the open reference-edit choice is Qwen-Image-Edit-2511 (Apache-2.0) or FLUX.2-klein-4B edit (Apache-2.0); FLUX 3 Image Klein's licence was not checked.

### Gaps
- FLUX 3 Image Klein's licence and HF page were not checked.
- No measured comparison of identity drift across methods was found.

## Pixel-perfect post-processing: tools that turn "fake pixel art" into grid-aligned, palette-limited pixel art

### Takeaway
This is the most active open-source niche, and all of it runs on a Mac (CPU/browser). The 2025-26 leaders are Hugo-Dz/spritefusion-pixel-snapper (3,714 stars, MIT), theamusing/perfectPixel (2,436 stars, MIT badge but no LICENSE file detected), jenissimo/unfake.js (1,016, MIT) and KohakuBlueleaf/PixelOE (629, Apache-2.0). Astropulse/pixeldetector is older but still wrapped in ComfyUI.

### Cited Findings
- Hugo-Dz/spritefusion-pixel-snapper: 3,714 stars, MIT, created 2025-11-24, pushed 2026-10-20; "snap pixels to a perfect grid … fix messy and inconsistent pixel art generated by AI" — [GitHub](https://github.com/Hugo-Dz/spritefusion-pixel-snapper)
- theamusing/perfectPixel: 2,436 stars, created 2026-01-07, pushed 2026-02-01; "Refine and quantize messy AI pixel art into clean, perfect pixels"; `pip install perfect-pixel[opencv]`, has a ComfyUI node; README shows an MIT badge but GitHub detects no licence file — [GitHub README](https://github.com/theamusing/perfectPixel)
- jenissimo/unfake.js: 1,016 stars, MIT, pushed 2026-09-29; fixes AI pixel art and vectorises, in the browser — [GitHub](https://github.com/jenissimo/unfake.js)
- KohakuBlueleaf/PixelOE: 629 stars, Apache-2.0, pushed 2026-09-29; contrast-aware outline-expansion pixelization (non-AI, CPU) — [GitHub](https://github.com/KohakuBlueleaf/PixelOE)
- HappyOnigiri/PixelRefiner: 304 stars, MIT, pushed 2026-12-05; removes anti-aliasing, detects grids, converts to production sprites — [GitHub](https://github.com/HappyOnigiri/PixelRefiner)
- UnlimitedEditing/ComfyUI-SpriteSheetPack: 1 star, 2026-10-04; ComfyUI nodes for grid snapping + sprite sheet packing (very early) — [GitHub](https://github.com/UnlimitedEditing/ComfyUI-SpriteSheetPack)
- Astropulse/pixeldetector: 374 stars, MIT, last push 2024-04-04 (older; by the Retro Diffusion author) — [GitHub](https://github.com/Astropulse/pixeldetector); wrapped by dimtoneff/ComfyUI-PixelArt-Detector, 461 stars, MIT, pushed 2025-10-31 (palette loading, downscale) — [GitHub](https://github.com/dimtoneff/ComfyUI-PixelArt-Detector)
- WuZongWei6/Pixelization (SIGGRAPH Asia): 453 stars, NOASSERTION licence, last push 2024-06-19 (older) — [GitHub](https://github.com/WuZongWei6/Pixelization)
- mrreplicart/sd-webui-pixelart: 211 stars, no licence, last push 2024-01 (A1111 era, abandoned) — [GitHub](https://github.com/mrreplicart/sd-webui-pixelart)
- Practice: comfy-sprite-lab found a lossless integer ÷8 downscale beat diffusion "pixel pass" variants for Wan frames of a simple, thick-outlined design — [GitHub README](https://github.com/themessie/comfy-sprite-lab)
- alanfrigo/pixel-studio's pipeline "recovers the model's apparent pixel grid", recovers true resolution, removes background and fits to the asked size, flagging lossy steps — [GitHub README](https://github.com/alanfrigo/pixel-studio)

### Inferences
- Pixel snapper / perfectPixel / unfake.js are the go-to "last step" regardless of which generator is used, and none need a GPU.
- perfectPixel's licence status should be treated as unclear until a LICENSE file exists.

### Gaps
- No head-to-head quality comparison of the snapping tools was found.

## Mac Apple Silicon (32 GB) feasibility

### Takeaway
Image side is fine on a 32 GB Mac via mflux (MLX) or ComfyUI MPS: Z-Image, FLUX.2 klein 4B/9B, Qwen-Image 2.1, MOSS-Image, Krea 2 and FLUX 3 Image Klein are all supported in mflux with LoRAs. Video side is the bottleneck: Wan 2.2 14B on Macs takes tens of minutes to over an hour per short clip; Wan 2.2 TI2V-5B (GGUF) is the realistic choice. MiniMax H3 on Mac was not established.

### Cited Findings
- mflux-community/mflux: 2,750 stars, MIT, pushed 2026-12-18; supports Z-Image (6B), Krea 2 (12B), FLUX.2 (4B & 9B), FLUX 3 Image Klein (5.6B), MOSS-Image (4.9B), Qwen Image (20B), Qwen Image 2.1 (7.1B), FIBO 2, Anima; LoRA loading, LoRA finetuning, ControlNet (Union for Z-Image and Qwen-Image-2.1) — [mflux README](https://github.com/mflux-community/mflux)
- Wan 2.2 GGUF on an M1 Max 64 GB took 82 minutes for a 2-second clip; FP8 fails on Metal — [lilting.ch](https://lilting.ch/en/articles/ltx2-wan22-mac-local-video-gen)
- A Mac guide recommends Wan 2.2 TI2V-5B as the starting model on Mac — [modelfit.io](https://modelfit.io/blog/wan-2-2-on-mac/)
- Wan 2.1 on a 32 GB Mac reportedly ~9-11 min per 5-second 480P clip with `--force-mps` (unverified tutorial) — [Bilibili](https://www.bilibili.com/read/cv48097013)
- Comparison point: comfy-sprite-lab reports ~3 min per direction on a 12 GB NVIDIA card; OpenCartridge requires NVIDIA ~24 GB; dotsmith is CUDA-only — [comfy-sprite-lab](https://github.com/themessie/comfy-sprite-lab); [OpenCartridge](https://github.com/camenduru/OpenCartridge); [dotsmith](https://github.com/michyaraque/dotsmith)
- grymmjack/pixelmon explicitly supports Mac MPS (SDXL + Pixel Art XL) — [GitHub](https://github.com/grymmjack/pixelmon)

### Inferences
- On a 32 GB Mac: generate design sheets and sprite sheets locally (FLUX.2-klein-4B + svntax LoRA, or Z-Image-Turbo + pixel LoRA, via mflux/ComfyUI), but expect Wan 2.2 walk cycles to be slow; renting a GPU for the video step is the practical alternative.

### Gaps
- No M4/M5 32 GB benchmark for Wan 2.2 or H3 found.
- svntax LoRA on mflux specifically (FLUX.2 klein base 4B LoRA compatibility) not tested/confirmed.

## Open-source competitors to PixelLab / Retro Diffusion (closed SaaS)

### Takeaway
No single open project matches PixelLab/Retro Diffusion's integrated character-rotation-animation product. The closest open equivalents are pipelines (comfy-sprite-lab, OpenCartridge) and code-open wrappers around paid APIs (sprite-gen, pixel-studio, spritebrew). Retro Diffusion itself publishes only small MIT tools (pixeldetector, an MCP server, a director script).

### Cited Findings
- Retro-Diffusion/retro-diffusion-mcp: 10 stars, MIT, pushed 2026-12-18; an MCP client to the paid Retro Diffusion service (55 tools) — [GitHub](https://github.com/Retro-Diffusion/retro-diffusion-mcp)
- Astropulse/retro-diffusion-director: 6 stars, MIT, 2025-08; artist-critic loop built on RetroDiffusion and OpenAI — [GitHub](https://github.com/Astropulse/retro-diffusion-director)
- Open-code alternatives with closed backends: sprite-gen (4,743 stars), pixel-studio (75), spritebrew (107, AGPL-3.0), perfectpixel-studio (670) — see links above
- Fully local alternatives: comfy-sprite-lab, OpenCartridge, pixelmon, pixel-forge — see links above

### Inferences
- The open gap is a polished local app combining turnaround, animation and pixel snapping; today a dev assembles it from ComfyUI workflows plus a snapper.

### Gaps
- PixelLab and Retro Diffusion features/pricing were not re-checked for Dec 2026.

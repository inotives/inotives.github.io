# Open-source AI tools for 2D game environments, tilesets, VFX, icons and UI (as of 2026-12-19)

Method note: GitHub stars and last-push dates were read from the GitHub REST API (`gh api repos/<owner>/<repo>`) on 2026-12-19. Hugging Face (HF) figures were read from the HF model API the same day; `downloads` there is the trailing ~30-day count, not lifetime. Licence statements come from the model card / LICENSE file unless marked otherwise. Star counts below link to the repo; the API itself is the source for the numbers.

---

## Base image models everything else hangs off (licence matters more than quality here)

### Takeaway
The game-asset LoRAs and workflows in 2025-2026 sit on a handful of bases: SDXL (old but still the most LoRA-rich), FLUX.1-dev (non-commercial weights), FLUX.2-klein-4B (Apache-2.0, very popular in 2026 for sprite/pixel LoRAs), Qwen-Image / Qwen-Image-Edit-2511 (Apache-2.0), Z-Image-Turbo (Apache-2.0) and Krea-2 (community licence, <$1M revenue). The newest Qwen release, Qwen-Image-2.1 (Sep 2026), switched to a **non-commercial research licence**, which is the biggest licence trap in this space right now.

### Cited Findings
- **Qwen-Image** (20B MMDiT): HF 388k downloads/30d, 2,704 likes, Apache-2.0; code repo QwenLM/Qwen-Image ★8,548, Apache-2.0, last push 2026-02-10 — [HF](https://huggingface.co/Qwen/Qwen-Image), [GitHub](https://github.com/QwenLM/Qwen-Image)
- **Qwen-Image-2512** (Dec 2025 update): Apache-2.0, 977 likes — [HF](https://huggingface.co/Qwen/Qwen-Image-2512)
- **Qwen-Image-Edit-2511**: Apache-2.0, 215k downloads/30d, 1,610 likes; base for several 2026 sprite-sheet LoRAs (e.g. svntax-dev/pixel_spritesheet_4walk_combat_32x48_v1) — [HF](https://huggingface.co/Qwen/Qwen-Image-Edit-2511), [LoRA](https://huggingface.co/svntax-dev/pixel_spritesheet_4walk_combat_32x48_v1)
- **Qwen-Image-2.1** (7B visual generator, 32 single-stream DiT layers): generates normal or transparent RGBA images from text, edits transparent layers, extracts subjects; up to 10 reference images; 340k downloads/30d, 3,831 likes, created 2026-09-14 — [HF card](https://huggingface.co/Qwen/Qwen-Image-2.1)
- Qwen-Image-2.1 LICENSE is the "Qwen RESEARCH LICENSE AGREEMENT", release date 20 Sep 2026: licence granted "FOR NON-COMMERCIAL PURPOSES ONLY"; commercial use requires a separate licence from model-business@notice.qwencloud.com — [LICENSE](https://huggingface.co/Qwen/Qwen-Image-2.1/raw/main/LICENSE)
- **FLUX.2-klein-4B**: Apache-2.0 (card licence field `apache-2.0`), 507k downloads/30d, 1,201 likes, created 2026-01-14 — [HF](https://huggingface.co/black-forest-labs/FLUX.2-klein-4B)
- **FLUX.2-klein-9B**: licence name `flux-non-commercial-license` (HF API card data) — [HF](https://huggingface.co/black-forest-labs/FLUX.2-klein-9B)
- **FLUX.1-dev**: licence `other` (FLUX.1 [dev] non-commercial licence), gated, 16,294 likes; **FLUX.1-schnell**: Apache-2.0 — [FLUX.1-dev](https://huggingface.co/black-forest-labs/FLUX.1-dev), [FLUX.1-schnell](https://huggingface.co/black-forest-labs/FLUX.1-schnell)
- **FLUX.2-dev**: licence `other`, gated, 311k downloads/30d (I could not read the README licence lines via raw fetch; HF tag only) — [HF](https://huggingface.co/black-forest-labs/FLUX.2-dev)
- **Z-Image-Turbo** (Tongyi-MAI, 6B): Apache-2.0, 843k downloads/30d, 5,423 likes — [HF](https://huggingface.co/Tongyi-MAI/Z-Image-Turbo)
- **Krea-2** (Turbo and Raw, released 2026-06-18): weights under "Krea 2 Community License"; free commercial use only if total annual revenue (incl. affiliates) < US$1M; must start derivative names with "Krea", include attribution, implement content filters; user owns outputs; inference code krea-ai/krea-2 is Apache-2.0 (★1,058) — [HF Turbo](https://huggingface.co/krea/Krea-2-Turbo), [licensing page](https://www.krea.ai/krea-2-licensing), [GitHub](https://github.com/krea-ai/krea-2)
- **SDXL base 1.0**: openrail++, still 4.77M downloads/30d — [HF](https://huggingface.co/stabilityai/stable-diffusion-xl-base-1.0)
- **HunyuanImage-3.0**: licence `other` (Tencent community licence; GitHub shows NOASSERTION), ★3,320 — [GitHub](https://github.com/Tencent-Hunyuan/HunyuanImage-3.0), [HF](https://huggingface.co/tencent/HunyuanImage-3.0)
- Front ends: ComfyUI ★151,937 (GPL-3.0, pushed 2026-12-19); diffusers ★35,137 (Apache-2.0); Fooocus ★54,123 but last push 2025-12-01 (GPL-3.0, effectively in maintenance) — [ComfyUI](https://github.com/Comfy-Org/ComfyUI), [diffusers](https://github.com/huggingface/diffusers), [Fooocus](https://github.com/lllyasviel/Fooocus)
- LoRA trainers: ostris/ai-toolkit ★12,883 (MIT, pushed 2026-12-15); kohya-ss/sd-scripts ★7,307 (Apache-2.0) — [ai-toolkit](https://github.com/ostris/ai-toolkit), [sd-scripts](https://github.com/kohya-ss/sd-scripts)

#### Mac Apple Silicon 32 GB
- Qwen-Image on a 32 GB M5 MacBook Pro via a Core ML community port: 221–250 s per 1024×1024 image at 40 steps (single report) — [ModelFit](https://modelfit.io/blog/qwen-image-2-1-mac-apple-silicon/)
- mflux 0.20.0 (21 Sep 2026) added Qwen-Image-2.1; 8-bit Qwen-Image under mflux reportedly peaks near 30.7 GB, i.e. barely fits 32 GB; ~78 s/image reported on an M5 Max with ≥64 GB — [Magica news](https://magica.com/news/mflux-0-20-0-local-qwen-image-2-1), [mflux PyPI](https://pypi.org/project/mflux/)
- mlx-community publishes 8-bit Qwen-Image-2512 conversions — [HF](https://huggingface.co/mlx-community/Qwen-Image-2512-8bit)
- A ComfyUI update made Qwen Image Edit on M1 Max go from 80 s to ~10 min because of MPS BF16 handling — [lilting.ch](https://lilting.ch/en/articles/comfyui-qwen-mps-bf16-slowdown)
- FLUX.2-klein INT8 memory: ~13 GB → 8 GB reported on an M3 Max (no timings found) — from search summary of [localaimaster](https://localaimaster.com/blog/local-image-generation-mac); not independently verified

### Inferences
- For a hobbyist/indie on a 32 GB Mac who wants clear commercial rights, the safest bases are FLUX.2-klein-4B, Z-Image-Turbo, Qwen-Image / Qwen-Image-Edit-2511 (Apache-2.0) and SDXL; FLUX.1-dev, FLUX.2-klein-9B, FLUX.2-dev and Qwen-Image-2.1 need a paid licence for commercial work, and Krea-2 is free only under $1M revenue.
- 20B Qwen-Image-class models are possible but slow (minutes per image) on 32 GB; 4–6B models (klein-4B, Z-Image-Turbo) are the practical Mac choice.
- LoRAs inherit the base's licence in practice: an "Apache-2.0" LoRA on FLUX.1-dev still needs FLUX.1-dev, whose weights are non-commercial.

### Gaps
- No measured seconds/image for Z-Image-Turbo or FLUX.2-klein-4B on a 32 GB Mac.
- FLUX.1-dev / FLUX.2-dev licence text (including whether outputs may be used commercially) not read from primary source in this pass.

---

## How are people generating tilesets and seamless textures with open models?

### Takeaway
Seamless textures: the old circular-padding trick (patching convolutions to wrap) works on SD1.5/SDXL U-Nets but not reliably on DiT models (Flux, Qwen, Wan); 2026 node packs instead use circular VAE decoding plus offset-and-inpaint, or dedicated tileable LoRAs. Proper autotile tilesets (Wang 16 / blob 47) are mostly produced by generating a small base tile/template with AI and expanding it with deterministic (non-AI) autotile tools; there is no widely adopted open model that outputs a full autotile set directly.

### Cited Findings
**Seamless / tileable texture tooling**
- spinagon/ComfyUI-seamless-tiling: ★297, GPL-3.0, last push 2026-02-12 — the long-standing circular-padding node — [GitHub](https://github.com/spinagon/ComfyUI-seamless-tiling)
- comfy.icu node page says spinagon's Seamless Tile node works on SDXL and Flux per community reports but "does nothing on Qwen Image" — [comfy.icu](https://comfy.icu/node/SeamlessTile) (secondary, via search summary)
- OliverCrosby/ComfyUI-Universal-Seamless-Tiles: ★16, MIT, created 2026-07-14; claims seamless tiles "with any model" (SD1.5, SDXL, Flux, Wan/Anima) and offers circular VAE decode for 2D and 3D (Wan) autoencoders — [GitHub](https://github.com/OliverCrosby/ComfyUI-Universal-Seamless-Tiles)
- Burgstall-labs/ComfyUI-Seamless-Equirectangular: ★59, no SPDX licence detected, created 2026-06; notes Qwen Image's VAE is convolutional so circular-width patching applies there — [GitHub](https://github.com/Burgstall-labs/ComfyUI-Seamless-Equirectangular/blob/main/README.md)
- Search summary of these sources: DiT models (Flux, Wan/Anima) patchify with Linear or non-overlapping conv layers, so conv-padding tiling "has nothing to grab"; offset-by-half-tile + inpaint seam + shift back is the architecture-independent approach (described in tmac1973/haruspex PR #252, a developer's log with anecdotal seam-error measurements) — [haruspex PR #252](https://github.com/tmac1973/haruspex/pull/252), [Universal Seamless Tiles](https://github.com/OliverCrosby/ComfyUI-Universal-Seamless-Tiles)
- shiimizu/ComfyUI-TiledDiffusion (MultiDiffusion, Mixture of Diffusers, tiled VAE): ★547, no licence file detected, last push 2025-03-18 (slowing) — [GitHub](https://github.com/shiimizu/ComfyUI-TiledDiffusion)

**Tileable texture LoRAs / models (HF)**
- gokaygokay/Flux-Seamless-Texture-LoRA: Apache-2.0 LoRA on FLUX.1-dev (base weights non-commercial), 55 likes, 336 downloads/30d, updated 2026-07-31 — [HF](https://huggingface.co/gokaygokay/Flux-Seamless-Texture-LoRA)
- Sapiensinteticos/Krea-2-Sint-Albedo-Tileable-Textures: on Krea-2-Turbo, custom "sint-fyi-model-license", 884 downloads/30d, created 2026-11-28 (very new) — [HF](https://huggingface.co/Sapiensinteticos/Krea-2-Sint-Albedo-Tileable-Textures)
- dog-god/texture-synthesis-sdxl-lora: Apache-2.0, SDXL, 2,272 downloads/30d (2024, older) — [HF](https://huggingface.co/dog-god/texture-synthesis-sdxl-lora)
- paom/texture2albedo-v2 (FLUX.2-klein-9B base, so non-commercial base), Apache-2.0 tag, 46 likes — [HF](https://huggingface.co/paom/texture2albedo-v2)
- tarn59/apply_texture_qwen_image_edit_2509 and extract_texture_qwen_image_edit_2509: Apache-2.0 Qwen-Image-Edit LoRAs (86 and 51 likes) — [apply](https://huggingface.co/tarn59/apply_texture_qwen_image_edit_2509), [extract](https://huggingface.co/tarn59/extract_texture_qwen_image_edit_2509)
- madebyollin/texture-fix-vae-for-qwen-image-2.1: 223k downloads/30d, 247 likes (a VAE fix for fine texture detail, not a tiling tool; licence `other`) — [HF](https://huggingface.co/madebyollin/texture-fix-vae-for-qwen-image-2.1)
- Research code: NaTex ("Seamless Texture Generation as Latent Color Diffusion") and WonderTex exist on GitHub but with ★1–4; research-grade only — [NaTex](https://github.com/SlimeVRX/NaTex), [WonderTex](https://github.com/A-pril/WonderTex)

**Tileset / autotile**
- crafiq/flux-2-klein-9b-game-asset-tiles-lora: Apache-2.0 LoRA on FLUX.2-klein-base-9B (non-commercial base), 404 downloads/30d, created 2026-05 — [HF](https://huggingface.co/crafiq/flux-2-klein-9b-game-asset-tiles-lora)
- ThalisAI/solstice-tileset-lora: Apache-2.0, on a 62M-parameter pixel-art model, created 2026-12-16, 0 downloads (brand new, unproven) — [HF](https://huggingface.co/ThalisAI/solstice-tileset-lora)
- itsjavi/autotiler: MIT, ★94, v2.0.1 Sep 2026; turns a small terrain template into a 47-tile blob set or 16-tile dual-grid, exports Godot 4/Tiled; not AI — [GitHub](https://github.com/itsjavi/autotiler), [project page](https://itsjavi.com/projects/autotiler/)
- HeartoLazor/autotile_generator: MIT, ★48, last push 2019 (abandoned but still referenced) — [GitHub](https://github.com/HeartoLazor/autotile_generator)
- An HN Showcase open-source (MIT) pixel art editor auto-generates Wang-16 and blob-47 sets from one base tile — [HN Showcase](https://hnshowcase.com/post/49205300/open-source-pixel-art-editor-with-animation-and-auto-tiling-) (not opened directly)
- SpriteCook markets an AI tileset generator from one prompt with Godot/Unity/Tiled export; its Tileset Base Generator template tool is MIT, but the AI generation appears to be hosted (closed) — [SpriteCook](https://www.spritecook.ai/ai-tileset-generator), [Base Generator](https://www.spritecook.ai/tileset-base-generator)
- gfargo/pixelkiln (MIT, ★10, pushed 2026-12-11): "manifest-driven pixel-art generation ... game-ready sprite and tileset packaging", orchestrates hosted providers (PixelLab, Retro Diffusion) rather than local models — [GitHub](https://github.com/gfargo/pixelkiln)
- mxgmn/WaveFunctionCollapse ★25,624 (pushed 2026-10-15, licence NOASSERTION on API) remains the procedural (non-AI) reference for tile layout from samples — [GitHub](https://github.com/mxgmn/WaveFunctionCollapse)

### Inferences
- Practical 2026 tileset pipeline: generate one seamless base tile (SDXL + circular padding, or any model + offset-inpaint), then expand with a deterministic autotiler (itsjavi/autotiler) and lay out maps with WFC/Tiled/LDtk. AI does the art; classic tools do the topology.
- Tileset-specific LoRAs exist but have tiny download counts (hundreds/month); none is "trending" in the way base models are.
- If you use a DiT model (Flux/Qwen/Z-Image), don't expect the classic seamless-tiling node to work; budget for offset-inpaint.

### Gaps
- No open model found that directly outputs a correct 47-blob or Wang-16 autotile sheet with verified seam/edge consistency.
- No Reddit r/aigamedev thread data retrieved on tileset workflows (search did not surface threads).

---

## Background / scene generation and parallax layer separation

### Takeaway
Qwen-Image-Layered (Apache-2.0, Dec 2025) is the trending open model for splitting an image into editable RGBA layers with background in-painted behind objects, but one hands-on game test found it splits sky-from-scene rather than near-to-far depth planes and took 35–42 minutes per image on a 12 GB GPU. Depth-model cuts plus inpainting, or generating each parallax layer separately with a locked palette, worked better for that tester. LayerDiffuse is the older (2024, SDXL/SD1.5) transparent-generation route.

### Cited Findings
- **Qwen-Image-Layered**: decomposes an image into a variable number of RGBA layers (examples 3, 4, 8), recursive decomposition possible; resolution buckets 640/1024 (640 recommended); 20B params BF16; Apache-2.0; paper arXiv:2512.15603 (17 Dec 2025); no VRAM figure on the card — [HF card](https://huggingface.co/Qwen/Qwen-Image-Layered), [paper](https://arxiv.org/abs/2512.15603)
- HF: 110k downloads/30d, 1,188 likes; Comfy-Org repack 140k downloads/30d; unsloth GGUF 30.9k downloads/30d — [HF](https://huggingface.co/Qwen/Qwen-Image-Layered), [Comfy-Org](https://huggingface.co/Comfy-Org/Qwen-Image-Layered), [unsloth GGUF](https://huggingface.co/unsloth/Qwen-Image-Layered-GGUF)
- GitHub QwenLM/Qwen-Image-Layered ★2,246, Apache-2.0, pushed 2026-12-14; README news: 2026-10-21 paper "Qwen-Image-Layered 1.5", "a pretrained unified image generation and editing model with native transparency awareness" (EMNLP 2026); README notes the prompt describes the whole image and does not control individual layer content — [GitHub](https://github.com/QwenLM/Qwen-Image-Layered), [ACL Anthology](https://aclanthology.org/2026.emnlp-main.2409/)
- DiffSynth-Studio/Qwen-Image-Layered-Control (Apache-2.0) adds control to layer decomposition — [HF](https://huggingface.co/DiffSynth-Studio/Qwen-Image-Layered-Control)
- pixelkiln parallax research (PR #383, merged 2026-11-23): 17 steps; step 12 "building layers from separate generated silhouettes instead of cutting one picture" was "the best route found"; step 17 ran Qwen-Image-Layered on a 12 GB card: "splits sky from scene rather than near from far, and takes 35 to 42 minutes a picture"; also tested depth-model splitting with PixelLab inpainting for occluded pixels; proposes export to Tiled, Godot, LDtk — [PR #383](https://github.com/gfargo/pixelkiln/pull/383)
- r/StableDiffusion users noted background layers from Qwen-Image-Layered can be "unsatisfactory" with AI artifacts (reported via a search summary of a dev.to guide; thread not opened) — [dev.to guide](https://dev.to/czmilo/2025-complete-guide-qwen-image-layered-revolutionary-ai-image-layer-decomposition-technology-4mm7)
- **LayerDiffuse** (lllyasviel): ★2,226, Apache-2.0 code, last push 2024-06-16 (stale); weights LayerDiffusion/layerdiffusion-v1 under creativeml-openrail-m, SDXL/SD1.5 — [GitHub](https://github.com/lllyasviel/LayerDiffuse), [HF weights](https://huggingface.co/LayerDiffusion/layerdiffusion-v1); ComfyUI port huchenlei/ComfyUI-layerdiffuse ★1,772, Apache-2.0, last push 2025-02-25 — [GitHub](https://github.com/huchenlei/ComfyUI-layerdiffuse)
- **Depth models for depth-based parallax**: Depth-Anything-V2-Small Apache-2.0 but **V2-Large is CC-BY-NC-4.0**; Depth-Anything-3 (DA3-LARGE, Nov 2025) CC-BY-NC-4.0; Apple DepthPro licence `apple-amlr` (Apple ML research licence; terms not read) — [DA-V2-Small](https://huggingface.co/depth-anything/Depth-Anything-V2-Small), [DA-V2-Large](https://huggingface.co/depth-anything/Depth-Anything-V2-Large), [DA3-LARGE](https://huggingface.co/depth-anything/DA3-LARGE), [DepthPro](https://huggingface.co/apple/DepthPro)
- kijai/ComfyUI-DepthAnythingV2: ★455, no licence file detected, pushed 2026-03-06 — [GitHub](https://github.com/kijai/ComfyUI-DepthAnythingV2)
- Outpainting/inpainting for extending scenes: BrushNet ★1,756, last push 2024-12-17 (stale) — [GitHub](https://github.com/TencentARC/BrushNet); in 2026 most people use edit models (Qwen-Image-Edit-2511, FLUX Kontext/FLUX.2) for this — inference, see Inferences.
- **HunyuanWorld-1.0** (panorama/3D world from text or image; useful for skyboxes/backdrops): ★3,028, pushed 2026-04-15; licence "Tencent HunyuanWorld-1.0 Community": Territory excludes the **EU, UK and South Korea**; >1M MAU needs a Tencent licence; outputs may not be used outside the Territory or to train other models — [GitHub](https://github.com/Tencent-Hunyuan/HunyuanWorld-1.0), [LICENSE](https://github.com/Tencent-Hunyuan/HunyuanWorld-1.0/blob/main/LICENSE)

### Inferences
- For a 2D parallax game, the robust method today is: generate far/mid/near layers separately with a shared palette/style (LoRA or reference), or cut one image by a depth map (Depth-Anything-V2-Small for commercial safety) and inpaint the occluded pixels. Qwen-Image-Layered is better at "object vs background" separation than at depth planes.
- Qwen-Image-Layered at 20B is unlikely to be pleasant on a 32 GB Mac at full precision; GGUF quantisations exist but I found no Mac timings.
- Watch Qwen-Image-Layered 1.5 / Qwen-Image-2.1 (native transparency) but check licence: Qwen-Image-2.1 is non-commercial.

### Gaps
- Whether Qwen-Image-Layered 1.5 weights are released, and under which licence, was not confirmed (only the paper was cited in the README).
- No Mac Apple Silicon benchmark for Qwen-Image-Layered.

---

## Transparent-background (RGBA) generation and background removal: licences

### Takeaway
BiRefNet (MIT) and BEN2 base (MIT) are the commercially clean open background removers; RMBG-2.0 is BiRefNet fine-tuned by BRIA and is **CC BY-NC 4.0, non-commercial** (commercial requires a BRIA agreement). rembg (MIT, ★26k) is the most-used wrapper. Native RGBA generation comes from LayerDiffuse (SDXL, 2024), Qwen-Image-2.1 (non-commercial) and small transparency LoRAs.

### Cited Findings
- **BiRefNet**: code ★4,547, MIT, pushed 2026-12-15; HF ZhengPeng7/BiRefNet MIT, 744k downloads/30d; BiRefNet_HR (high-res) MIT, 50.7k downloads/30d — [GitHub](https://github.com/ZhengPeng7/BiRefNet), [HF](https://huggingface.co/ZhengPeng7/BiRefNet), [HF HR](https://huggingface.co/ZhengPeng7/BiRefNet_HR)
- **RMBG-2.0** (BRIA): built on BiRefNet "enhanced with our proprietary dataset and training scheme"; licence CC BY-NC 4.0, weights "for non-commercial use only"; commercial use via a BRIA commercial agreement or Bria API; gated; 286k downloads/30d — [HF card](https://huggingface.co/briaai/RMBG-2.0)
- **RMBG-1.4**: licence `other` (BRIA licence, also non-commercial per BRIA's terms — licence text not read this pass), 201k downloads/30d — [HF](https://huggingface.co/briaai/RMBG-1.4)
- **BEN2** (PramaLLC): HF card licence MIT, 153k downloads/30d; "Our Base model is open source"; full model via API/commercial (sales@backgrounderase.com); Confidence Guided Matting refiner; trained on DIS5k + 22K proprietary set; GitHub ★309, MIT, last push 2026-01-02 — [HF](https://huggingface.co/PramaLLC/BEN2), [GitHub](https://github.com/PramaLLC/BEN2)
- **rembg**: ★26,265, MIT, pushed 2026-12-18 (code MIT; bundled models carry their own licences) — [GitHub](https://github.com/danielgatis/rembg)
- **backgroundremover**: ★8,224, MIT, pushed 2026-07-10 — [GitHub](https://github.com/nadermx/backgroundremover)
- **ComfyUI-RMBG** (1038lab): ★2,292, GPL-3.0, pushed 2026-12-16; wraps RMBG, BiRefNet, BEN etc. (node pack licence is GPL; model licences separate) — [GitHub](https://github.com/1038lab/ComfyUI-RMBG)
- Mirror 1038lab/RMBG-2.0 on HF has no licence tag but is a re-upload of non-commercial BRIA weights — [HF](https://huggingface.co/1038lab/RMBG-2.0)
- Native RGBA: LayerDiffuse (see above); Qwen-Image-2.1 generates RGBA from text (non-commercial licence); transparency LoRAs are tiny (e.g. WarmBloodAban/Qwen_TransparentAnimeStyle on Qwen-Image-Edit-2511, Apache-2.0, 811 downloads/30d) — [Qwen-Image-2.1](https://huggingface.co/Qwen/Qwen-Image-2.1), [LoRA](https://huggingface.co/WarmBloodAban/Qwen_TransparentAnimeStyle)
- Conor-Collins/ComfyUI-CoCoTools_IO (MIT, ★110): EXR/32-bit and advanced image I/O, useful for alpha-preserving export — [GitHub](https://github.com/Conor-Collins/ComfyUI-CoCoTools_IO)

### Inferences
- For commercial games: use BiRefNet / BiRefNet_HR or BEN2-base; avoid RMBG-1.4/2.0 unless you buy BRIA's licence. Many ComfyUI tutorials default to RMBG-2.0, so check which model a node actually loads.
- For VFX on black backgrounds, luminance/additive keying often beats segmentation models (see VFX section).
- BiRefNet-class models are small (hundreds of MB) and run fine on a 32 GB Mac (inference; no benchmark cited).

### Gaps
- RMBG-1.4 licence text not opened directly.
- No head-to-head matting quality benchmark on pixel art / game sprites found.

---

## VFX / effects: video models for flipbooks and dedicated generators

### Takeaway
There is no dominant open "VFX generator". The 2026 practice is: generate a short clip with an open image-to-video model (Wan 2.2, LTX-Video/LTX-2, HunyuanVideo 1.5), usually on a black background, then key/crop/pack frames into a flipbook or sprite sheet; agent skills such as effekseer-vfx-skill automate this. Research models (VFXMaster) exist but code/weights are thin. LoRAs for specific effects (e.g. explosions on Wan 2.2) exist with small usage.

### Cited Findings
**Open video models**
- **Wan 2.2**: GitHub ★20,246, Apache-2.0, pushed 2026-09-21; Wan2.2-TI2V-5B (Apache-2.0, 1,230 likes) and Wan2.2-I2V-A14B (Apache-2.0, 1,018 likes) — [GitHub](https://github.com/Wan-Video/Wan2.2), [TI2V-5B](https://huggingface.co/Wan-AI/Wan2.2-TI2V-5B), [I2V-A14B](https://huggingface.co/Wan-AI/Wan2.2-I2V-A14B); Wan 2.1 ★17,744 — [GitHub](https://github.com/Wan-Video/Wan2.1)
- kijai/ComfyUI-WanVideoWrapper: ★6,873, Apache-2.0, pushed 2026-11-13 — the de facto ComfyUI route for Wan — [GitHub](https://github.com/kijai/ComfyUI-WanVideoWrapper)
- **LTX-Video**: GitHub ★11,766 (Apache-2.0 code, pushed 2026-11-02); HF weights licence `other`, 3.14M downloads/30d (the most downloaded open video model in this sample) — [GitHub](https://github.com/Lightricks/LTX-Video), [HF](https://huggingface.co/Lightricks/LTX-Video)
- **LTX-2**: GitHub ★10,713, code Apache-2.0, pushed 2026-11-24; HF weights 625k downloads/30d under "LTX-2 Community License Agreement": entities with annual revenue ≥ US$10M need a paid commercial licence; no regional exclusions beyond sanctions/export lists; no training other models (commercial users); distributed generated content must be disclosed as machine-generated; Lightricks claims no rights in outputs — [GitHub](https://github.com/Lightricks/LTX-2), [LICENSE-2](https://github.com/Lightricks/LTX-2/blob/main/LICENSE-2), [HF](https://huggingface.co/Lightricks/LTX-2)
- **HunyuanVideo** ★12,936 and **HunyuanVideo-1.5** ★4,636 (GitHub licence NOASSERTION, HF `other`, Tencent community licence) — [HunyuanVideo](https://github.com/Tencent-Hunyuan/HunyuanVideo), [HunyuanVideo-1.5](https://github.com/Tencent-Hunyuan/HunyuanVideo-1.5), [HF](https://huggingface.co/tencent/HunyuanVideo-1.5)
- Open-Sora ★30,000, Apache-2.0, pushed 2026-04-09 — [GitHub](https://github.com/hpcaitech/Open-Sora)
- artificialguybr/Explosion-Redmond-WAN2-I2V-14B: explosion LoRA for Wan2.2-I2V-A14B, CC0-1.0, 239 downloads/30d — [HF](https://huggingface.co/artificialguybr/Explosion-Redmond-WAN2-I2V-14B)

**Video → flipbook / VFX tooling**
- kanaworksai-hue/effekseer-vfx-skill: ★248, MIT, created 2026-10-10, pushed 2026-10-29; "agent skills that make real-time game VFX: procedural Effekseer effects, video-model flipbooks, or both, played in Godot and Unity"; 0.3 release adds video flipbook route: image-to-video paints motion on black, tool keys/crops/packs frames; verified with Seedance 2.5 (closed), "any image-to-video model with first and last frames" said to work — [GitHub](https://github.com/kanaworksai-hue/effekseer-vfx-skill)
- HoangLong256/spritefx: ★37, MIT, created 2026-10-29; pixel-art VFX sprite sheets from a JSON spec (procedural, not a diffusion model), exports for Godot/Unity/GameMaker, also a Claude Code skill — [GitHub](https://github.com/HoangLong256/spritefx), [dev.to](https://dev.to/hoanglong256/i-built-an-ai-tool-that-lets-you-generate-pixel-art-vfx-458p)
- UELTX2 (GregOrigin, itch.io): free UE5 bridge to LTX-2 via ComfyUI that converts video to Niagara flipbook textures (promotional page, not verified) — [itch.io](https://gregorigin.itch.io/ueltx2), [UE forum](https://forums.unrealengine.com/t/gregorigin-ueltx2-unreal-to-ltx-2-curated-video-generation/2694844)
- Veno89/VVFX: MIT, ★0 (negligible) — [GitHub](https://github.com/Veno89/VVFX)
- Older non-AI flipbook packer discussed on realtimevfx.com — [Real Time VFX](https://realtimevfx.com/t/i-created-a-tool-that-creates-flipbooks-for-you/11160)

**Research**
- VFXMaster (arXiv 2510.25772, 29 Oct 2025; Dalian Univ. of Tech., Kuaishou Kling, ZMO AI, Oxford): effect generation as in-context learning from a reference effect video onto a target image — [arXiv](https://arxiv.org/abs/2510.25772), [project](https://libaolu312.github.io/VFXMaster); GitHub libaolu312/VFXMaster ★68, no licence file, last push 2026-04-07; HF 8ruceLi/VFXMaster exists with 0 downloads and no licence tag — [GitHub](https://github.com/libaolu312/VFXMaster), [HF](https://huggingface.co/8ruceLi/VFXMaster)
- IC-Effect (arXiv 2512.15635): in-context video effects editing — [arXiv](https://arxiv.org/pdf/2512.15635)

**Sprite-sheet LoRAs (overlap with character researcher; listed for VFX-adjacent use)**
- fal/flux-2-klein-4b-spritesheet-lora: Apache-2.0 on FLUX.2-klein-4B, 112 likes — [HF](https://huggingface.co/fal/flux-2-klein-4b-spritesheet-lora)
- Avrik/abstract-anim-spritesheets (2023, creativeml-openrail-m, 261 downloads/30d) — [HF](https://huggingface.co/Avrik/abstract-anim-spritesheets)

### Inferences
- For Mac 32 GB: Wan2.2-TI2V-5B and LTX-Video/LTX-2 (distilled) are the plausible local options; 14B Wan I2V is a stretch. Effects are short (16–48 frames) and low-res (256–512 px per frame for sprite sheets), which helps.
- Licence ranking for commercial VFX: Wan 2.2 (Apache-2.0) cleanest; LTX-2 fine under $10M revenue with AI-disclosure duty; Hunyuan family has Tencent territory/MAU clauses (verify per model).
- Effect generation on black + luminance key or additive blending avoids background-removal problems with smoke/glow.

### Gaps
- No measured Mac timings for Wan 2.2 5B or LTX-2 found.
- HunyuanVideo-1.5 licence territory clause not read directly (assumed similar to other Tencent Hunyuan licences — unverified).
- Whether VFXMaster weights are actually usable/released with a licence is unclear (repo has no licence).
- No open dedicated 2D VFX model with notable adoption found.

---

## Icons and UI kits: LoRAs, vector/SVG models

### Takeaway
Icons are mostly made with general models plus style LoRAs (Flux-Icon-Kit, IconsRedmond for SDXL, game-asset LoRAs), all small-volume. For vector output, StarVector (Apache-2.0, image→SVG and text→SVG) and OmniSVG (Apache-2.0 weights on Qwen2.5-VL, v1.1 4B/8B Dec 2025, plus OmniLottie Mar 2026) are the open options; both are research-grade with low HF downloads. No open model specialises in game UI kits (buttons/frames/9-slice).

### Cited Findings
**Icon / game-asset LoRAs**
- gokaygokay/Flux-Game-Assets-LoRA-v2: Apache-2.0 on FLUX.1-dev, 134 likes, 404 downloads/30d; gokaygokay/Flux-2D-Game-Assets-LoRA: 74 likes, 450 downloads/30d — [v2](https://huggingface.co/gokaygokay/Flux-Game-Assets-LoRA-v2), [2D](https://huggingface.co/gokaygokay/Flux-2D-Game-Assets-LoRA)
- strangerzonehf/Flux-Icon-Kit-LoRA: creativeml-openrail-m tag, FLUX.1-dev base, 70 likes, last update 2024-12 — [HF](https://huggingface.co/strangerzonehf/Flux-Icon-Kit-LoRA)
- artificialguybr/IconsRedmond-IconsLoraForSDXL (creativeml-openrail-m) and IconsMI-AppIconsModelforSD (144 likes) — [IconsRedmond](https://huggingface.co/artificialguybr/IconsRedmond-IconsLoraForSDXL), [IconsMI](https://huggingface.co/artificialguybr/IconsMI-AppIconsModelforSD)
- Muapi/game-icon (SDXL, openrail++, 589 downloads/30d) — [HF](https://huggingface.co/Muapi/game-icon)
- Pixel-art LoRAs often used for item icons: nerijs/pixel-art-xl (SDXL, creativeml-openrail-m, 45.9k downloads/30d, 673 likes, 2023 but still most used); Limbicnation/pixel-art-lora (FLUX.2-klein-4B, Apache-2.0, 16.3k downloads/30d); e-n-v-y/Krea-2-Pixel-Art (MIT tag, Krea-2 base, 5k downloads/30d) — [pixel-art-xl](https://huggingface.co/nerijs/pixel-art-xl), [Limbicnation](https://huggingface.co/Limbicnation/pixel-art-lora), [Krea-2-Pixel-Art](https://huggingface.co/e-n-v-y/Krea-2-Pixel-Art)
- Astropulse/pixeldetector (MIT, ★374, last push 2024-04): downscales AI "pixel art" to true pixel grid — [GitHub](https://github.com/Astropulse/pixeldetector)

**Vector / SVG**
- **StarVector**: GitHub ★4,676, Apache-2.0 (README licence section), last push 2025-11-07; image→SVG and text→SVG, LLM based on StarCoder; SVG-Stack dataset 2.1M samples; HF starvector-8b-im2svg Apache-2.0, 584 likes, 1.5k downloads/30d; starvector-1b-im2svg 3.7k downloads/30d — [GitHub](https://github.com/joanrod/star-vector), [HF 8B](https://huggingface.co/starvector/starvector-8b-im2svg), [HF 1B](https://huggingface.co/starvector/starvector-1b-im2svg)
- **OmniSVG**: GitHub ★2,695, Apache-2.0, pushed 2026-03-01; weights Apache-2.0: OmniSVG (3B, base Qwen2.5-VL-3B-Instruct, Jul 2025), OmniSVG1.1_8B (base Qwen2.5-VL-7B-Instruct, Dec 2025) and updated 1.1_4B; training code released 2025-12-31 (OpenVGLab/OmniSVG-train); MMSVGBench released; OmniLottie (Lottie animation generation) released 2026-03-02 — [GitHub](https://github.com/OmniSVG/OmniSVG), [HF 1.1_8B](https://huggingface.co/OmniSVG/OmniSVG1.1_8B), [HF 3B](https://huggingface.co/OmniSVG/OmniSVG), [OmniLottie](https://github.com/OpenVGLab/OmniLottie)
- Base-model inheritance: OmniSVG weights are fine-tunes of Qwen2.5-VL; the 3B Qwen2.5-VL base has its own Qwen licence (not checked here) while the card says Apache-2.0 — [HF 3B](https://huggingface.co/OmniSVG/OmniSVG)
- ximinng/PyTorch-SVGRender (MPL-2.0, ★503, pushed 2026-12-11), SVGDreamer (MIT, ★457, last push 2025-05) and LLM4SVG (MIT, ★678, last push 2025-05): optimisation/LLM text-to-SVG research code — [PyTorch-SVGRender](https://github.com/ximinng/PyTorch-SVGRender), [SVGDreamer](https://github.com/ximinng/SVGDreamer), [LLM4SVG](https://github.com/ximinng/LLM4SVG)

### Inferences
- For game icons in 2026, the realistic open route is a modern base (FLUX.2-klein-4B, Z-Image, Qwen-Image) + a style LoRA you train yourself on 20–50 of your own icons (ai-toolkit), then background removal and pixel-grid snapping. Public icon LoRAs are mostly 2023–2024 and low-traffic.
- SVG models are viable for flat UI icons on a 32 GB Mac (3–8B VLMs), but their output suits flat/vector UI, not painterly game icons.
- UI kits (buttons, frames, 9-slice panels) remain a gap; general edit models + manual slicing is the norm.

### Gaps
- No open model or LoRA dedicated to game UI kits / 9-slice frames with meaningful adoption found.
- Qwen2.5-VL-3B base licence vs OmniSVG Apache claim not reconciled.

---

## What is actually trending (2025-2026)?

### Takeaway
By measurable signals (HF downloads, GitHub stars/activity), the trending open pieces for 2D environment/VFX/UI work are base and edit models (Z-Image-Turbo, FLUX.2-klein-4B, Qwen-Image-Edit-2511, Qwen-Image-Layered), background removers (BiRefNet ~744k downloads/month), video models (LTX-Video 3.1M/month, LTX-2, Wan 2.2), and late-2026 agent-skill tooling that wraps these for game engines (effekseer-vfx-skill, spritefx, pixelkiln). Dedicated tileset/VFX/icon LoRAs are niche (hundreds of downloads a month).

### Cited Findings
- HF 30-day downloads (2026-12-19): LTX-Video 3.14M; Z-Image-Turbo 843k; BiRefNet 744k; LTX-2 625k; FLUX.2-klein-4B 508k; Qwen-Image 388k; Qwen-Image-2.1 340k; FLUX.2-dev 311k; RMBG-2.0 286k; Qwen-Image-Edit-2511 215k; BEN2 153k; Comfy-Org/Qwen-Image-Layered 140k; Qwen-Image-Layered 110k — HF API ([Z-Image-Turbo](https://huggingface.co/Tongyi-MAI/Z-Image-Turbo), [BiRefNet](https://huggingface.co/ZhengPeng7/BiRefNet), [LTX-Video](https://huggingface.co/Lightricks/LTX-Video), others linked above)
- Asset-specific LoRAs, same snapshot: Flux-Game-Assets-LoRA-v2 404; Flux-Seamless-Texture-LoRA 336; game-asset-tiles LoRA 404; Explosion Wan LoRA 239 — links above
- New in Oct–Dec 2026 on GitHub: effekseer-vfx-skill (★248 in ~2 months), spritefx (★37), pixelkiln parallax research (Nov 2026), Universal-Seamless-Tiles (Jul 2026) — links above
- Stale but still cited: LayerDiffuse (last push 2024-06), Real-ESRGAN (★38,243, last push 2024-08), BrushNet (2024-12), Kolors (2024-11) — [LayerDiffuse](https://github.com/lllyasviel/LayerDiffuse), [Real-ESRGAN](https://github.com/xinntao/Real-ESRGAN), [BrushNet](https://github.com/TencentARC/BrushNet), [Kolors](https://github.com/Kwai-Kolors/Kolors)
- Hosted (closed) comparison points used in community pipelines: PixelLab, Retro Diffusion (pixelkiln spent 17 PixelLab generations and $0.24 of Retro Diffusion in its parallax test), SpriteCook, Seedance 2.5 — [pixelkiln PR #383](https://github.com/gfargo/pixelkiln/pull/383), [SpriteCook](https://www.spritecook.ai/ai-tileset-generator), [effekseer-vfx-skill](https://github.com/kanaworksai-hue/effekseer-vfx-skill)

### Inferences
- The visible trend in late 2026 is "agent skill + engine export" wrappers (Claude Code / Codex skills that output Godot/Unity-ready sheets) rather than new asset-specific models.
- Pixel-art/indie devs still lean on closed services (PixelLab, Retro Diffusion) for the highest-quality pixel results; open pipelines win on cost and licence control.

### Gaps
- I could not retrieve Reddit (r/aigamedev, r/StableDiffusion, r/gamedev) or HN threads directly; community sentiment above comes from GitHub/HF metrics and secondary summaries. Civitai download counts were not collected.
- GitHub trending history (not just current stars) not available via the API used.

# Open AI game-asset models: licences of base models, and what the community uses and says (as of 2026-12-19)

Method note: licence tags, download counts, like counts and creation dates in this file come from the Hugging Face model API (`huggingface.co/api/models/<id>`), and GitHub star counts from the GitHub REST API, both queried 2026-12-19. HF "downloads" is HF's rolling ~30-day count, not lifetime. Reddit's JSON endpoints and the Hacker News Algolia API both returned non-JSON (blocked) from this machine, so there are no Reddit upvote or HN point counts below. See Gaps.

## (A1) Licence of each major open base model: weights, outputs, caps, regions, use restrictions

### Takeaway
In Dec 2026 the permissive (Apache-2.0/MIT) tier covers the models most people use for game assets: Qwen-Image and Qwen-Image-Edit, Z-Image and Z-Image-Turbo, FLUX.1 [schnell], FLUX.2 [klein] 4B, HiDream-I1/E1, Chroma, Lumina-Image-2.0, Wan 2.1/2.2 and TRELLIS.2. The BFL "dev" family (FLUX.1 [dev], FLUX.1 Kontext [dev], FLUX.2 [dev], FLUX.2 [klein] 9B) is non-commercial for the *weights*, but its licence explicitly lets you use *outputs* commercially. SD 3.5 has a USD 1M revenue cap. LTX-2 has a USD 10M revenue cap. Tencent Hunyuan models exclude the EU, UK and South Korea from the licence territory.

### Cited Findings

**Licence matrix (HF API tags checked 2026-12-19; clauses quoted where the LICENSE was read)**

| Model | Weights licence | Outputs commercial? | Cap / region / notable restriction | HF created | HF downloads (30d) / likes |
|---|---|---|---|---|---|
| FLUX.1 [dev] | FLUX.1 [dev] Non-Commercial License v1.1.1 | Yes (s.2(d)) | No commercial/production use of weights; can't train competing model on outputs | 2024-08 | (not queried) |
| FLUX.1 [schnell] | Apache-2.0 | Yes | none | 2024-07-31 | 283,648 / 7,153 |
| FLUX.1 Kontext [dev] | flux-1-dev-non-commercial-license | Yes (same licence) | as FLUX.1 [dev] | 2025-05-28 | 112,303 / 3,000 |
| FLUX.2 [dev] | FLUX Non-Commercial License v2.1 | Yes (s.2(d)) | content filter or review + AI disclosure where law requires (s.2(e)) | 2025-11-22 | 311,112 / 2,689 |
| FLUX.2 [klein] 4B (and base 4B) | Apache-2.0 | Yes | none | 2026-01-14 | 507,531 / 1,201 |
| FLUX.2 [klein] 9B | FLUX Non-Commercial License | Yes | as FLUX.2 [dev] | 2026-01-14 | 81,183 / 2,003 |
| SDXL base 1.0 | CreativeML OpenRAIL++-M | Yes | use-based restrictions (RAIL) | 2023-07-25 | 4,770,765 / 8,476 |
| SD 3.5 Large | Stability AI Community License | Yes, you own outputs | free only under USD 1M annual revenue | 2024-10-22 | 36,728 / 3,953 |
| Qwen-Image | Apache-2.0 | Yes | none | 2025-08-02 | 388,485 / 2,704 |
| Qwen-Image-Edit-2509 | Apache-2.0 | Yes | none | 2025-09-22 | 260,184 / 1,274 |
| Qwen-Image-2512 | Apache-2.0 | Yes | none | 2025-12-30 | 29,508 / 977 |
| HiDream-I1-Full / HiDream-E1-1 | MIT | Yes | none | 2025-04-06 / 2025-07-16 | 1,303 / 1,005 |
| Z-Image-Turbo | Apache-2.0 | Yes | none | 2025-11-25 | 842,907 / 5,423 |
| Z-Image (base) | Apache-2.0 | Yes | none | 2026-01-23 | 41,421 / 1,300 |
| HunyuanImage-2.1 / 3.0 | Tencent Hunyuan Community License | Tencent claims no rights in outputs | EU, UK, South Korea excluded; licence request above 100M MAU; outputs may not improve non-Hunyuan models | 2025-09 | 303 / 357 (2.1); 4,246 / 760 (3.0) |
| Lumina-Image-2.0 | Apache-2.0 | Yes | none | 2025-01-22 | 2,571 / 377 |
| Chroma / Chroma1-HD | Apache-2.0 | Yes | none | 2025-01-27 / 2025-08-08 | 126,214 / 489 (HD) |
| Wan 2.1 T2V 14B / Wan 2.2 T2V & I2V A14B | Apache-2.0 | Yes | none | 2025-02-25 / 2025-07-24 | 202,272 / 1,607 (2.1) |
| LTX-Video | "other" (HF tag) | not verified | not verified | 2024-10-31 | 3,144,806 / 2,455 |
| LTX-2 | LTX-2 Community License Agreement | Licensor claims no rights in outputs | paid licence for entities with at least USD 10M annual revenue; 20 use restrictions | 2026-01-03 | 625,021 / 1,782 |
| HunyuanVideo / HunyuanVideo-1.5 | Tencent Hunyuan Community License | (as HunyuanImage) | (as HunyuanImage; territory clause not separately re-read) | 2024-12-01 / 2025-11-18 | 7,093 / 2,376; 1,911 / 680 |
| Hunyuan3D-2.1 (3D) | Tencent Hunyuan Community License | (as above) | (as above) | 2025-06-13 | 182,519 / 1,508 |
| TRELLIS.2-4B (3D) | MIT | Yes | none | 2025-12-01 | 2,649,833 / 1,657 |

Sources for the table: HF API tags/counts for each repo, e.g. [FLUX.1-schnell](https://huggingface.co/black-forest-labs/FLUX.1-schnell), [FLUX.1-Kontext-dev](https://huggingface.co/black-forest-labs/FLUX.1-Kontext-dev), [FLUX.2-dev](https://huggingface.co/black-forest-labs/FLUX.2-dev), [FLUX.2-klein-4B](https://huggingface.co/black-forest-labs/FLUX.2-klein-4B), [FLUX.2-klein-9B](https://huggingface.co/black-forest-labs/FLUX.2-klein-9B), [SDXL base](https://huggingface.co/stabilityai/stable-diffusion-xl-base-1.0), [SD 3.5 Large](https://huggingface.co/stabilityai/stable-diffusion-3.5-large), [Qwen-Image](https://huggingface.co/Qwen/Qwen-Image), [Qwen-Image-Edit-2509](https://huggingface.co/Qwen/Qwen-Image-Edit-2509), [Qwen-Image-2512](https://huggingface.co/Qwen/Qwen-Image-2512), [HiDream-I1-Full](https://huggingface.co/HiDream-ai/HiDream-I1-Full), [Z-Image-Turbo](https://huggingface.co/Tongyi-MAI/Z-Image-Turbo), [Z-Image](https://huggingface.co/Tongyi-MAI/Z-Image), [HunyuanImage-2.1](https://huggingface.co/tencent/HunyuanImage-2.1), [HunyuanImage-3.0](https://huggingface.co/tencent/HunyuanImage-3.0), [Lumina-Image-2.0](https://huggingface.co/Alpha-VLLM/Lumina-Image-2.0), [Chroma1-HD](https://huggingface.co/lodestones/Chroma1-HD), [Wan2.1-T2V-14B](https://huggingface.co/Wan-AI/Wan2.1-T2V-14B), [Wan2.2-T2V-A14B](https://huggingface.co/Wan-AI/Wan2.2-T2V-A14B), [LTX-Video](https://huggingface.co/Lightricks/LTX-Video), [LTX-2](https://huggingface.co/Lightricks/LTX-2), [HunyuanVideo](https://huggingface.co/tencent/HunyuanVideo), [HunyuanVideo-1.5](https://huggingface.co/tencent/HunyuanVideo-1.5), [Hunyuan3D-2.1](https://huggingface.co/tencent/Hunyuan3D-2.1), [TRELLIS.2-4B](https://huggingface.co/microsoft/TRELLIS.2-4B).

**Quoted clauses from primary LICENSE files**

- FLUX.1 [dev] Non-Commercial License v1.1.1, s.2(d): "We claim no ownership rights in and to the Outputs." and "You may use Output for any purpose (including for commercial purposes), except as expressly prohibited herein." Also s.2(d): "You may not use the Output to train, fine-tune or distill a model that is competitive with the FLUX.1 [dev] Model". s.1(c) "Non-Commercial Purpose" excludes "use (a) for revenue-generating activity"; s.4(a) bars use "for any commercial or production purposes", military, surveillance, biometric processing; s.4(a)(vii) bars generating CSAM or non-consensual intimate images. No effective date in the text. — [FLUX.1-dev LICENSE.md](https://huggingface.co/black-forest-labs/FLUX.1-dev/blob/main/LICENSE.md)
- FLUX Non-Commercial License v2.1 (FLUX.2 [dev]), s.2(d): "You may use Output for any purpose (including for commercial purposes), except as expressly prohibited herein." and "You may not use the Output to train, fine-tune, or distill a model that is competitive with a FLUX Model." s.2(e): must implement content filtering or "ensure Output undergoes review for unlawful or infringing content before public or non-public distribution", and "ensure Output includes disclosure (or other indication) that the Output was generated" to the extent applicable law requires. — [FLUX.2-dev LICENSE.md](https://huggingface.co/black-forest-labs/FLUX.2-dev/blob/main/LICENSE.md)
- FLUX.2 [klein]: 4B and 4B Base are Apache-2.0; 9B and 9B Base use the FLUX Non-Commercial License; BFL says the licence was renamed from "FLUX [dev] Non-Commercial License" with no material changes. — [BFL blog: FLUX.2 [klein]](https://bfl.ai/blog/flux2-klein-towards-interactive-visual-intelligence); [VentureBeat](https://venturebeat.com/technology/black-forest-labs-launches-open-source-flux-2-klein-to-generate-ai-images-in) (via search summary; HF API tags confirm apache-2.0 for 4B, other for 9B)
- BFL sells a paid self-hosted commercial licence for [dev] models that covers derivatives "such as LORAs". — [BFL Self-Hosted Commercial License Terms](https://bfl.ai/legal/self-hosted-commercial-license-terms); [BFL help: self-serve dev licence pricing](https://help.bfl.ai/articles/9272590838-self-serve-dev-license-overview-pricing) (pages not opened; from search snippet)
- Stability AI Community License (Last Updated July 5, 2024), s.III: free use ends if you "generate more than USD $1,000,000 in annual revenue", after which you must request a licence that Stability may grant "in its sole discretion". s.IV(c)(iii): "You own any outputs generated from the Models or Derivative Works to the extent permitted by applicable law." "Annual revenue" is not a defined term. Covered models are those on Stability's Core Models page (not read). — [Stability AI Community License](https://stability.ai/community-license-agreement)
- Tencent Hunyuan Community License (HunyuanImage 2.1, release date September 8, 2025), s.1(l) Territory: worldwide "excluding the territory of the European Union, United Kingdom and South Korea". s.4: if your products have "greater than 100 million monthly active users in the preceding calendar month", "You must request a license from Tencent, which Tencent may grant to You in its sole discretion". s.5(b): "Tencent claims no rights in Outputs You generate." s.6(d): you must not use the works "or any Output or results" "to improve any other AI model (other than Tencent Hunyuan or Model Derivatives thereof)". — [HunyuanImage-2.1 LICENSE](https://github.com/Tencent-Hunyuan/HunyuanImage-2.1/blob/master/LICENSE)
- LTX-2 Community License Agreement (licence date January 5, 2026): paid licence required for "Entities with annual revenues of at least $10,000,000", counting "all subsidiaries, affiliates, and companies under common Control ... collectively". Outputs: "Licensor claims no rights in the Output you generate using LTX-2." Attachment A lists 20 use restrictions (defamation, impersonation without consent, military use, etc.). — [LTX-2 LICENSE-2](https://github.com/Lightricks/LTX-2/blob/main/LICENSE-2)
- Note the code/weights split: the GitHub repos for LTX-2, flux2 and Wan2.2 are tagged Apache-2.0 on GitHub, but for LTX-2 and FLUX.2 [dev] that covers the inference code, not the weights (HF tags the weights "other"). — GitHub API: [Lightricks/LTX-2](https://github.com/Lightricks/LTX-2), [black-forest-labs/flux2](https://github.com/black-forest-labs/flux2)
- Z-Image-Turbo and Z-Image are tagged Apache-2.0 on the official Tongyi-MAI HF pages; I found no Tongyi-specific licence. — [Z-Image-Turbo](https://huggingface.co/Tongyi-MAI/Z-Image-Turbo); [Z-Image tech report arXiv 2511.22699](https://arxiv.org/pdf/2511.22699v3)

### Inferences
- For a shipped commercial game, the "safe to ship from local weights with no paperwork" list is: Qwen-Image / Qwen-Image-Edit, Z-Image / Z-Image-Turbo, FLUX.1 [schnell], FLUX.2 [klein] 4B, HiDream, Chroma, Lumina 2, Wan 2.1/2.2, TRELLIS/TRELLIS.2 (3D). Apache-2.0 and MIT put no conditions on outputs.
- FLUX "dev" models are the confusing case. The outputs clause says commercial use of images is fine, but the licence also says the *model* cannot be used "for any commercial or production purposes" and defines non-commercial as excluding "revenue-generating activity". A studio running FLUX.1 [dev] locally to make sprites for a game it sells is plausibly "production use" of the weights even though the resulting images are allowed. BFL's answer is to buy the self-hosted commercial licence. Readers should treat it as "outputs OK, but your use of the weights is the risk".
- Tencent Hunyuan models (HunyuanImage, HunyuanVideo, Hunyuan3D) are not licensed at all for users in the EU, UK or South Korea. That matters for European indie devs using Hunyuan3D for 3D props.
- SD 3.5 and LTX-2 are free for a small indie studio; the caps (USD 1M and USD 10M revenue) matter only for larger studios or publishers.

### Gaps
- LTX-Video (the 0.9.x line) licence: HF API returns "other" with no licence_name; I did not read its LICENSE file.
- SDXL OpenRAIL++-M clauses: verified only via the HF tag, not by reading the licence text and its use-restriction attachment.
- Whether Wan 2.5 / 2.6 have open weights at all: not checked.
- HunyuanVideo, HunyuanVideo-1.5 and Hunyuan3D-2.1 licence texts were not re-read; I assume the same territory clause as HunyuanImage-2.1 because they share the "tencent-hunyuan-community" licence name, but the per-release text could differ.
- Stability's Core Models list (which models fall under the Community licence) was not read.
- FLUX.1 [dev] download count was not in the API query.

## (A2) How Civitai / Hugging Face LoRA licences interact with the base model licence

### Takeaway
A LoRA is a "Derivative" of its base model, so the base licence's restrictions follow it. A FLUX [dev] LoRA inherits the non-commercial terms on the weights, whatever licence tag the uploader puts on Civitai. Outputs are treated separately and are not Derivatives under the BFL licence.

### Cited Findings
- FLUX [dev] Non-Commercial License: "any restrictions regarding the FLUX [dev] Model also apply to any Derivative you create or that are created on your behalf", and "Outputs are not considered Derivatives under this License." — [BFL Non-Commercial License terms](https://bfl.ai/legal/non-commercial-license-terms) (quoted via search snippet; I did not open this page, but the HF LICENSE.md above has the same structure)
- BFL's paid self-hosted commercial licence lets you "fine-tune, create LORAs, or other derivatives of that FLUX [dev] model and offer them to your users." — [BFL self-hosted commercial terms](https://bfl.ai/legal/self-hosted-commercial-license-terms) (search snippet)
- HF forum and model discussions say a FLUX LoRA "will not work without the dev model itself, so it depends on the commercial availability of the dev model". — [HF discussion: About LORA license](https://huggingface.co/black-forest-labs/FLUX.1-dev/discussions/181); [HF forum thread on a FLUX LoRA's commercial use](https://discuss.huggingface.co/t/can-you-legally-use-blairesilver13-youtube-thumbnail-for-commercial-projects/147402)
- Tencent licence s.6(d) forbids using outputs "to improve any other AI model", so training a non-Hunyuan LoRA on Hunyuan outputs is barred; BFL forbids training a "competitive" model on FLUX outputs. — [HunyuanImage-2.1 LICENSE](https://github.com/Tencent-Hunyuan/HunyuanImage-2.1/blob/master/LICENSE); [FLUX.2-dev LICENSE.md](https://huggingface.co/black-forest-labs/FLUX.2-dev/blob/main/LICENSE.md)

### Inferences
- Practical rule for the post: the effective licence of a LoRA is the stricter of (LoRA author's terms) and (base model's terms). An "Apache-2.0" or "CreativeML" tag on a FLUX.1 [dev] LoRA does not override BFL's licence.
- A LoRA built on an Apache-2.0 base (Qwen-Image, Z-Image, FLUX.2 klein 4B, schnell) is governed only by its author's terms. On Civitai those are the per-model permission toggles (e.g. "sell images", "use in generation services"), which the author sets.
- Training-data copyright of the LoRA itself (e.g. a LoRA trained on a commercial game's sprites) is a separate risk the base licence doesn't address.

### Gaps
- Civitai's own documentation of its per-model permission icons and how they map to base-model licences was not found or read.
- No case law or official guidance found on whether running a non-commercial model locally to make assets for a commercial game counts as "commercial use" of the weights.

## (A3) Which base models the most-downloaded pixel-art / game-asset LoRAs use in 2026

### Takeaway
I could not get a reliable 2026 ranking. Scattered evidence: SDXL (and its Pony/Illustrious descendants) is still the base for many pixel-art LoRAs, with newer ones on FLUX.1 [dev], Qwen-Image, Z-Image-Turbo and FLUX.2 [klein]. Counts are small (low thousands) compared with base-model downloads.

### Cited Findings
- Pixel_Art_SDXL on Civitai (SDXL 1.0 base, published Aug 12, 2026) showed about 3,298 downloads. — [Civitai model 2847743](https://civitai.com/models/2847743) (via search summary; page not opened, so I can't confirm the ID-to-model mapping)
- A "Hard Edge" pixel-art LoRA on a Civitai mirror lists FLUX.1 [dev] as base with 2,597 downloads. — [CivArchive mirror](https://civarchive.com/civitasbay/models/12D260E1C29943B9EF7042910224441402BEB2DF/versions/12D260E1C29943B9EF7042910224441402BEB2DF) (search summary)
- An Illustrious/Noob pixel-art LoRA showed 8,285 downloads but was deleted 2026-03-22. — [CivArchive](https://civarchive.com/models/1631459) (search summary; exact ID uncertain)
- Pixel-art LoRAs on newer bases exist on HF: [PIXELART-REDMOND-QWENIMAGE](https://huggingface.co/artificialguybr/PIXELART-REDMOND-QWENIMAGE/blob/main/README.md) (Qwen-Image) and [elusarca pixel-art style LoRA for Z-Image-Turbo](https://huggingface.co/reverentelusarca/elusarca-pixel-art-style-lora-zimage-turbo).
- Base-model popularity on HF (30-day downloads, 2026-12-19): SDXL base 4.77M, TRELLIS.2-4B 2.65M, Z-Image-Turbo 843K, LTX-2 625K, FLUX.2 klein 4B 508K, Qwen-Image 388K, FLUX.2 dev 311K, FLUX.1 schnell 284K. — HF API (see A1 table)
- Pixel-art cleanup tools that exist because diffusion output isn't grid-aligned are trending on GitHub: [Hugo-Dz/spritefusion-pixel-snapper](https://github.com/Hugo-Dz/spritefusion-pixel-snapper) 3,714 stars (created 2025-11-24), [theamusing/perfectPixel](https://github.com/theamusing/perfectPixel) 2,436 stars (2026-01-07), [jenissimo/unfake.js](https://github.com/jenissimo/unfake.js) 1,016 stars (2025-07-21), [Retro-Diffusion/pixel-art-fixer](https://github.com/Retro-Diffusion/pixel-art-fixer) 732 stars (2026-07-13). — GitHub API, 2026-12-19

### Inferences
- Z-Image-Turbo (Apache-2.0, 6B, fast) has the highest 30-day downloads of any new open image model in the matrix, which suggests it is the current default community base; but I have no LoRA-level data to show game-asset LoRAs follow it.
- The cleanup-tool popularity says the community's real workflow is "generate with any model, then snap to grid and quantise palette", which reduces the importance of a dedicated pixel-art base.

### Gaps
- Civitai's sort-by-downloads with a pixel-art tag and base-model filter was not accessible; no authoritative top-10 list.

## (B1) Open tools for game assets trending in 2025–2026

### Takeaway
GitHub stars show the stack: ComfyUI as the front end (151,937 stars), Wan 2.2 and Z-Image as the fastest-growing new open models, TRELLIS/TRELLIS.2 and Hunyuan3D-2 for 3D, and a 2026 wave of small pixel-art cleanup and "agent skill" repos (pixelfx 13,241 stars in ~7 weeks). Reddit and HN counts could not be retrieved.

### Cited Findings
GitHub star counts (GitHub API, 2026-12-19):
- [Comfy-Org/ComfyUI](https://github.com/Comfy-Org/ComfyUI): 151,937 stars, GPL-3.0, pushed 2026-12-19.
- [lllyasviel/Fooocus](https://github.com/lllyasviel/Fooocus): 54,123 (last push 2025-12-01, effectively stalled); [invoke-ai/InvokeAI](https://github.com/invoke-ai/InvokeAI): 29,382; [lllyasviel/stable-diffusion-webui-forge](https://github.com/lllyasviel/stable-diffusion-webui-forge): 13,216 (last push 2025-07-31); [mcmonkeyprojects/SwarmUI](https://github.com/mcmonkeyprojects/SwarmUI): 4,907.
- Model repos: [Wan-Video/Wan2.2](https://github.com/Wan-Video/Wan2.2) 20,246 (created 2025-07-28); [Tongyi-MAI/Z-Image](https://github.com/Tongyi-MAI/Z-Image) 12,288 (2025-11-26); [Lightricks/LTX-2](https://github.com/Lightricks/LTX-2) 10,713 (2026-01-03); [QwenLM/Qwen-Image](https://github.com/QwenLM/Qwen-Image) 8,548 (2025-08-03); [black-forest-labs/flux2](https://github.com/black-forest-labs/flux2) 2,945.
- 3D: [Tencent-Hunyuan/Hunyuan3D-2](https://github.com/Tencent-Hunyuan/Hunyuan3D-2) 15,949 (2025-01-21); [microsoft/TRELLIS](https://github.com/microsoft/TRELLIS) 14,614; [microsoft/TRELLIS.2](https://github.com/microsoft/TRELLIS.2) 13,791 (created 2025-11-26, MIT); [VAST-AI-Research/TripoSR](https://github.com/VAST-AI-Research/TripoSR) 7,718; [Tencent-Hunyuan/Hunyuan3D-2.1](https://github.com/Tencent-Hunyuan/Hunyuan3D-2.1) 4,788; [Tencent-Hunyuan/HunyuanWorld-1.0](https://github.com/Tencent-Hunyuan/HunyuanWorld-1.0) 3,028; [VAST-AI-Research/TripoSG](https://github.com/VAST-AI-Research/TripoSG) 2,023; [Stability-AI/stable-fast-3d](https://github.com/Stability-AI/stable-fast-3d) 2,010.
- Training / wrappers: [ostris/ai-toolkit](https://github.com/ostris/ai-toolkit) 12,883 (LoRA training); [kohya-ss/sd-scripts](https://github.com/kohya-ss/sd-scripts) 7,307; [kijai/ComfyUI-WanVideoWrapper](https://github.com/kijai/ComfyUI-WanVideoWrapper) 6,873; [kijai/ComfyUI-Hunyuan3DWrapper](https://github.com/kijai/ComfyUI-Hunyuan3DWrapper) 1,066; [Doubiiu/ToonCrafter](https://github.com/Doubiiu/ToonCrafter) 6,102 (cartoon in-betweening).
- Pixel-art repos created after 2025-01-01, sorted by stars: [patch-gg/pixelfx](https://github.com/patch-gg/pixelfx) 13,241 ("244 pixel art effects, every one a small piece of code. Plus a Claude Code skill", created 2026-10-30); [Hugo-Dz/spritefusion-pixel-snapper](https://github.com/Hugo-Dz/spritefusion-pixel-snapper) 3,714 ("Designed to fix messy and inconsistent pixel art generated by AI"); [xikhar/pixelcore](https://github.com/xikhar/pixelcore) 3,214 ("An Agent Skill for making pixel art games and animations", created 2026-12-04); [danielwh2/ply2d](https://github.com/danielwh2/ply2d) 2,809 (2.5D pixel-art engine + agent skill, 2026-11-20); [theamusing/perfectPixel](https://github.com/theamusing/perfectPixel) 2,436; [siliconjungle/shapeshift-labs-ink-studio](https://github.com/siliconjungle/shapeshift-labs-ink-studio) 1,725 (pixel-art Gaussian splats); [jenissimo/unfake.js](https://github.com/jenissimo/unfake.js) 1,016; [with-pebbly/aseprite-ai-artist](https://github.com/with-pebbly/aseprite-ai-artist) 892 (MCP server: coding agent draws in Aseprite, 2026-09-08); [Retro-Diffusion/pixel-art-fixer](https://github.com/Retro-Diffusion/pixel-art-fixer) 732. — GitHub search API, 2026-12-19

### Inferences
- Two different "open" tracks in 2026: (1) diffusion models + ComfyUI + cleanup tools, and (2) a newer late-2026 track where coding agents draw pixel art procedurally or in Aseprite (pixelfx, pixelcore, aseprite-ai-artist, ply2d). The second track avoids diffusion licences and training-data questions entirely, which may be part of why it's growing in a hostile climate.
- Several A1111-era UIs (Forge, Fooocus) have stalled; ComfyUI has consolidated the front end.

### Gaps
- Reddit (r/aigamedev, r/gamedev, r/IndieDev, r/StableDiffusion, r/godot) upvote counts: Reddit JSON endpoints were blocked; web search does not index Reddit well. No thread-level numbers.
- Hacker News front-page counts: the Algolia HN API returned non-JSON from this machine. No HN points.
- Hugging Face "trending" page snapshots were not captured; only 30-day downloads and likes.
- Star-count history (growth rate per month) was not collected; only current totals and creation dates.

## (B2) Developer sentiment toward AI art in games: new data beyond the GDC survey and Steam ~53–55% figure

### Takeaway
Game jams have moved hard against AI assets: in a dataset of 11 recurring itch.io jam series, the share of entries under an AI ban went from 0% (2021) to 89% (2025) to 94% (2026). Steam narrowed its disclosure form in January 2026 to player-facing content. Backlash in 2026 hit even token AI use (Big Walk: 400+ negative reviews for AI in under 0.1% of code).

### Cited Findings

**Game jams**
- Snapshot of 77 upcoming itch.io video-game jams (read 14 Oct 2026): 23 ban all generative AI, 13 ban AI-made assets, 1 discourages, 13 allow if disclosed, 3 allow with no disclosure rule, 3 require AI, 21 say nothing. Of the 56 with a rule, 36 (64%) ban AI-made assets in some form. Weighted by participants, 69% (5,752 of 8,277) are in jams that ban AI assets. — [munimtechnologies/game-jam-ai-rules](https://github.com/munimtechnologies/game-jam-ai-rules) (CC BY 4.0 dataset, single author, automated reading; the author says two pages of jams are not a census)
- History of 11 recurring jam series (55 editions): share of entries under a ban by start year 2021 0%, 2022 0%, 2023 6%, 2024 28%, 2025 89%, 2026 94% (81% without GMTK). "No series has gone from a ban back to allowing AI." Adoption dates: Godot Wild Jam Jan/Feb 2023; GMTK request Aug 2024, ban on AI art and audio in 2025; Brackeys Feb 2025; Kenney Jam July 2026. Gamedev.js 2026: "Use of AI is totally allowed, and even encouraged". GitHub Game Off called AI tools "welcome" in 2023 and dropped that sentence in 2024. — [game-jam-ai-rules](https://github.com/munimtechnologies/game-jam-ai-rules); [recheck 2026-11-14](https://github.com/munimtechnologies/game-jam-ai-rules/blob/main/RECHECK-2026-11-14.md)
- AI-required jams: 6 jams, 15 editions, 588 games all started 2026; the 2026 ban-covered entries (14,814) are 25x that. — [game-jam-ai-rules](https://github.com/munimtechnologies/game-jam-ai-rules)
- Micro Jam 060–070 (Jun 27 to Nov 30, 2026): 234 of 541 disclosing entries (43%) declared AI use, rising from 29% (Micro Jam 060) to 73% (Micro Jam 068). After Micro Jam banned AI art and audio on 14 Nov 2026, AI art/audio went from 20% (89 of 456) to 0 of 85, while AI-for-code moved 38% to 39%. Among AI-assisted entries across Micro Jam + Slapjam (916): code 92%, graphics 69%, sound 55%, text 57%. — [Slapjam.ai: How do game jam developers use AI? (Dec 6–7, 2026)](https://slapjam.ai/news/how-game-jam-developers-use-ai/) (publisher runs an AI-required jam and discloses a sponsor; the combined 75% figure is inflated by Slapjam; Micro Jam numbers are the better guide)

**Steam disclosure policy**
- Valve reworded the AI section of the Steam content survey in mid-January 2026: the disclosure is for AI-generated content "consumed by players", not "efficiency tools used behind the scenes"; pre-made generative AI assets players see still must be disclosed and shown on the store page. First flagged by GameDiscoverCo's Simon Carless. — [PC Gamer, 16 Jan 2026](https://www.pcgamer.com/software/ai/steam-updates-ai-disclosure-form-to-specify-that-its-focused-on-ai-generated-content-that-is-consumed-by-players-not-efficiency-tools-used-behind-the-scenes/); [VGC](https://videogameschronicle.com/news/valve-has-significantly-rewritten-steams-rules-for-how-developers-much-disclose-ai-use); [GamingOnLinux](https://gamingonlinux.com/2026/01/valve-tweak-steam-ai-disclosure-form-for-developers-to-clarify-its-for-content-consumed-by-players); [TechPowerUp](https://www.techpowerup.com/345302/steam-ai-disclosure-gets-clarification-for-ai-in-dev-tools). The PC Gamer page as fetched did not show the form's exact wording.
- Disclosure share, complementary figures (unverified): one analysis found AI disclosures on 2,502 of 7,240 October 2026 Steam Next Fest demos (34.6%); a community tally reported by Dexerto put October 2026 releases at 49.9%. — reported in search summaries citing [aioapex.com](https://aioapex.com/en/blog/ai-game-assets-shipped-in-2026-and-so-did-the-backlash-that-came-with-them-ms38r9sh) and vendor blogs; I did not reach the underlying analyses. Treat as second-hand.

**Backlash incidents (2026)**
- Big Walk (House House): disclosed AI-generated code in under 0.1% of the codebase; got more than 400 negative Steam reviews on Nov 10–11, 2026; overall rating stayed "Very Positive". The studio had disclosed AI use to the IGF but not on Steam. — [GIGAZINE, 13 Nov 2026](https://gigazine.net/gsc_news/en/20261113-indie-game-used-ai-bad-review/)
- The Binding of Isaac: Repentance+: AI-generated music found in an update led to review bombing; Edmund McMillen removed the audio within days. — [emergent.sh](https://emergent.sh/news/binding-isaac-dev-removes-ai-music-after) (secondary; date not confirmed)
- Party Animals: a USD 75,000 competition in May 2026 that required generative AI as a core creative tool was strongly rejected by players. — [VGTimes](https://vgtimes.com/articles/168308-ai-in-games-backlash-boycotts.html) (secondary)
- Crimson Desert (Pearl Abyss, March 2026): in-game paintings showed AI artifacts; studio said 2D props used "experimental AI generative tools" in early production, undisclosed on Steam. Clair Obscur: Expedition 33 lost its Indie Game Awards honours after AI use surfaced; its Steam page now discloses AI. — [SimNabuleo](https://simnabuleo.com/technology/2026/3/game-ai-art-war-crimson-desert-steam-disclosure-en); [aioapex](https://aioapex.com/en/blog/ai-game-assets-shipped-in-2026-and-so-did-the-backlash-that-came-with-them-ms38r9sh) (both secondary/SEO sources; not verified against primary press)
- GameRant ranked 8 Steam games review-bombed over AI content. — [GameRant](https://gamerant.com/steam-games-review-bombed-over-ai-content-ranked/) (not opened)

### Inferences
- The jam data is the cleanest new signal: bans have spread fast and haven't reversed, and when Micro Jam banned AI art, declared AI art went to zero while AI code didn't move. The community line is "AI code tolerated, AI art and audio not".
- Steam's January 2026 rewording puts AI-generated sprites, tiles, backgrounds and effects squarely in the "must disclose" bucket, since they ship in the build and players see them.
- Backlash in 2026 punishes non-disclosure more than use: Big Walk, Crimson Desert and Expedition 33 were all about AI found after the fact.

### Gaps
- No primary source read for the Next Fest 34.6% or the Dexerto 49.9% figures.
- No artist-community survey data (e.g. from art forums or unions) gathered in this pass.
- Isaac, Crimson Desert and Expedition 33 details rest on secondary sources; check against primary press (Game Developer, PC Gamer, Eurogamer) before citing in a post.

## (B3) Notable 2025–2026 indie games shipped with open-source AI-generated 2D/3D assets, and how they disclosed

### Takeaway
I found no well-sourced example of an indie game that names an open model (SDXL, FLUX, Qwen-Image, Hunyuan3D, TRELLIS) as the source of its shipped art and publishes results. Public cases are backlash cases, not success stories.

### Cited Findings
- A search for postmortems of indie games shipping Stable Diffusion/FLUX sprites with sales data returned only Steam-disclosure guides and controversy pieces. — search 2026-12-19; e.g. [agenticindie: Filling in Steam's AI disclosure for an agent-built game](https://agenticindie.substack.com/p/the-code-is-the-art) (not opened)
- Guides agree that AI-generated sprites or tiles in the final build require Steam disclosure. — [ai-game.dev](https://ai-game.dev/blog/steam-ai-generated-content-disclosure); [spritefy.com](https://spritefy.com/blog/steam-ai-disclosure) (vendor blogs, not opened)
- Crimson Desert is the closest high-profile case of shipped AI 2D props, but it was undisclosed and the tool used wasn't named. — [SimNabuleo](https://simnabuleo.com/technology/2026/3/game-ai-art-war-crimson-desert-steam-disclosure-en) (secondary)

### Inferences
- Indie devs using open models for shipped art keep quiet about the specific model. That is consistent with the backlash pattern in B2.

### Gaps
- No named indie title with an open-model asset pipeline, its disclosure text, and sales or review outcome was found. A follow-up could search Steam store pages for disclosure text mentioning "Stable Diffusion", "FLUX" or "ComfyUI", or itch.io devlogs.

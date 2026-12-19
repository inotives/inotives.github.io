# Open-source AI tools for 3D game assets (as of 2026-12-19)

Method note: GitHub stars, last-push dates and SPDX licence IDs were pulled with `gh api repos/<owner>/<repo>` on 2026-12-19. Hugging Face likes/downloads/created dates came from the HF models API the same day. Licence texts were read from the raw LICENSE files where noted. "Last push" is the date of the most recent push to the repo, not necessarily a release.

## 1. Mesh generators (image/text to 3D): which lead in December 2026?

### Takeaway
Two families lead open 3D generation: Microsoft TRELLIS.2 (4B, Dec 2025, MIT, full PBR GLB output) and Tencent Hunyuan3D 2.0/2.1 (the most-downloaded open 3D weights). Hunyuan3D 2.1 has a geographic carve-out for the EU, UK and South Korea plus a 1M MAU cap. Tencent's newer Hunyuan3D 2.5 and 3.0 are closed or hosted only. I found no open-weight Hunyuan3D 3.x. TripoSG, Step1X-3D, Direct3D-S2 and SAM 3D Objects are credible second-tier options. Sparc3D has no released code.

### Cited Findings

**Summary table (stars/dates from GitHub API, 2026-12-19)**

| Model | Repo | Stars | Last push | Code licence | Weights licence | VRAM (official) | Mac 32 GB? |
|---|---|---|---|---|---|---|---|
| TRELLIS.2 (4B) | microsoft/TRELLIS.2 | 13,791 | 2026-07-10 | MIT | MIT | ≥24 GB NVIDIA, Linux only | Yes via community ports (trellis-mac, MLX) |
| TRELLIS (v1) | microsoft/TRELLIS | 14,614 | 2026-10-27 | MIT | MIT | ~16 GB | superseded by .2 |
| Hunyuan3D-2.0 / 2mini / 2mv | Tencent-Hunyuan/Hunyuan3D-2 | 15,949 | 2025-10-28 | Tencent community (no SPDX) | same | 6 GB shape / 16 GB shape+texture | README claims macOS support; texture is CUDA-bound |
| Hunyuan3D-2.1 | Tencent-Hunyuan/Hunyuan3D-2.1 | 4,788 | 2025-10-17 | Tencent Hunyuan 3D 2.1 Community License | same | 10 GB shape / 21 GB texture / 29 GB both | README claims macOS; community MPS port with PBR |
| Hunyuan3D-Omni | Tencent-Hunyuan/Hunyuan3D-Omni | 676 | 2025-10-17 | Tencent community | same | not checked | not checked |
| Stable Fast 3D | Stability-AI/stable-fast-3d | 2,010 | 2025-01-22 | Stability AI Community | same | ~6 GB (secondary source) | Yes, experimental MPS in official repo |
| SPAR3D | Stability-AI/stable-point-aware-3d | 1,100 | 2025-05-05 | Stability AI Community | same (gated on HF) | 10.5 GB (7 GB low-VRAM mode) | Yes, experimental MPS (macOS 15.2+) |
| TripoSR | VAST-AI-Research/TripoSR | 7,718 | 2026-06-04 | MIT | MIT | ~6 GB (secondary) | older, low quality, runs on CPU/MPS (not verified this session) |
| TripoSG (1.5B) | VAST-AI-Research/TripoSG | 2,023 | 2025-04-18 | MIT | MIT | not stated in README excerpt | not verified |
| Step1X-3D | stepfun-ai/Step1X-3D | 918 | 2025-09-08 | Apache-2.0 | Apache-2.0 (repo licence) | not checked | not verified |
| Direct3D-S2 | DreamTechAI/Direct3D-S2 | 1,320 | 2025-09-26 | MIT | MIT | 10 GB @512, ~24 GB @1024 | not verified |
| SAM 3D Objects | facebookresearch/sam-3d-objects | 7,874 | 2026-06-02 | SAM License | SAM License | not checked | not verified |
| UltraShape-1.0 | PKU-YuanGroup/UltraShape-1.0 | 879 | 2026-01-06 | no SPDX | not checked | not checked | not checked |
| Sparc3D | lizhihao6/Sparc3D | 1,366 | 2025-06-16 | no LICENSE | **no code/weights in repo** (README + assets only) | n/a | n/a |

**TRELLIS.2**
- 4B-parameter image-to-3D model using an "O-Voxel" sparse voxel structure; generates "arbitrary 3D assets with complex topologies, sharp features, and full PBR materials"; exports GLB with base colour, metallic and roughness (WebP textures) via `o_voxel.postprocess.to_glb`. The repo also ships a separate PBR texturing app (`app_texturing.py`) for texturing a given mesh. — [TRELLIS.2 README](https://github.com/microsoft/TRELLIS.2)
- Official hardware: "tested only on Linux", "An NVIDIA GPU with at least 24GB of memory is necessary", verified on A100/H100. — [TRELLIS.2 README](https://github.com/microsoft/TRELLIS.2)
- Licence: "This model and code are released under the MIT License". The README warns that the dependencies nvdiffrast and nvdiffrec "operate under separate license terms". — [TRELLIS.2 README](https://github.com/microsoft/TRELLIS.2)
- HF weights `microsoft/TRELLIS.2-4B`: created 2025-12-01, 1,657 likes, ~2.65M downloads (HF API). — [HF model](https://huggingface.co/microsoft/TRELLIS.2-4B)
- Reported speed: 3 s / 17 s / 60 s at 512³ / 1024³ / 1536³ on H100. This comes from a secondary roundup, not checked against the README table. — [aitoolsdirectory roundup](https://aitoolsdirectory.si/blog/best-free-open-source-image-to-3d-ai-models-2026)
- Community sentiment: 2026 roundups mostly name TRELLIS.2 the top open model. One says Hunyuan3D "often produces slightly sharper stylized silhouettes on anime characters and hard-surface figurines" while TRELLIS.2 is "stronger on PBR materials and thin or open geometry". These are SEO roundups, not Reddit threads. — [aitoolsdirectory](https://aitoolsdirectory.si/blog/best-free-open-source-image-to-3d-ai-models-2026); [2dto3d.app comparison](https://2dto3d.app/open-source-image-to-3d)
- ComfyUI wrapper `visualbruno/ComfyUI-Trellis2`: 909 stars, pushed 2026-12-16, MIT. — [GitHub](https://github.com/visualbruno/ComfyUI-Trellis2)

**Mac ports of TRELLIS.2 (relevant for a 32 GB Apple Silicon Mac)**
- `shivampkumar/trellis-mac` (527 stars, MIT, last push 2026-04-28): PyTorch MPS port. On an M4 Pro (24 GB) it makes "400K+ vertex meshes with baked PBR textures from a single image in ~5 minutes 13 seconds", of which ~3 min 20 s is generation and baking. It recommends 24 GB+ unified memory and ~15 GB disk for weights. Texture baking uses a Metal stack (`mtldiffrast`, `mtlbvh`, `mtlmesh`) by Pedro Naugusto. It pre-simplifies meshes to ~200K faces because "the BVH builder is unstable on 800K+ face inputs". It also warns that under thermal throttling the same run took 6–10× longer. — [trellis-mac README](https://github.com/shivampkumar/trellis-mac)
- Limitations reported: hole filling is disabled because it needs CUDA-only cumesh, and the port is inference-only. — [lilting.ch write-up](https://lilting.ch/en/articles/trellis2-apple-silicon-mps-cuda-free); [Show HN](https://hn.svelte.dev/item/47828896)
- MLX routes: `lyonsno/trellis2mlx` ("MLX-native TRELLIS.2 inference for Apple Silicon … on >16GB Macs", 23 stars, pushed 2026-11-13); `pedronaugusto/trellis2-apple` (MLX backend, 59 stars, MIT, pushed 2026-11-09); 8-bit MLX weights `appautomaton/trellis2-mlx-8bit`. — [trellis2mlx](https://github.com/lyonsno/trellis2mlx); [trellis2-apple](https://github.com/pedronaugusto/trellis2-apple); [HF 8-bit](https://huggingface.co/appautomaton/trellis2-mlx-8bit)
- Hands-on M1 Max 64 GB test log (April 2026). — [lilting.ch M1 Max](https://lilting.ch/en/articles/trellis2-m1-max-hands-on)

**Hunyuan3D (Tencent)**
- Open releases: Hunyuan3D 2.0 (2025-01-21, 1.1B shape + 1.3B paint), 2mini (0.6B) and 2mv (multi-view), Turbo/Fast distillations (March 2025), and a Blender add-on (2025-01-27). Hunyuan3D-2.1 (2025-06-13) is "fully open-sourced with new PBR model, VAE encoder, and all training code". 2.5 got only a technical report (2025-06-23). — [Hunyuan3D-2 README](https://github.com/Tencent-Hunyuan/Hunyuan3D-2)
- 2.1 VRAM: "10 GB VRAM for shape generation, 21GB for texture generation and 29GB for shape and texture generation in total"; Shape model 3.3B, Paint (PBR) 2B; has `--low_vram_mode`. 2.0: "6 GB VRAM for shape generation and 16 GB for shape and texture". Both READMEs say they support "Macos, Windows, Linux", but they are tested with PyTorch 2.5.1+cu124. — [2.1 README](https://github.com/Tencent-Hunyuan/Hunyuan3D-2.1); [2.0 README](https://github.com/Tencent-Hunyuan/Hunyuan3D-2)
- HF popularity: `tencent/Hunyuan3D-2` ~537K downloads, 1,889 likes; `Hunyuan3D-2.1` ~182K downloads, 1,508 likes; `2mini` ~79K; `2mv` ~44K (HF API, 2026-12-19). All of Tencent's Hunyuan3D HF repos were last modified 2025-10-17. — [HF tencent](https://huggingface.co/tencent)
- Licence (read from the primary LICENSE of 2.1): "THIS LICENSE AGREEMENT DOES NOT APPLY IN THE EUROPEAN UNION, UNITED KINGDOM AND SOUTH KOREA"; "Territory" excludes those regions. If the licensee's products had more than "1 million monthly active users" on the release date, they must request a licence from Tencent. Otherwise it grants a royalty-free licence to use and create derivatives, subject to an Acceptable Use Policy. — [Hunyuan3D-2.1 LICENSE](https://github.com/Tencent-Hunyuan/Hunyuan3D-2.1/blob/main/LICENSE)
- Hunyuan3D 3.0 launched September 2025 as a free hosted tool. Press coverage said an open-source release was planned for a variant (Hunyuan3D-Omni). Omni is on HF (`tencent/Hunyuan3D-Omni`, created 2025-09-23, 212 likes); 3.0 itself is not. — [Pandaily](https://pandaily.com/tencent-unveils-hunyuan-3d-3-0-ai-model-tripling-modeling-accuracy-with-free-access); [Notebookcheck](https://www.notebookcheck.net/Tencent-s-new-Hunyuan-3D-3-0-brings-realistic-AI-model-generation-to-developers-and-creators.1116964.0.html); [HF Hunyuan3D-Omni](https://huggingface.co/tencent/Hunyuan3D-Omni)
- Newer Tencent 3D repos in 2026 are research/agentic, not asset weights: `Hunyuan3D-WorldClaw` ("Agentic 3D Open-world Generation at Scale", 1,498 stars, Aug 2026, no licence file detected) and `Hunyuan3D-Buffalo1.0` ("[Tech Report] A Unified Multimodal Model for Scalable 3D Generation, Understanding, and Editing", 275 stars). — [WorldClaw](https://github.com/Tencent-Hunyuan/Hunyuan3D-WorldClaw); [Buffalo](https://github.com/Tencent-Hunyuan/Hunyuan3D-Buffalo1.0)
- Mac: community MPS port `VladimirTalyzin/hunyuan3d-2.1-mac-rocm` ("natively on Apple Silicon (MPS) and AMD GPUs (ROCm), now with PBR texturing", 15 stars, pushed 2026-08-09). An MLX conversion `AgenticVibes/hy3dmlx-shape-v2.1` exists. A guide reports that shape runs on MPS with small patches but texture depends on CUDA-only modules, so the official macOS path disables it. — [port](https://github.com/VladimirTalyzin/hunyuan3d-2.1-mac-rocm); [HF MLX](https://huggingface.co/AgenticVibes/hy3dmlx-shape-v2.1); [picassoia guide](https://blog.picassoia.com/hunyuan-3d-on-mac-local-setup-online-option-and-not-working-fixes)
- ComfyUI: `kijai/ComfyUI-Hunyuan3DWrapper` (1,066 stars, pushed 2026-03-16). Windows portable bundle `YanWenKun/Hunyuan3D-2-WinPortable` (1,413 stars, GPL-3.0). — [kijai](https://github.com/kijai/ComfyUI-Hunyuan3DWrapper); [WinPortable](https://github.com/YanWenKun/Hunyuan3D-2-WinPortable)

**Stability AI (SF3D, SPAR3D)**
- Stability AI Community License: free for research, non-commercial and commercial use by people or organisations with "annual revenue of less than US $1,000,000". Commercial users "must register". Above $1M, the licence terminates and an enterprise licence is needed. — [SF3D LICENSE.md](https://github.com/Stability-AI/stable-fast-3d/blob/main/LICENSE.md)
- SPAR3D: 10.5 GB default, ~7 GB in low-VRAM mode; gated on HF. "Support for MPS (for Mac Silicon) (experimental)" requires macOS 15.2+. Its texture baker uses custom Metal kernels. — [SPAR3D README](https://github.com/Stability-AI/stable-point-aware-3d)
- `stabilityai/stable-fast-3d` has ~1.84M HF downloads, so it is still widely used as a fast low-poly-ish option despite no pushes since Jan 2025. Stability's 2026 3D repo is `ReLi3D` (relightable multi-view reconstruction with PBR, 78 stars). — [HF SF3D](https://huggingface.co/stabilityai/stable-fast-3d); [ReLi3D](https://github.com/Stability-AI/ReLi3D)

**VAST / Tripo (TripoSR, TripoSG, newer)**
- TripoSG: 1.5B rectified-flow model with an SDF VAE. CLI supports `--faces 5000` to cap face count, which is useful for game budgets. TripoSG-scribble (fast prototyping) was released April 2025. MIT. — [TripoSG README](https://github.com/VAST-AI-Research/TripoSG)
- In 2026 VAST published research repos rather than a TripoSG successor: `TripoSplat` (image to 3D Gaussians, 1,531 stars, MIT), `AniGen` (rigged assets, see §3), `SkinTokens` (rigging, see §3) and `MIDI-3D` (multi-instance scene generation, 971 stars, Apache-2.0, pushed 2026-11-28). — [TripoSplat](https://github.com/VAST-AI-Research/TripoSplat); [MIDI-3D](https://github.com/VAST-AI-Research/MIDI-3D)

**Others**
- Step1X-3D: released 2025-05-13 with geometry and texture weights, training code and an 800K-UID curated dataset. Repo licence Apache-2.0. — [Step1X-3D README](https://github.com/stepfun-ai/Step1X-3D)
- Direct3D-S2: v1.0/v1.1 released 2025-05-30. "Generating at 512 resolution requires at least 10GB of VRAM, and 1024 resolution needs around 24GB". The v1.2 "enhanced character generation" was announced June 2025 and I found no evidence it shipped. MIT. — [Direct3D-S2 README](https://github.com/DreamTechAI/Direct3D-S2)
- SAM 3D Objects (Meta, Nov 2025): object reconstruction from images; on 2026-06-02 Meta released a "3D Artist Object Set" and HF leaderboard. Its SAM License grants a "non-exclusive, worldwide … royalty-free limited license" to use, modify and distribute, with no revenue cap. It bars ITAR and military/weapons end uses and requires trade-control compliance. — [SAM 3D README](https://github.com/facebookresearch/sam-3d-objects); [SAM LICENSE](https://github.com/facebookresearch/sam-3d-objects/blob/main/LICENSE)
- SAM 3D Body (human mesh recovery, 3,851 stars); HF `sam-3d-body-dinov3` has 3,467 likes. — [GitHub](https://github.com/facebookresearch/sam-3d-body)
- Sparc3D: the GitHub repo contains only README and assets (no code, no LICENSE) as of 2026-12-19. Paper describes 1024³ sparse deformable marching cubes. — [Sparc3D repo](https://github.com/lizhihao6/Sparc3D)

**Leaderboards**
- 3D Arena (Hugging Face, image-to-3D pairwise human voting) is described in a June 2025 paper. I could not get a current snapshot of its rankings. — [3D Arena paper](https://arxiv.org/html/2506.18787)
- arena.ai's "3D modeling" leaderboard is a text-to-image category, not image-to-3D. Don't cite it for 3D models. — [arena.ai](https://arena.ai/leaderboard/text-to-image/3d-modeling)

### Inferences
- For a hobbyist on a 32 GB Apple Silicon Mac, TRELLIS.2 via trellis-mac or MLX is the most practical high-quality open option: MIT licence, an active port, and timings published on a 24 GB M4 Pro. Expect minutes per asset and roughly 800K-triangle output that needs decimation.
- Hunyuan3D 2.x remains the community workhorse (downloads, ComfyUI, Blender add-on). Its licence excludes EU/UK/South Korea users, which matters if the blog's readers are in those regions.
- Tencent has not pushed to the Hunyuan3D-2/2.1 repos or HF cards since Oct 2025, so the open line appears frozen at 2.1 plus Omni and Part while 2.5 and 3.x stay hosted.
- No open generator outputs game-budget topology directly. Raw outputs are dense marching-cubes/voxel meshes (hundreds of thousands of triangles), so decimation, retopology or a mesh-tokenizer pass (§4) is always needed.

### Gaps
- No current 3D Arena ranking snapshot was retrievable (the Space API returned non-JSON).
- I found no Reddit or r/gamedev threads in search. Sentiment here comes from SEO roundups and HN, so weight it lightly.
- I did not verify VRAM figures for TripoSG, Step1X-3D or SAM 3D Objects, or Mac feasibility for TripoSG, Step1X-3D, Direct3D-S2 or SAM 3D.
- I did not open the Hunyuan3D-2 (2.0) LICENSE itself. It is presumably the same Tencent community licence with the territory clause (the GitHub SPDX shows NOASSERTION).
- I did not read the nvdiffrast licence this session. It is reportedly NVIDIA non-commercial, which could affect commercial use of TRELLIS.2's texture-baking path. Verify before claiming that.

## 2. Texturing (PBR / texture generation for existing meshes)

### Takeaway
For texturing your own meshes, StableGen (a Blender add-on driving ComfyUI, GPL-3.0, v0.5.0 Nov 2026) is the most active, game-artist-facing open tool. TRELLIS.2's texturing app and Hunyuan3D-2.1's Paint model are the strongest PBR generators. MV-Adapter, TEXGen and Material Anything are research-grade.

### Cited Findings
- **StableGen** (`sakalond/StableGen`, 1,916 stars, GPL-3.0, releases v0.3.1 2026-06-12, v0.4.0 2026-10-28, v0.5.0 2026-11-04): Blender add-on that "textures meshes and whole scenes with diffusion models" and generates meshes from a prompt or image. It sends work to a local or networked ComfyUI server. TRELLIS.2 builds meshes, SDXL with ControlNet/IPAdapter or Qwen Image generates the texture views, and SkinTokens rigs characters. Mixamo FBX/BVH motion can be retargeted onto the rig. — [StableGen README](https://github.com/sakalond/StableGen); [releases](https://github.com/sakalond/StableGen/releases)
- **Hunyuan3D-Paint v2.1**: a 2B PBR texture model that replaced the RGB-only 2.0 Paint, with ~21 GB VRAM for texture. Hunyuan3D-Paint-v2-0-Turbo was released 2025-04-01. — [2.1 README](https://github.com/Tencent-Hunyuan/Hunyuan3D-2.1); [2.0 README](https://github.com/Tencent-Hunyuan/Hunyuan3D-2)
- **TRELLIS.2 texturing**: `example_texturing.py` and `app_texturing.py` "generate PBR textures for a given 3D shape" (MIT). — [TRELLIS.2 README](https://github.com/microsoft/TRELLIS.2)
- **MV-Adapter** (`huanngzh/MV-Adapter`, 1,307 stars, Apache-2.0, last push 2025-06-26): multi-view adapter used for texture generation. — [GitHub](https://github.com/huanngzh/MV-Adapter)
- **Material Anything** (`3DTopia/MaterialAnything`, 373 stars, MIT, last push 2025-12-24). — [GitHub](https://github.com/3DTopia/MaterialAnything)
- **TEXGen** (`CVMI-Lab/TEXGen`, 343 stars, no LICENSE file detected, last push 2024-12-18): stale. — [GitHub](https://github.com/CVMI-Lab/TEXGen)
- **SeqTex** (VAST, 52 stars, Dec 2025): texture-generation research repo. — [GitHub](https://github.com/VAST-AI-Research/SeqTex)
- Step1X-3D ships its own texture model with a multi-view "texture sync module" (2025-05-27). — [Step1X-3D README](https://github.com/stepfun-ai/Step1X-3D)

### Inferences
- StableGen is the one tool here that sits in a game artist's existing toolchain (Blender) and is still shipping releases. Its ComfyUI back end can run on a separate CUDA box while Blender runs on the Mac.
- TEXGen with no licence file should be treated as all-rights-reserved for commercial work.

### Gaps
- I did not verify Mac/MPS support for StableGen's ComfyUI models (SDXL runs on MPS in ComfyUI generally; TRELLIS.2 nodes would need the Mac ports).
- I did not read the MV-Adapter weights licence on HF, separately from the code.

## 3. Rigging and animation: what works for game characters?

### Takeaway
Auto-rigging is usable in 2026. VAST's SkinTokens (successor to UniRig, MIT, 14 GB NVIDIA) and Make-It-Animatable v2 (MIT, Mixamo-compatible humanoid skeletons, updated Nov 2026) are the most game-relevant. Puppeteer exports FBX. AniGen goes straight from image to rigged asset. For motion, HY-Motion 1.0 (Tencent, Dec 2025) is the leading open text-to-motion model, but it is humanoid-only, needs 24–26 GB and carries the Tencent territory licence.

### Cited Findings
- **UniRig** (`VAST-AI-Research/UniRig`, 2,670 stars, MIT, SIGGRAPH '25): autoregressive skeleton prediction plus bone-point cross-attention skinning. Bone attribute (physics) prediction is still "Coming Soon". The README now points users to SkinTokens. — [UniRig README](https://github.com/VAST-AI-Research/UniRig)
- **SkinTokens / TokenRig** (`VAST-AI-Research/SkinTokens`, 851 stars, MIT, last push 2026-05-12): "successor to UniRig". It produces skeleton plus skinning as one autoregressive sequence using a Qwen3-0.6B-based transformer refined with GRPO, and claims a "17%–22% improvement in bone prediction". It was trained on ArticulationXL 2.0 + VRoid Hub + ModelsResource and requires an NVIDIA GPU with ≥14 GB. — [SkinTokens README](https://github.com/VAST-AI-Research/SkinTokens)
- **AniGen** (`VAST-AI-Research/AniGen`, 631 stars, SIGGRAPH 2026, no SPDX licence detected): single image to "fully rigged, animate-ready 3D asset" with mesh, skeleton and skinning weights. It can fit a generated rig to a monocular video. Requires an NVIDIA GPU with ≥18 GB (verified on A800/RTX 3090). — [AniGen README](https://github.com/VAST-AI-Research/AniGen)
- **Make-It-Animatable** (`jasongzy/Make-It-Animatable`, 538 stars, MIT, CVPR 2025 Highlight, last push 2026-11-25): v2 upgrades to the Hunyuan3D 2.1 ShapeVAE backbone (mesh inputs only) and has an HF demo. It uses Mixamo skeletons and animations, which makes it directly compatible with Mixamo retargeting. — [README](https://github.com/jasongzy/Make-It-Animatable); [v2 demo](https://huggingface.co/spaces/jasongzy/Make-It-Animatable-v2)
- **Puppeteer** (`Seed3D/Puppeteer`, 482 stars, Apache-2.0): a full pipeline covering skeleton, skinning and animation. FBX export was added 2025-09-10. It released the Articulation-XL2.0 dataset (59.4K items). — [Puppeteer README](https://github.com/Seed3D/Puppeteer)
- **MagicArticulate** (`Seed3D/MagicArticulate`, 423 stars, Apache-2.0, last push 2025-09-14): predecessor to Puppeteer. — [GitHub](https://github.com/Seed3D/MagicArticulate)
- **RigAnything**: no official GitHub repo found at the URL I tried (`zcxu-eric/RigAnything` returned 404).
- **ComfyUI-UniRig** wrapper: 443 stars, GPL-3.0, pushed 2026-08-24. — [GitHub](https://github.com/PozzettiAndrea/ComfyUI-UniRig)
- **HY-Motion 1.0** (Tencent): released 2025-12-30. HY-Motion-1.0 has 1.0B parameters (26 GB VRAM minimum) and the Lite variant 0.46B (24 GB). DiT plus flow matching, trained on 3,000+ hours of motion data and 400 h curated, then RL. It outputs "skeleton-based 3D character animations". It does not support "non-humanoid characters", multi-person interactions, or "seamless loop or in-place animations". Licence tag: tencent-hunyuan-community. — [HF card](https://huggingface.co/tencent/HY-Motion-1.0)
- The HY-Motion GitHub LICENSE carries the same clause as Hunyuan3D: "DOES NOT APPLY IN THE EUROPEAN UNION, UNITED KINGDOM AND SOUTH KOREA" (read from the primary licence via GitHub API). Repo: 2,774 stars, last push 2026-11-13. — [HY-Motion-1.0 License.txt](https://github.com/Tencent-Hunyuan/HY-Motion-1.0/blob/main/License.txt)
- **MotionGPT** (`OpenMotionLab/MotionGPT`, 2,012 stars, MIT, last push 2025-07-01): older text-to-motion (SMPL-based). — [GitHub](https://github.com/OpenMotionLab/MotionGPT)

### Inferences
- For game characters, the realistic open path is: generate the mesh, auto-rig with SkinTokens, UniRig or Make-It-Animatable, then retarget Mixamo or HY-Motion clips. StableGen already chains TRELLIS.2, SkinTokens and Mixamo retargeting inside Blender.
- HY-Motion's lack of loop and in-place support is a real limitation for game locomotion cycles (walk/run loops), so clips will need manual loop cleanup.
- Every rigging tool listed needs an NVIDIA GPU. None has a documented Mac path.

### Gaps
- I could not confirm HY-Motion's output file format (BVH/FBX/SMPL). The HF card doesn't name one.
- RigAnything's repo location and licence are unknown.
- AniGen's licence is unknown (GitHub reports none/NOASSERTION; not read).

## 4. Low-poly / game-ready output, part segmentation, and 3D-to-2D sprite workflows

### Takeaway
Artist-style mesh generators (MeshAnything V2, LLaMA-Mesh, DeepMesh, FastMesh) can output low-face-count, cleaner topology. The two best-known ones, MeshAnything (S-Lab) and LLaMA-Mesh (NVIDIA), are non-commercial; DeepMesh is Apache-2.0. Part generation (PartCrafter MIT, Hunyuan3D-Part, PartPacker non-commercial) helps produce separable game props. Rendering 3D models to sprite sheets in Blender is a well-established 2D trick with several free tools.

### Cited Findings
**Low-poly / artist-mesh generation**
- MeshAnything / MeshAnythingV2 (`buaacyw`, 2,333 / 1,076 stars, last push 2025-04-28): S-Lab License 1.0 permits "Redistribution and use for non-commercial purpose" only. — [MeshAnythingV2 LICENSE](https://github.com/buaacyw/MeshAnythingV2/blob/main/LICENSE.txt)
- LLaMA-Mesh (`nv-tlabs/LLaMA-Mesh`, 1,186 stars): NVIDIA License §3.3, "The Work and any derivative works thereof only may be used or intended for use non-commercially". — [LLaMA-Mesh LICENSE](https://github.com/nv-tlabs/LLaMA-Mesh/blob/main/LICENSE)
- DeepMesh (`zhaorw02/DeepMesh`, 740 stars, Apache-2.0, last push 2025-12-17): autoregressive artist-mesh generation with DPO preference alignment; targets up to 30K faces at 512 quantisation. Weights are on HF (`zzzrw/DeepMesh`). — [DeepMesh paper](https://arxiv.org/html/2503.15265v1); [GitHub](https://github.com/zhaorw02/DeepMesh)
- BPT (blockwise tokenization): the repo I tried (`whaohan/bpt`) shows 0 stars and no licence. DeepMesh's ICCV slides cite BPT's "74%" compression rate. — [ICCV slides](https://iccv.thecvf.com/media/iccv-2025/Slides/2390.pdf)
- FastMesh (NTU S-Lab): vertices are generated autoregressively and faces by a bidirectional transformer, ">8× faster". About 7 s for 1,000 vertices and 30 s for 4,000; v3 on arXiv 2026-01-15. Code and licence not checked. — [FastMesh arXiv](https://arxiv.org/html/2508.19188v3)
- `stepfun-ai/StepMesh` (397 stars, Apache-2.0, pushed 2026-01-28) appeared in the stepfun org listing. I did not check whether it is a mesh generator. — [GitHub](https://github.com/stepfun-ai/StepMesh)
- TripoSG has a `--faces` cap, and trellis-mac pre-simplifies to ~200K faces. Both point to decimation as the practical game-budget step. — [TripoSG](https://github.com/VAST-AI-Research/TripoSG); [trellis-mac](https://github.com/shivampkumar/trellis-mac)

**Part segmentation / part generation**
- PartCrafter (`wgsxm/PartCrafter`, 2,557 stars, MIT, fully open-sourced 2025-07-13, scene variant 2025-07-23). — [README](https://github.com/wgsxm/PartCrafter)
- Hunyuan3D-Part (P3-SAM segmentation + X-Part generation; 572 stars; Tencent licence; HF 204 likes). — [GitHub](https://github.com/Tencent-Hunyuan/Hunyuan3D-Part)
- PartPacker (NVIDIA, 828 stars): ~10 GB GPU memory. Its licence allows "non-commercially … research activities and research publications" only. — [PartPacker license.md](https://github.com/NVlabs/PartPacker/blob/main/license.md)
- HoloPart (VAST, 681 stars, MIT, Apr 2025): amodal part completion. — [GitHub](https://github.com/VAST-AI-Research/HoloPart)

**3D-to-2D sprite workflows**
- `dbarton-uk/blender-sprite-render` (MIT, 2 stars): headless Blender batch conversion of GLTF/GLB/OBJ/FBX to 4-direction sprites with auto-crop; examples use CC0 Kenney/Quaternius/KayKit packs. — [GitHub](https://github.com/dbarton-uk/blender-sprite-render)
- Blender Extensions "Sprite Sheet Generator" (GPL-3.0): renders armature animations from chosen angles into a sheet with JSON metadata. — [extensions.blender.org](https://extensions.blender.org/add-ons/sprite-sheet-generator/)
- 2DFactory: a paid Blender add-on with pivots, auto-crop, JSON export and a free Godot importer. — [Superhive](https://superhivemarket.com/products/2dfactory)
- AI hybrid tutorial (itch.io): generate a 3D character (ComfyUI or Tencent's online tool), render sprite sheets of colour, depth and pose (ControlNet) maps, re-generate stylised frames with an image model, then remove the background. It warns the AI step is "slow and VRAM-heavy". — [tawusgames tutorial](https://tawusgames.itch.io/ai-gen-sprite-tutorial)
- Manual isometric pixel-art pipeline from 3D in Blender. — [jsabbott ArtStation](https://jsabbott.artstation.com/blog/YQaAw/tutorial-creating-2d-pixel-art-style-isometric-sprites-from-a-3d-model-in-blender)
- Write-up: "3D to 2D: render your 3D models into game-ready 2D sprite sheets". — [sorceress.games](https://sorceress.games/blog/3d-to-2d-render-your-3d-models-into-game-ready-2d-sprite-sheets)

### Inferences
- For a 2D-first reader, the most useful 3D pipeline is: TRELLIS.2 or Hunyuan3D mesh, then auto-rig (Make-It-Animatable/SkinTokens), then Mixamo or HY-Motion animation, then Blender sprite-sheet render (optionally restyled with ControlNet). This gives consistent multi-direction animated sprites, which pure 2D diffusion struggles with.
- Licence traps cluster in the "game-ready" tier: MeshAnything, LLaMA-Mesh and PartPacker are non-commercial, while DeepMesh (Apache-2.0) and PartCrafter (MIT) are the permissive alternatives.

### Gaps
- I found no dedicated open-source AI retopology tool with an active 2026 release. Classic Blender decimate/QuadriFlow/Instant Meshes would fill this role, but I did not research them here.
- I did not verify that the FastMesh code and weights are public, or their licence.
- arXiv 2607.28675 (a single-pass image-to-mesh paper surfaced by search) was not verified.

## 5. Blender integrations

### Takeaway
blender-mcp (now `ahujasid/mcp-for-blender`, ~39.9K stars, GPL-3.0, pushed 2026-12-16) is by far the most popular AI-to-Blender bridge. It drives Hunyuan3D, Hyper3D Rodin, Tripo and Meshy generation plus Poly Haven, Sketchfab and Poly Pizza assets. StableGen is the main open diffusion texturing and generation add-on. Hunyuan3D 2.0 ships an official Blender add-on.

### Cited Findings
- `ahujasid/blender-mcp` now resolves to `ahujasid/mcp-for-blender`: 39,923 stars, GPL-3.0, last push 2026-12-16, published on PyPI as `mcp-for-blender`. Features include "Poly Haven assets, Sketchfab models, Poly Pizza low-poly models, AI-generated 3D models via Meshy, Tripo, Hyper3D Rodin and Hunyuan3D, and whole Gaussian-splat worlds via World Labs Atlas". By default the AI can run arbitrary Python in Blender; `BLENDER_MCP_SAFE_MODE=1` checks each script before it runs and blocks risky code. — [mcp-for-blender README](https://github.com/ahujasid/blender-mcp)
- Hunyuan3D 2.0 has a Blender add-on (`blender_addon.py`, released 2025-01-27) that talks to the local `api_server.py`. — [Hunyuan3D-2 README](https://github.com/Tencent-Hunyuan/Hunyuan3D-2)
- StableGen: see §2 (Blender add-on, GPL-3.0, v0.5.0 2026-11-04). — [StableGen](https://github.com/sakalond/StableGen)

### Inferences
- blender-mcp's generation features mostly call hosted APIs (Meshy/Tripo/Rodin/Hunyuan), so it is a convenience layer, not an open-weights generator. For a fully local pipeline on Mac, pair Blender with trellis-mac output files or a remote ComfyUI.

### Gaps
- I did not verify whether blender-mcp's Hunyuan3D path calls Tencent's hosted API or a local Hunyuan server.
- Closed SaaS (Meshy, Tripo, Rodin) quality and pricing were not researched as comparisons in this pass.

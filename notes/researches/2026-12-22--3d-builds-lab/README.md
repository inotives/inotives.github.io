# Same crate, three modellers: lab notes (22 Dec 2026)

One supply crate, seven named parts, exact dimensions. Both scripts were written by Claude Opus 5.6 in Claude Code, Sculta first, on an Apple M5.

- Sculta 0.4.8-dev, built from commit 9c1fc5c (55 s)
- Blender 5.3.1 as the `bpy` module, headless. Not through the MCP server; its main tool runs the same Python.
- `score.py` is an independent check with trimesh 5.2.6

| | Sculta | Blender (bpy) |
|---|---|---|
| Non-blank lines / bytes | 20 / 1,113 | 69 / 3,530 |
| Attempts until correct | 3 | 1 |
| Triangles | 656 | 592 |
| Parts watertight (trimesh) | 7 of 7 | 7 of 7 |
| Names, 3 materials, lid hinge pivot in GLB | yes | yes |
| Script to GLB, median | 10 ms (n=20) | 535 ms (n=10) |
| Edit task: script lines touched | 3 | 3 |

Sculta failures: (1) nested `for` in a list is a parse error. (2) `mirror(x)` keeps the original, so handle_l became a closed ring through the crate wall. Strict mode passed it as watertight; genus 1 and the bbox gave it away. See `crate_try2.sculta`.
Caveats: one prop, one run per tool. Blender was written second, so it had the benefit of a worked-out spec. Cavity corner and tube sizes differ slightly.

## Getting to GLB through the formats 3D Builds exports

Made from the Sculta crate, converted back with Sculta. Shows this toolchain, not 3D Builds' own files.

| Route | Parts | Names | Colours | Metal/roughness | Lid hinge pivot |
|---|---|---|---|---|---|
| Direct GLB | 7 | kept | kept | kept | kept |
| STEP | 10 (feet split into 4) | kept, extras added | kept | reset to defaults | lost |
| 3MF | 7 | kept | Sculta writes none; kept on import when added by hand | reset to defaults | lost |
| STL | 1 | lost | lost | lost | lost |

3D Builds exports STL, 3MF and STEP. Its help page lists no GLB: https://support.claude.com/en/articles/19151300

## Missing: 3D Builds

Beta on Pro, Max and Ultra only. The workspace account redirects /new/3d-builds to a plain chat and shows no 3D Builds tile. The post was published without this test. To add it, run `3d-builds-prompt.md` on a personal plan and drop the exports here.

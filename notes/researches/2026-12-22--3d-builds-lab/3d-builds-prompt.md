# Prompt for Claude 3D Builds

Paste each block as is, in one chat. Don't help it between steps; note what it gets wrong.

## 1. Build

Use 3D Builds. Make a supply crate for a low-poly game, in metres, Z up, centred on X and Y, standing on Z = 0. Keep these as separate named parts:

- body: 1.2 x 0.8 x 0.6, from Z 0.06 to 0.66. Hollow, open at the top, 0.04 walls and floor. 0.03 flat chamfer on the four vertical edges. Two recessed panels on each long side (Y = -0.4 and Y = 0.4), each 0.42 wide, 0.36 high, 0.02 deep, centred at X = -0.3 and 0.3, Z = 0.36.
- lid: 1.24 x 0.84 x 0.1, sitting on the body from Z 0.66 to 0.76. 0.02 flat chamfer on the top edges. It should hinge at the back edge (Y = 0.42, Z = 0.66).
- latch_l and latch_r: 0.1 x 0.04 x 0.16 with 0.008 chamfers, centred at X = -0.35 and 0.35, Y = -0.43, Z = 0.66.
- handle_l and handle_r: a U-shaped bar, 0.015 radius, on each end at Z = 0.42. 0.3 long, standing 0.06 off the wall.
- feet: four cylinders, 0.06 radius, 0.07 high, at X = ±0.48, Y = ±0.28.

Colours: body and lid matte green (sRGB 0.29, 0.38, 0.24), latches and handles steel, feet black rubber. Low-poly: aim for under 1,000 triangles.

Then Share > Export: STL, 3MF and STEP. Save as `3db.stl`, `3db.3mf`, `3db.step`.

## 2. Edit

Make the crate 1.6 wide instead of 1.2, move the feet out to X = ±0.68, and add a third latch, latch_c, at X = 0. Change nothing else.

Export the same three as `3db_edit.*`.

## Write down

- Plan and model used
- Minutes for each step
- Usage % before and after each step (Settings > Usage)
- Number of extra messages needed to get it right
- A screenshot of the finished crate, and of Try it if you open the physics view

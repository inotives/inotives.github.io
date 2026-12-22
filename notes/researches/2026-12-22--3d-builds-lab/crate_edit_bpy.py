import bpy, bmesh, math, sys
from mathutils import Matrix, Vector
W, D = 1.6, 0.8
bpy.ops.wm.read_factory_settings(use_empty=True)

def mat(name, rgb, metallic, rough):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    lin = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in rgb]
    b.inputs["Base Color"].default_value = (*lin, 1)
    b.inputs["Metallic"].default_value = metallic
    b.inputs["Roughness"].default_value = rough
    return m
GREEN = mat("paint_green", (0.29, 0.38, 0.24), 0, 0.7)
STEEL = mat("steel", (0.35, 0.37, 0.4), 0.9, 0.4)
RUBBER = mat("rubber", (0.08, 0.08, 0.09), 0, 0.95)

def obj(name, bm, m, origin=(0, 0, 0)):
    me = bpy.data.meshes.new(name)
    bm.transform(Matrix.Translation(-Vector(origin)))
    bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); o.location = origin
    if m: me.materials.append(m)
    bpy.context.collection.objects.link(o)
    return o

def box(sx, sy, sz, at):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.transform(bm, matrix=Matrix.Translation(at) @ Matrix.Diagonal((sx, sy, sz, 1)), verts=bm.verts)
    return bm

def bevel(bm, w, pick):
    edges = [e for e in bm.edges if pick(e)]
    bmesh.ops.bevel(bm, geom=edges, offset=w, segments=1, affect="EDGES", profile=0.5)
    return bm
vertical = lambda e: abs((e.verts[0].co - e.verts[1].co).normalized().z) > 0.99
def top_rim(z): return lambda e: all(abs(v.co.z - z) < 1e-5 for v in e.verts)

def cut(o, cutter):
    m = o.modifiers.new("cut", "BOOLEAN"); m.object = cutter; m.operation = "DIFFERENCE"; m.solver = "EXACT"
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.modifier_apply(modifier=m.name)
    bpy.data.objects.remove(cutter)

T = 0.04
body = obj("body", bevel(box(W, D, 0.6, (0, 0, 0.36)), 0.03, vertical), GREEN)
cut(body, obj("cavity", bevel(box(W - 2 * T, D - 2 * T, 0.6, (0, 0, 0.40)), 0.03, vertical), GREEN))
for x in (-W / 4, W / 4):
    for y in (-D / 2, D / 2):
        cut(body, obj("panel", box(0.42, 0.04, 0.36, (x, y, 0.36)), GREEN))
lid = obj("lid", bevel(box(W + 0.04, D + 0.04, 0.1, (0, 0, 0.71)), 0.02, top_rim(0.76)), GREEN,
          origin=(0, D / 2 + 0.02, 0.66))
for n, x in (("latch_l", -0.35), ("latch_r", 0.35), ("latch_c", 0)):
    obj(n, bevel(box(0.1, 0.04, 0.16, (x, -D / 2 - 0.03, 0.66)), 0.008, lambda e: True), STEEL)

def handle(name, side):
    x0 = side * (W / 2 - 0.01); x1 = x0 + side * 0.07
    cu = bpy.data.curves.new(name, "CURVE"); cu.dimensions = "3D"
    cu.bevel_depth = 0.015; cu.bevel_resolution = 2; cu.use_fill_caps = True
    sp = cu.splines.new("POLY"); sp.points.add(3)
    for p, c in zip(sp.points, [(x0, -0.15), (x1, -0.15), (x1, 0.15), (x0, 0.15)]):
        p.co = (*c, 0.42, 1)
    tmp = bpy.data.objects.new("tmp", cu); bpy.context.collection.objects.link(tmp)
    me = bpy.data.meshes.new_from_object(tmp.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(tmp)
    o = bpy.data.objects.new(name, me); me.materials.clear(); me.materials.append(STEEL)
    bpy.context.collection.objects.link(o)
handle("handle_l", -1); handle("handle_r", 1)

bm = bmesh.new()
for x in (-0.68, 0.68):
    for y in (-0.28, 0.28):
        bmesh.ops.create_cone(bm, cap_ends=True, segments=16, radius1=0.06, radius2=0.06, depth=0.07,
                              matrix=Matrix.Translation((x, y, 0.035)))
obj("feet", bm, RUBBER)
bpy.ops.export_scene.gltf(filepath=sys.argv[-1], export_format="GLB", export_yup=True)

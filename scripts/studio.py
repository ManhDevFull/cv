"""Render the private-office camera move. All geometry is generated from primitives.
Run in Blender with --background --factory-startup -P scripts/studio.py -- OUTPUT [test|final].
"""

import json
import random
import subprocess
import sys
from math import cos, exp, log, pi, radians, sin
from pathlib import Path

import bmesh
import bpy as b
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Euler, Vector

args = sys.argv[sys.argv.index("--") + 1 :]
folder = Path(args[0]).resolve()
folder.mkdir(exist_ok=True, parents=True)
final = "final" in args
random.seed(336)
b.ops.wm.read_factory_settings(use_empty=True)
scene = b.context.scene
scene.render.engine = "CYCLES"
prefs = b.context.preferences.addons["cycles"].preferences
try:
    prefs.compute_device_type = "OPTIX"
    prefs.refresh_devices()
    if any(d.type == "OPTIX" for d in prefs.devices):
        for dev in prefs.devices:
            dev.use = dev.type == "OPTIX"
        scene.cycles.device = "GPU"
except TypeError:
    pass
scene.cycles.use_denoising = True
if scene.cycles.device == "GPU":
    scene.cycles.denoiser = "OPTIX"
scene.cycles.max_bounces = 4
scene.cycles.diffuse_bounces = 2
scene.cycles.sample_clamp_indirect = 3
scene.cycles.use_adaptive_sampling = False
scene.render.use_persistent_data = True
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGB"
scene.render.image_settings.compression = 12
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "AgX - Medium High Contrast"
scene.view_settings.exposure = -1.35
scene.world = b.data.worlds.new("Ambient")
scene.world.color = (0.13, 0.17, 0.19)
parent = None


def material(name, color, rough=0.4, metal=0, grain=None, glow=0):
    m = b.data.materials.new(name)
    m.use_nodes = True
    nodes = m.node_tree.nodes
    link = m.node_tree.links.new
    shader = nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Roughness"].default_value = rough
    shader.inputs["Metallic"].default_value = metal
    if glow:
        shader.inputs["Emission Color"].default_value = (*color, 1)
        shader.inputs["Emission Strength"].default_value = glow
    if grain:
        uv = nodes.new("ShaderNodeTexCoord")
        scale = nodes.new("ShaderNodeVectorMath")
        scale.operation = "MULTIPLY"
        scale.inputs[1].default_value = grain
        link(uv.outputs["Object"], scale.inputs[0])
        noise = nodes.new("ShaderNodeTexNoise")
        noise.inputs["Scale"].default_value = 1
        noise.inputs["Detail"].default_value = 4
        noise.inputs["Roughness"].default_value = 0.65
        link(scale.outputs[0], noise.inputs[0])
        ramp = nodes.new("ShaderNodeValToRGB")
        for el, pos, q in zip(ramp.color_ramp.elements, [0.22, 0.79], [0.32, 1.55]):
            el.position = pos
            el.color = (*(v * q for v in color), 1)
        link(noise.outputs["Fac"], ramp.inputs[0])
        link(ramp.outputs[0], shader.inputs["Base Color"])
        bump = nodes.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = 0.26
        bump.inputs["Distance"].default_value = 0.00065
        link(noise.outputs["Fac"], bump.inputs["Height"])
        link(bump.outputs["Normal"], shader.inputs["Normal"])
    return m


def obj(data, p, m=None, r=(0, 0, 0), name="Part"):
    o = b.data.objects.new(name, data)
    scene.collection.objects.link(o)
    o.location = p
    o.rotation_euler = r
    if parent is not None:
        o.parent = parent
    if m:
        data.materials.append(m)
    return o


def shape(verts, faces, m, p=(0, 0, 0), smooth=False):
    data = b.data.meshes.new(m.name)
    data.from_pydata(verts, [], faces)
    data.update()
    if smooth:
        for poly in data.polygons:
            poly.use_smooth = True
    return obj(data, p, m)


def box(p, size, m, edge=0.003, r=(0, 0, 0)):
    data = b.data.meshes.new(m.name)
    mesh = bmesh.new()
    bmesh.ops.create_cube(mesh, size=1)
    bmesh.ops.scale(mesh, verts=mesh.verts, vec=Vector(size))
    mesh.to_mesh(data)
    mesh.free()
    o = obj(data, p, m, r)
    if edge:
        bevel = o.modifiers.new("Rounded", "BEVEL")
        bevel.width = min(edge, 0.495 * min(size))
        bevel.segments = 5 if edge > 0.01 else 3
        o.modifiers.new("Normals", "WEIGHTED_NORMAL")
    return o


def lathe(p, rings, m, n=48):
    v = [
        (radius * cos(i * 2 * pi / n), radius * sin(i * 2 * pi / n), z)
        for z, radius in rings
        for i in range(n)
    ]
    f = [
        (k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i)
        for k in range(len(rings) - 1)
        for i in range(n)
    ]
    return shape(v, f, m, p, True)


def cylinder(p, r, h, m):
    e = min(0.0015, h / 4, r / 4)
    return lathe(
        p,
        [
            (-h / 2, 0),
            (-h / 2, r - e),
            (e - h / 2, r),
            (h / 2 - e, r),
            (h / 2, r - e),
            (h / 2, 0),
        ],
        m,
    )


def tube(points, rad, m, curved=True):
    data = b.data.curves.new("Rail", "CURVE")
    data.dimensions = "3D"
    data.bevel_depth = rad
    data.bevel_resolution = 3
    data.use_fill_caps = True
    spline = data.splines.new("BEZIER" if curved else "POLY")
    pts = spline.bezier_points if curved else spline.points
    pts.add(len(points) - 1)
    for pt, p in zip(pts, points):
        if curved:
            pt.co = p
            pt.handle_left_type = pt.handle_right_type = "AUTO"
        else:
            pt.co = (*p, 1)
    return obj(data, (0, 0, 0), m)


def light(p, at, color, power, size, h=None):
    data = b.data.lights.new("Light", "AREA" if at else "POINT")
    data.energy = power
    data.color = color
    if at:
        data.shape = "RECTANGLE"
        data.size = size
        data.size_y = h or size
    else:
        data.shadow_soft_size = size
    o = obj(data, p)
    if at:
        o.rotation_euler = (Vector(at) - Vector(p)).to_track_quat("-Z", "Y").to_euler()
    return o


walnut = material("Oiled walnut", (0.148, 0.054, 0.021), 0.31, grain=(3, 95, 74))
oak = material("Dark veneer", (0.125, 0.042, 0.016), 0.35, grain=(80, 65, 4))
floor = material("Parquet", (0.116, 0.049, 0.024), 0.35, grain=(3, 65, 39))
gold = material("Satin brass", (0.77, 0.449, 0.152), 0.24, 0.86)
bronze = material("Antique bronze", (0.22, 0.12, 0.051), 0.33, 0.8)
wall = material("Evergreen plaster", (0.009, 0.048, 0.028), 0.75, grain=(7, 7, 7))
trim = material("Evergreen enamel", (0.012, 0.056, 0.039), 0.4)
black = material("Rubber", (0.009, 0.01, 0.012), 0.45)
leather = material(
    "British racing green leather", (0.013, 0.046, 0.032), 0.36, grain=(420, 420, 420)
)
piping = material("Leather piping", (0.035, 0.077, 0.05), 0.32)
brassgreen = material("Jade glass", (0.004, 0.082, 0.032), 0.13, 0.18)
linen = material("Paper", (0.74, 0.65, 0.48), 0.72)
china = material("Porcelain", (0.91, 0.84, 0.684), 0.16)
silver = material("Silver", (0.63, 0.65, 0.68), 0.28, 0.72)
metal = material("Alloy", (0.185, 0.2, 0.203), 0.28, 0.7)
ink = material("Keyboard", (0.012, 0.014, 0.016), 0.32)
glass = material("Screen", (0.002, 0.004, 0.005), 0.22, 0.22)
# Wall panelling and a plank floor.
box((0, 1.16, 2.5), (20, 0.12, 5), wall)
box((0, 1.045, 0.087), (18, 0.1, 0.174), trim, 0.008)
for z, h in [(0.17, 0.027), (0.205, 0.009), (0.79, 0.027), (0.825, 0.012)]:
    box((0, 1.045, z), (18, 0.065, h), trim, 0.006)
for i in range(-6, 6):
    x = 0.96 * i
    for side in [-1, 1]:
        for shift in [0, 0.027]:
            box(
                (x + side * (0.44 - shift), 1.088, 1.91),
                (0.014, 0.022, 2.04 - 2 * shift),
                trim,
                0.006,
            )
            box(
                (x, 1.088, 1.91 + side * (1.02 - shift)),
                (0.895 - 2 * shift, 0.022, 0.014),
                trim,
                0.006,
            )
box((0, -2, -0.036), (16, 7, 0.04), black, 0)
for j in range(34):
    for k in range(-5, 6):
        box(
            (1.16 * k + 0.41 * (j % 3), 1.07 - j * 0.144, -0.009),
            (1.159, 0.143, 0.018),
            floor,
            0.0009,
        )
# Free-standing writing desk, leather blotter and fluted drawers.
box((0, 0, 0.744), (2.12, 0.935, 0.072), walnut, 0.018)
box((0, 0, 0.709), (2.09, 0.924, 0.009), gold)
box((0, 0.325, 0.468), (1.9, 0.055, 0.46), oak, 0.008)
box((0, 0.017, 0.671), (2.01, 0.885, 0.072), oak, 0.006)
for side in (-1, 1):
    x = side * 0.802
    box((x, 0.016, 0.384), (0.406, 0.836, 0.555), oak, 0.016)
    box((x, 0.018, 0.079), (0.372, 0.78, 0.105), bronze, 0.01)
    box((x, 0.018, 0.031), (0.382, 0.787, 0.055), oak, 0.01)
    for k in range(31):
        box(
            (x + side * 0.204, 0.013 + (k - 15) * 0.0255, 0.388),
            (0.017, 0.022, 0.529),
            oak,
            0.007,
        )
    for j in range(3):
        z = 0.2 + 0.179 * j
        box((x, -0.407, z), (0.387, 0.022, 0.173), walnut, 0.006)
        box((x, -0.426, z + 0.025), (0.127, 0.019, 0.008), gold)
box((0, -0.062, 0.782), (0.86, 0.556, 0.004), leather, 0.002)
for x in [-0.422, 0.422]:
    box((x, -0.062, 0.784), (0.00095, 0.54, 0.0006), bronze, 0)
for y in [-0.332, 0.208]:
    box((0, y, 0.784), (0.844, 0.00095, 0.0006), bronze, 0)


# Rounded rectangles with independent plan radius and edge chamfer.
def slab(p, size, radius, m, edge=0.00025, upright=False):
    w, d, h = size
    outline = []
    for i, (sx, sy) in enumerate([(1, 1), (-1, 1), (-1, -1), (1, -1)]):
        for j in range(9):
            angle = (i + j / 8) * pi / 2
            outline.append(
                (
                    sx * (w / 2 - radius) + cos(angle) * radius,
                    sy * (d / 2 - radius) + sin(angle) * radius,
                )
            )
    n = len(outline)
    faces = [tuple(reversed(range(n))), tuple(range(n, n * 2))]
    faces += [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    body = shape([(x, y, z) for z in [-h / 2, h / 2] for x, y in outline], faces, m, p)
    if upright:
        body.rotation_euler.x = pi / 2
    if edge:
        bevel = body.modifiers.new("Machined lip", "BEVEL")
        bevel.width = min(edge, h * 0.48)
        bevel.segments = 3
        body.modifiers.new("Normals", "WEIGHTED_NORMAL")
    return body


alloy = material("Space black aluminium", (0.155, 0.164, 0.178), 0.31, 0.8)
cap = material("Satin keycaps", (0.017, 0.019, 0.021), 0.46)
letters = material("Backlit legends", (0.87, 0.9, 0.95), 0.5, glow=0.75)
for x in (-0.179, 0.179):
    for y in (-0.141, 0.068):
        cylinder((x, y, 0.7854), 0.012, 0.0028, ink)
slab((0, -0.036, 0.7928), (0.42, 0.276, 0.0116), 0.017, alloy, 0.003)
slab((0, -0.036, 0.7988), (0.4198, 0.2758, 0.001), 0.017, metal)
slab((0, -0.036, 0.7993), (0.4194, 0.2754, 0.0008), 0.017, alloy)
slab((0, 0.089, 0.800), (0.37, 0.011, 0.004), 0.004, ink)
slab((0, -0.102, 0.7998), (0.178, 0.113, 0.0004), 0.009, ink)
slab((0, -0.102, 0.8000), (0.1766, 0.1116, 0.00025), 0.0084, alloy)
slab((0, -0.171, 0.7997), (0.095, 0.005, 0.0005), 0.002, metal)
slab((0, 0.022, 0.800), (0.336, 0.123, 0.0011), 0.006, glass)
rows = [
    "fn control option command _ command option < ^ >",
    "shift Z X C V B N M , . / shift",
    "caps A S D F G H J K L ; ' return",
    "tab Q W E R T Y U I O P [ ] |",
    "` 1 2 3 4 5 6 7 8 9 0 - = delete",
    "esc F1 F2 F3 F4 F5 F6 F7 F8 F9 F10 F11 F12 touch",
]
weights = {
    "_": 5.5,
    "command": 1.36,
    "shift": 2.3,
    "caps": 1.75,
    "return": 1.8,
    "tab": 1.5,
    "|": 1.5,
    "delete": 1.55,
    "esc": 1.45,
    "touch": 1.15,
}
for row, keys in enumerate(rows):
    left = -0.165
    y = -0.027 + 0.0196 * row
    unit = 0.33 / sum(weights.get(k, 1) for k in keys.split())
    for k in keys.split():
        span = unit * weights.get(k, 1)
        x = left + span / 2
        left += span
        slab((x, y, 0.80135), (span - 0.00225, 0.0178, 0.00185), 0.0029, cap, 0.00055)
        if k == "touch":
            cylinder((x, y, 0.80237), 0.0073, 0.00018, metal)
            cylinder((x, y, 0.80251), 0.0066, 0.0002, black)
        elif k != "_":
            glyph = b.data.curves.new("Legend", "FONT")
            glyph.body = k
            glyph.align_x = "CENTER"
            glyph.align_y = "CENTER"
            glyph.size = 0.006 if len(k) == 1 else 0.0036
            obj(glyph, (x, y, 0.80231), letters)
for x in [-0.187, 0.187]:
    for j in range(76):
        slab(
            (x, -0.035 + j * 0.00151, 0.79972),
            (0.018, 0.00052, 0.00007),
            0.00025,
            black,
            0,
        )
pitch = radians(10)
center = Vector((0, 0.089, 0.801)) + Euler((-pitch, 0, 0)).to_matrix() @ Vector(
    (0, 0, 0.131)
)
lid = obj(None, center, None, (-pitch, 0, 0), "Display")
parent = lid
slab((0, 0, -0.002), (0.42, 0.262, 0.0042), 0.012, alloy, 0.00065, True)
slab((0, -0.0027, -0.002), (0.419, 0.261, 0.0016), 0.0116, glass, 0.00036, True)
off = material("Matte display", (0.001, 0.002, 0.003), 0.15)
off.node_tree.nodes.get("Principled BSDF").inputs[
    "Specular IOR Level"
].default_value = 0
slab((0, -0.00355, 0), (0.412, 0.251, 0.00018), 0.0077, off, 0, True)
cylinder((0, -0.00366, 0.1271), 0.00099, 0.00026, metal).rotation_euler.x = pi / 2
parent = None
# Stationery.
for i in range(3):
    x = 0.73 + 0.02 * i
    z = 0.78 + i * 0.044
    parent = obj(None, (x, 0.16, z), None, (0, 0, radians(-6 + i * 5)))
    cover = [oak, leather, trim][i]
    for h in [0.003, 0.041]:
        box((0, 0, h), (0.248, 0.327, 0.006), cover)
    box((0, 0, 0.022), (0.242, 0.316, 0.034), linen)
    box((-0.123, 0, 0.022), (0.008, 0.327, 0.043), cover)
    for yy in [-0.126, -0.12, 0.109, 0.118]:
        box((-0.124, yy, 0.022), (0.009, 0.003, 0.044), gold)
    parent = None
parent = obj(None, (-0.628, -0.197, 0.78), None, (0, 0, -0.15))
box((0, 0, 0.018), (0.224, 0.299, 0.036), leather, 0.01)
box((0, -0.146, 0.018), (0.213, 0.007, 0.021), linen)
for x, h, r, m in [
    (-0.036, 0.149, 0.006, black),
    (0.043, 0.015, 0.0063, gold),
    (-0.08, 0.003, 0.0064, gold),
    (0.059, 0.019, 0.002, gold),
]:
    cylinder((x, 0.02, 0.043), r, h, m).rotation_euler.y = pi / 2
parent = None
# Porcelain coffee cup, handle and saucer.
cx, cy = 0.54, -0.16
lathe(
    (cx, cy, 0.781),
    [
        (0, 0),
        (0, 0.044),
        (0.012, 0.087),
        (0.015, 0.087),
        (0.017, 0.083),
        (0.004, 0.048),
        (0.004, 0),
    ],
    china,
)
lathe(
    (cx, cy, 0.786),
    [
        (0, 0),
        (0, 0.032),
        (0.015, 0.044),
        (0.041, 0.048),
        (0.08, 0.049),
        (0.082, 0.047),
        (0.078, 0.044),
        (0.03, 0.042),
        (0.012, 0.03),
        (0.012, 0),
    ],
    china,
)
cylinder((cx, cy, 0.852), 0.045, 0.003, walnut)
tube(
    [
        (cx + 0.044, cy, 0.854),
        (cx + 0.078, cy, 0.847),
        (cx + 0.074, cy, 0.819),
        (cx + 0.041, cy, 0.81),
    ],
    0.005,
    china,
)
# Art deco banker lamp in brass and green glass.
parent = obj(None, (-0.67, 0.19, 0.78), None, (0, 0, -0.2))
lathe(
    (0, 0, 0),
    [
        (0, 0),
        (0, 0.11),
        (0.009, 0.113),
        (0.016, 0.109),
        (0.018, 0.1),
        (0.03, 0.098),
        (0.037, 0.062),
        (0.044, 0.053),
        (0.049, 0.034),
        (0.07, 0.023),
        (0.078, 0.03),
        (0.09, 0.017),
        (0.325, 0.014),
        (0.339, 0.023),
        (0.353, 0.019),
        (0.36, 0),
    ],
    gold,
)
for s in [-1, 1]:
    tube(
        [
            (0, 0, 0.308),
            (0.102 * s, 0, 0.321),
            (0.15 * s, 0, 0.35),
            (0.163 * s, 0, 0.427),
        ],
        0.007,
        gold,
    )
    cylinder((0.16 * s, 0, 0.428), 0.015, 0.03, gold).rotation_euler.y = pi / 2
shade = box((0, 0, 0.433), (0.30, 0.183, 0.133), brassgreen, 0.064)
box((0, 0, 0.394), (0.303, 0.182, 0.052), brassgreen, 0.019)
box((0, 0, 0.369), (0.308, 0.184, 0.009), gold, 0.004)
box(
    (0, 0, 0.364),
    (0.294, 0.173, 0.006),
    material("Bulb", (1, 0.54, 0.18), 0.23, glow=14),
)
tube([(0.1, 0, 0.36), (0.103, 0, 0.229)], 0.001, gold)
cylinder((0.103, 0, 0.225), 0.004, 0.013, gold)
parent = None
light((-0.67, 0.19, 1.139), (-0.65, -0.05, 0.78), (1, 0.49, 0.18), 34, 0.27, 0.16)
# Swivel chair is pulled away from the desk. A curved shell supports a padded leather back.
parent = obj(None, (-0.375, -0.96, 0), None, (0, 0, radians(-14)), "Lounge")
for i in range(5):
    a = i * 2 * pi / 5
    x, y = 0.344 * cos(a), 0.344 * sin(a)
    tube([(0, 0, 0.153), (0.65 * x, 0.65 * y, 0.13), (x, y, 0.089)], 0.019, bronze)
    cylinder((x, y, 0.082), 0.026, 0.029, bronze)
    for k in [-1, 1]:
        wheel = cylinder(
            (x - k * 0.014 * sin(a), y + k * 0.014 * cos(a), 0.039), 0.039, 0.021, black
        )
        wheel.rotation_euler = (pi / 2, 0, a)
        cap = cylinder(
            (x - k * 0.025 * sin(a), y + k * 0.025 * cos(a), 0.039), 0.018, 0.003, gold
        )
        cap.rotation_euler = wheel.rotation_euler
cylinder((0, 0, 0.224), 0.052, 0.225, black)
cylinder((0, 0, 0.353), 0.03, 0.142, gold)
box((0, 0, 0.413), (0.48, 0.437, 0.05), oak, 0.024)
box((0, 0, 0.483), (0.579, 0.554, 0.127), leather, 0.06)
for side in [-1, 1]:
    x = side * 0.294
    tube(
        [
            (x * 0.83, -0.169, 0.421),
            (x, -0.148, 0.518),
            (x, -0.112, 0.654),
            (x, 0.188, 0.66),
            (x, 0.226, 0.607),
            (x, 0.175, 0.433),
        ],
        0.014,
        gold,
    )
    box((x, 0.027, 0.679), (0.067, 0.372, 0.052), leather, 0.025)


def back(x, z, dy):
    return (x, -0.205 - z * 0.225 + 0.102 * (x / 0.3) ** 2 + dy, 0.448 + z)


# Bent laminate back, softened corners, upholstered horizontal bolsters and piping.
for offset, m, thick in [(0, oak, 0.022), (0.023, leather, 0.048)]:
    n = 40
    verts = []
    for j in range(21):
        for i in range(n + 1):
            x = (i / n - 0.5) * 0.59
            edge = max(0, abs(x) - 0.217)
            dz = 0.078 - (max(0, 0.078**2 - edge**2)) ** 0.5
            verts.append(back(x, dz + (0.73 - 2 * dz) * j / 20, offset))
    o = shape(
        verts,
        [
            (k, k + 1, k + n + 2, k + n + 1)
            for j in range(20)
            for k in range(j * (n + 1), j * (n + 1) + n)
        ],
        m,
        smooth=True,
    )
    mod = o.modifiers.new("Shell", "SOLIDIFY")
    mod.thickness = thick
    mod = o.modifiers.new("Edge", "BEVEL")
    mod.width = thick * 0.45
    mod.segments = 5
for z in [0.09, 0.206, 0.322, 0.438, 0.554, 0.67]:
    tube(
        [back(x, z, 0.075) for x in [-0.249, -0.185, -0.09, 0, 0.09, 0.185, 0.249]],
        0.055,
        leather,
    )
    tube(
        [
            back(x, z - 0.046, 0.108)
            for x in [-0.249, -0.185, -0.09, 0, 0.09, 0.185, 0.249]
        ],
        0.002,
        piping,
    )
for x in [-0.215, 0.215]:
    tube(
        [
            (x, -0.098, 0.408),
            back(x, 0.02, -0.033),
            back(x, 0.4, -0.033),
            back(x, 0.652, -0.033),
        ],
        0.012,
        bronze,
    )
    for z in [0.066, 0.345, 0.626]:
        cylinder(back(x, z, -0.048), 0.018, 0.027, gold).rotation_euler.x = (
            pi / 2 + pitch
        )
tube([back(x, 0.346, -0.033) for x in [-0.21, -0.14, 0, 0.14, 0.21]], 0.007, gold)
parent = None
# Window light and a softbox. Slats cast bands of afternoon sun.
light((-2.6, -2.1, 3.1), (0, 0, 0.5), (1, 0.8, 0.61), 214, 2.3, 2.6)
light((1.8, -0.32, 2.35), (0, 0, 0.55), (0.76, 0.91, 1), 73, 1.22, 2.0)
light((-0.24, 0.65, 1.99), (0, 0, 0.74), (0.99, 0.86, 0.63), 54, 1.35, 0.31)
light((0, -2.7, 1.69), (0, 0, 1), (0.79, 0.85, 1), 29, 2.5, 2.1)
light((-3.6, -1.85, 2.89), (0, 0.4, 1.12), (1, 0.72, 0.39), 1175, 0.112)
for j in range(16):
    slat = box((-2.7, -1.01, 1.0 + j * 0.166), (0.045, 8, 0.068), black, 0)
    slat.visible_camera = False
# A frame-by-frame projection of the four active screen corners keeps HTML in the bezel.
cam = obj(b.data.cameras.new("Camera"), (0, 0, 0))
scene.camera = cam
cam.data.clip_start = 0.03
cam.data.sensor_width = 36


def ease(t):
    t = max(0, min(1, t))
    return t * t * (3 - 2 * t)


def pose(t):
    u = ease(t)
    yaw = radians(24) * (1 - ease(t / 0.80))
    down = radians(10 + 7 * sin(pi * u))
    target = center + Vector(
        (-0.245 * (1 - ease(t / 0.58)), 0, -0.135 * (1 - ease(t / 0.62)))
    )
    d = 4.70 * exp(log(0.788 / 4.70) * u)
    cam.data.lens = 35 + 13 * u
    cam.location = target + Vector(
        (d * sin(yaw) * cos(down), -d * cos(yaw) * cos(down), d * sin(down))
    )
    cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
    b.context.view_layer.update()
    points = []
    for x, z in [
        (-0.206, 0.1255),
        (0.206, 0.1255),
        (0.206, -0.1255),
        (-0.206, -0.1255),
    ]:
        q = world_to_camera_view(
            scene, cam, lid.matrix_world @ Vector((x, -0.00364, z))
        )
        points.extend([round(q.x, 7), round(1 - q.y, 7)])
    return points


def render(name, w, samples):
    scene.render.resolution_x = w
    scene.render.resolution_y = w * 5 // 8
    scene.render.resolution_percentage = 100
    scene.cycles.samples = samples
    scene.render.filepath = str(folder / (name + ".png"))
    b.ops.render.render(write_still=True)


def render_master(name, samples):
    # Render overlapping strips to keep the OptiX denoiser within 4 GB of VRAM.
    scene.render.use_border = True
    scene.render.use_crop_to_border = True
    strips = []
    for j in range(4):
        bottom = max(0, 3600 - 1200 * j - 48)
        top = min(4800, 4800 - 1200 * j + 48)
        scene.render.border_min_y = bottom / 4800
        scene.render.border_max_y = top / 4800
        path = folder / f"strip{j}.png"
        render(path.stem, 7680, samples)
        strips.extend(
            ["(", str(path), "-crop", f"7680x1200+0+{48 if j else 0}", "+repage", ")"]
        )
    scene.render.use_border = False
    output = folder / (name + ".png")
    subprocess.run(
        [
            "magick",
            *strips,
            "-append",
            "-depth",
            "8",
            "-strip",
            "-define",
            "png:compression-level=1",
            str(folder / "merged.png"),
        ],
        check=True,
    )
    (folder / "merged.png").replace(output)


scene.render.resolution_x = 7680
scene.render.resolution_y = 4800
steps = 159
coords = [pose(i / steps) for i in range(steps + 1)]
(folder / "camera.json").write_text(json.dumps(coords, separators=(",", ":")))
scene.cycles.use_auto_tile = False
for i in [0, steps] + list(range(1, steps)) if final else [steps, 89, 0]:
    pose(i / steps)
    print("FRAME", i, coords[i], flush=True)
    if final:
        name = f"move{i:03d}"
        if not (folder / (name + ".png")).exists():
            render_master(name, 12 if i in (0, steps) else 5)
    else:
        render("test" + str(i), 1920, 14)

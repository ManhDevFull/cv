"""Blender background build of the three public portfolio objects."""
import bpy
from pathlib import Path
from math import cos, pi, sin

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

def material(name, color, metal=0, roughness=.38):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = (*color, 1)
    shader.inputs['Metallic'].default_value = metal
    shader.inputs['Roughness'].default_value = roughness
    return mat

silver = material("Aluminium", (.68,.69,.685), .65, .28)
dark = material("Graphite", (.037,.041,.043), .4)
glass = material("Display", (.009,.012,.011), .1, .15)
strap = material("Fabric", (.87,.85,.74))
clear = material("Acrylic", (.65,.91,.84), .05, .14)
paper = material("Stock", (.94,.93,.89))
chrome = material("Clip", (.69,.74,.77), .82, .21)
keys = material("Keys", (.026,.026,.027))
ink = material("Ink", (.032,.08,.061))

def group(name):
    obj = bpy.data.objects.new(name,None)
    scene.collection.objects.link(obj)
    return obj

def box(name, pos, size, mat, bevel=.025):
    bpy.ops.mesh.primitive_cube_add(size=1)
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel:
        edge = obj.modifiers.new("Edges","BEVEL")
        edge.width = bevel
        edge.segments = 3
        obj.modifiers.new("Highlights","WEIGHTED_NORMAL")
    obj.parent = root
    obj.location = pos
    obj.data.materials.append(mat)
    return obj

root = group("Badge")
box("Case",(0,0,0),(2.18,.12,3.02),clear,.06)
box("Card",(0,0,-.085),(2.02,.044,2.67),paper,.021)
box("Lanyard",(0,.02,3.1),(.32,.045,2.17),strap,.018)
for x in [-.126,.126]:
    box("Stitch",(x,-.006,3.1),(.009,.005,2.15),silver,0)
for z,r in [(1.52,.125),(1.98,.16)]:
    bpy.ops.mesh.primitive_torus_add(major_radius=r,minor_radius=.032,major_segments=28,minor_segments=8)
    loop=bpy.context.object
    loop.parent=root
    loop.location=(0,0,z)
    loop.rotation_euler.x=pi/2
    loop.data.materials.append(chrome)
box("Swivel",(0,-.05,1.74),(.15,.13,.39),chrome,.045)
box("Fastener",(0,-.05,2.12),(.36,.087,.12),chrome)
box("Clip spring",(.089,-.08,1.78),(.18,.075,.068),silver,.02)

root = group("Phone")
box("Titanium",(0,0,0),(1.65,.165,3.38),silver,.078)
box("Bezel",(0,-.083,0),(1.61,.033,3.33),glass,.016)
box("Camera bump",(-.391,.113,1.215),(.69,.1,.72),dark,.05)
for x,z in [(-.54,1.37),(-.25,1.2),(-.54,1.06)]:
    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=.132,depth=.048)
    lens=bpy.context.object
    lens.parent=root
    lens.rotation_euler.x=pi/2
    lens.location=(x,.18,z)
    lens.data.materials.append(glass)
for x,z in [(-.832,.64),(-.832,.31),(.832,.36)]:
    box("Button",(x,0,z),(.026,.065,.25),chrome,.01)
box("Speaker",(0,-.105,1.624),(.43,.012,.043),dark,.005)

root = group("Laptop")
alloy = material("Space black", (.145, .155, .17), .7, .3)
pitch = pi / 18

# The display pivots around the hinge. Keep the active plane in devices.ts
# in the same local coordinate system, just in front of the glass.
def lid_part(name, offset, height, size, mat, bevel):
    y = .08 + height * sin(pitch) - offset * cos(pitch)
    z = -1.044 + height * cos(pitch) + offset * sin(pitch)
    part = box(name, (0,y,z), size, mat, bevel)
    part.rotation_euler.x = -pitch

lid_part("Lid", 0, 1.25, (4,.043,2.5), alloy, .02)
lid_part("Bezel", .027, 1.25, (3.988,.014,2.49), glass, .006)
lid_part("Webcam", .036, 2.468, (.019,.005,.019), dark, .002)
box("Hinge",(0,.08,-1.055),(3.53,.11,.06),glass,.025)
box("Base",(0,-1.05,-1.135),(4,2.54,.133),alloy,.055)
box("Keyboard",(0,-.57,-1.065),(3.2,1.11,.012),glass,.006)
rows = [
    [1.35] + [1]*12 + [1.2],
    [1]*13 + [1.55],
    [1.5] + [1]*12 + [1.5],
    [1.75] + [1]*11 + [1.8],
    [2.3] + [1]*10 + [2.3],
    [1,1,1,1.36,5.5,1.36,1,1,1,1],
]
for row,widths in enumerate(rows):
    x = -1.574
    y = -.125 - row*.179
    for column,weight in enumerate(widths):
        width = weight * 3.148 / sum(widths)
        box("Key",(x+width/2,y,-1.048),(width-.018,.16,.025),keys,.009)
        if row == 0 and column == len(widths)-1:
            bpy.ops.mesh.primitive_cylinder_add(vertices=24,radius=.059,depth=.006)
            sensor = bpy.context.object
            sensor.parent = root
            sensor.location = (x+width/2,y,-1.034)
            sensor.data.materials.append(dark)
        x += width
for side in [-1, 1]:
    for j in range(36):
        box("Grille",(side*1.78,-.052-j*.029,-1.067),(.16,.012,.004),dark,0)
box("Pad trim",(0,-1.72,-1.068),(1.7,1.02,.007),glass,.003)
box("Trackpad",(0,-1.72,-1.065),(1.68,1,.007),alloy,.003)
# The laptop and desk rotate together so the keyboard stays on its surface.
oak = material("Smoked oak", (.153, .077, .038), 0, .51)
trim = material("Brass", (.53, .34, .12), .72, .35)
leather = material("Leather", (.021, .09, .058), 0, .54)
box("Desktop", (0,-1,-1.333), (5.45,3.62,.206), oak,.08)
box("Edge", (0,-1,-1.389), (5.452,3.622,.017), trim,.008)
box("Desk pad", (0,-1,-1.217), (4.84,3.15,.027), leather,.012)
box("Rubber feet", (0,-1.05,-1.203), (3.98,2.51,.01), glass,.005)

# Bake small parts into a mesh per material and device.
bpy.ops.object.select_all(action='SELECT')
bpy.context.view_layer.objects.active = next(o for o in scene.objects if o.type=='MESH')
bpy.ops.object.convert(target='MESH')
for parent in ['Phone','Laptop','Badge']:
    for mat in bpy.data.materials:
        parts=[o for o in scene.objects if o.type=='MESH' and o.parent==bpy.data.objects[parent] and o.active_material==mat]
        if not parts: continue
        bpy.ops.object.select_all(action='DESELECT')
        for o in parts: o.select_set(True)
        bpy.context.view_layer.objects.active=parts[0]
        if len(parts)>1: bpy.ops.object.join()
bpy.ops.export_scene.gltf(filepath=str(Path('public/devices.glb').resolve()),export_format='GLB',export_yup=True,export_texcoords=False)

"""Blender background build of the three public portfolio objects."""
import bpy
from pathlib import Path
from math import pi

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
box("Lid",(0,.12,.25),(3.98,.086,2.61),silver,.042)
box("Bezel",(0,.065,.25),(3.94,.032,2.56),glass,.016)
box("Webcam",(0,.042,1.473),(.048,.018,.04),dark,.009)
box("Hinge",(0,.053,-1.038),(3.26,.15,.109),dark,.054)
box("Base",(0,-1.05,-1.135),(4,2.54,.133),silver,.066)
box("Keyboard",(0,-.57,-1.06),(3.49,1.155,.025),dark,.012)
for row in range(5):
    for col in range(14):
        if row==4 and 3<=col<=10:continue
        box("Key",(-1.58+col*.243,-.132-row*.22,-1.021),(.222,.193,.05),keys,.018)
box("Space",(0,-1.01,-1.021),(1.92,.193,.05),keys,.018)
box("Pad trim",(0,-1.72,-1.068),(1.6,.97,.013),dark,.006)
box("Trackpad",(0,-1.72,-1.06),(1.58,.954,.013),silver,.006)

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

"""Headless Cycles DUAL lightmap baker (Level 2).
Usage: blender -b scene.blend --python tools/blender/bake_lightmaps.py -- --out public/lightmaps --size 1024
Bakes two denoised atlases per pack on UVMap_Lightmap (glTF TEXCOORD_1 / three uv1):
  daylight = sky+sun indirect bounce; lamps = LED/jaali/cove/pool emissives only.
SAFETY: never recalculate normals on open/single-sided walls/floors/ceilings
(flipped black walls). Only closed solid furniture may get outward normals;
thin open panels use DoubleSide at runtime. Sun shadow stays real-time
(direct pass OFF). Cove/strip fills castShadow=False in the web rig.
After baking, set daylight/lamps status ready + URLs in manifest.json.
"""
import bpy, os, sys
argv = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
out = argv[argv.index('--out')+1] if '--out' in argv else 'public/lightmaps'
size = int(argv[argv.index('--size')+1]) if '--size' in argv else 1024
SKIP = ('glass','water','mirror','led','door_leaf','slidingglass','leaf')
os.makedirs(out, exist_ok=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'; scene.cycles.samples = 96
scene.cycles.use_denoising = True
def is_sun(o): return o.type=='LIGHT' and o.data.type=='SUN'
def is_lamp(o): return o.type=='LIGHT' and o.data.type!='SUN'
for obj in scene.objects:
    if obj.type != 'MESH' or any(k in obj.name.lower() for k in SKIP): continue
    if 'UVMap_Lightmap' not in obj.data.uv_layers:
        layer = obj.data.uv_layers.new(name='UVMap_Lightmap')
        obj.data.uv_layers.active = layer
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
        bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=0.02)
        bpy.ops.object.mode_set(mode='OBJECT')  # NOTE: no normal recalculation
    for pass_name, lights_on in (('daylight', is_sun), ('lamps', is_lamp)):
        for o in scene.objects:
            if o.type=='LIGHT': o.hide_render = not lights_on(o)
        img = bpy.data.images.new(f'lm_{pass_name}_{obj.name}', size, size, alpha=False)
        for mat in obj.data.materials:
            if not mat or not mat.use_nodes: continue
            node = mat.node_tree.nodes.new('ShaderNodeTexImage'); node.image = img
            mat.node_tree.nodes.active = node
        bpy.context.view_layer.objects.active = obj
        scene.render.bake.use_pass_direct = False
        scene.render.bake.use_pass_indirect = True
        bpy.ops.object.bake(type='DIFFUSE')
        img.filepath_raw = os.path.join(out, f'{pass_name}_{obj.name}.webp'); img.save()
for o in scene.objects:
    if o.type=='LIGHT': o.hide_render = False
print('dual lightmaps baked to', out)

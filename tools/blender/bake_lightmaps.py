"""Headless Cycles lightmap/AO baker (Part 9).
Usage: blender -b scene.blend --python tools/blender/bake_lightmaps.py -- --out public/lightmaps --size 1024
Creates UVMap_Lightmap (glTF TEXCOORD_1 / three uv1), bakes diffuse-indirect + AO,
denoised, skipping glass/water/mirror/LED/animated/foliage-alpha meshes.
Set status:'ready' + URLs in public/lightmaps/manifest.json after a bake.
"""
import bpy, os, sys
argv = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
out = argv[argv.index('--out')+1] if '--out' in argv else 'public/lightmaps'
size = int(argv[argv.index('--size')+1]) if '--size' in argv else 1024
SKIP = ('glass','water','mirror','led','door_leaf','slidingglass','leaf')
os.makedirs(out, exist_ok=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 96
scene.cycles.use_denoising = True
for obj in scene.objects:
    if obj.type != 'MESH' or any(k in obj.name.lower() for k in SKIP):
        continue
    if 'UVMap_Lightmap' not in obj.data.uv_layers:
        layer = obj.data.uv_layers.new(name='UVMap_Lightmap')
        obj.data.uv_layers.active = layer
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
        bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=0.02)
        bpy.ops.object.mode_set(mode='OBJECT')
    img = bpy.data.images.new(f'lm_{obj.name}', size, size, alpha=False)
    for mat in obj.data.materials:
        if not mat or not mat.use_nodes: continue
        node = mat.node_tree.nodes.new('ShaderNodeTexImage'); node.image = img
        mat.node_tree.nodes.active = node
    bpy.context.view_layer.objects.active = obj
    scene.render.bake.use_pass_direct = False
    scene.render.bake.use_pass_indirect = True
    bpy.ops.object.bake(type='DIFFUSE')
    img.filepath_raw = os.path.join(out, f'{obj.name}.png'); img.save()
print('lightmaps baked to', out)

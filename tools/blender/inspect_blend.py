"""blender -b file.blend --python tools/blender/inspect_blend.py"""
import bpy,json
dg=bpy.context.evaluated_depsgraph_get();tris=0
for o in bpy.data.objects:
    if o.type=='MESH':
        ev=o.evaluated_get(dg);m=ev.to_mesh()
        if m:m.calc_loop_triangles();tris+=len(m.loop_triangles);ev.to_mesh_clear()
print(json.dumps(dict(collections=[c.name for c in bpy.data.collections],
 materials=[m.name for m in bpy.data.materials],triangles=tris,
 images=[(i.name,list(i.size)) for i in bpy.data.images],
 objects=len(bpy.data.objects)),indent=2))

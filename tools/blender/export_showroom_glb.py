"""Headless: blender -b --python tools/blender/export_showroom_glb.py -- --pack all --items-dir <items> --out-dir public/models"""
import bpy,sys,os,json,argparse,re
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from export_config import PACKS,EXCLUDE_PREFIXES,EXCLUDE_NAMES

def args():
    a=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
    p=argparse.ArgumentParser();p.add_argument('--pack',default='all');p.add_argument('--items-dir',required=True);p.add_argument('--out-dir',required=True)
    return p.parse_args(a)

def tri_count(objs):
    dg=bpy.context.evaluated_depsgraph_get();t=0
    for o in objs:
        if o.type!='MESH':continue
        ev=o.evaluated_get(dg);m=ev.to_mesh()
        if m:m.calc_loop_triangles();t+=len(m.loop_triangles);ev.to_mesh_clear()
    return t

def load_pack(pack,items):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    warnings=[]
    for rel,colls in pack['sources']:
        path=os.path.join(items,rel)
        if not os.path.exists(path):warnings.append('missing '+rel);continue
        with bpy.data.libraries.load(path,link=False) as (src,dst):
            want=colls if colls else list(src.collections)
            dst.collections=[c for c in want if c in src.collections]
            for c in want:
                if c not in src.collections:warnings.append(f'missing collection {c} in {rel}')
        for c in dst.collections:bpy.context.scene.collection.children.link(c)
    # Bed3 gaming doorway clearance
    if pack['id']=='bed3-gaming':
        c=bpy.data.collections.get('ITEM_32_Gaming')
        if c:
            for o in c.all_objects:
                if o.parent is None:o.location.x+=0.25
    objs=[]
    for o in list(bpy.data.objects):
        if o.type in ('CAMERA','LIGHT') or o.name.startswith(EXCLUDE_PREFIXES) or o.name in EXCLUDE_NAMES or 'RoomFloor' in o.name:
            bpy.data.objects.remove(o,do_unlink=True);continue
        objs.append(o)
    # door/glass naming contract (best-effort, preserve pivots)
    for o in objs:
        if re.search(r'door.*leaf.*(l|left)|leaf_l',o.name,re.I):o.name='Door_Leaf_L'
        elif re.search(r'door.*leaf.*(r|right)|leaf_r',o.name,re.I):o.name='Door_Leaf_R'
        elif re.search(r'sliding.*glass|glass.*sliding',o.name,re.I) and not o.name.startswith('SlidingGlass_'):o.name='SlidingGlass_'+o.name
    # cap subsurf/bevel, downscale textures (material names untouched for upgradeLoadedMaterials)
    for o in objs:
        for m in getattr(o,'modifiers',[]):
            if m.type=='SUBSURF':m.levels=0;m.render_levels=0
            if m.type=='BEVEL' and hasattr(m,'segments'):m.segments=min(m.segments,2)
    for mat in bpy.data.materials:
        if mat.use_nodes:
            for n in list(mat.node_tree.nodes):
                if n.type=='TEX_IMAGE':mat.node_tree.nodes.remove(n)
    maxdim=1024 if pack['tier']==0 else 512
    for img in bpy.data.images:
        try:
            if max(img.size)>maxdim:
                s=maxdim/max(img.size);img.scale(max(1,int(img.size[0]*s)),max(1,int(img.size[1]*s)))
        except Exception as e:warnings.append(f'image {img.name}: {e}')
    # decimate to budget, largest first
    tris=tri_count(objs)
    if tris>pack['tri_budget']:
        ratio=max(0.03,0.60*pack['tri_budget']/tris)
        for o in objs:
            if o.type=='MESH' and len(o.data.polygons)>12:
                mod=o.modifiers.new('WebDecimate','DECIMATE');mod.decimate_type='COLLAPSE';mod.ratio=ratio
        tris=tri_count(objs)

    if pack['id'] in ('deck-pool','kitchen-pantry'):
        from collections import defaultdict
        groups=defaultdict(list)
        for o in objs:
            if o.type=='MESH' and not o.name.startswith(('Door_','SlidingGlass_')):
                groups[tuple(m.name if m else '' for m in o.data.materials)].append(o)
        for key,group in groups.items():
            if len(group)<3:continue
            bpy.ops.object.select_all(action='DESELECT')
            for o in group:o.select_set(True)
            bpy.context.view_layer.objects.active=group[0]
            try:
                bpy.ops.object.convert(target='MESH')
                bpy.ops.object.join()
            except Exception as e:warnings.append('join '+str(key)+': '+str(e))
        objs=[o for o in bpy.data.objects if o.type not in ('CAMERA','LIGHT')]
        tris=tri_count(objs)
    return objs,tris,warnings

def main():
    a=args();os.makedirs(a.out_dir,exist_ok=True);report=[]
    packs=[p for p in PACKS if a.pack=='all' or p['id']==a.pack]
    for pack in packs:
        objs,tris,warnings=load_pack(pack,a.items_dir)
        bpy.ops.object.select_all(action='DESELECT')
        for o in objs:o.select_set(True)
        out=os.path.join(a.out_dir,pack['file'])
        bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',use_selection=True,export_yup=True,
            export_apply=True,export_texcoords=True,export_normals=True,export_tangents=False,
            export_materials='EXPORT',export_cameras=False,export_lights=False,
            export_draco_mesh_compression_enable=True,export_draco_mesh_compression_level=6,
            export_draco_position_quantization=14,export_draco_normal_quantization=10,
            export_draco_texcoord_quantization=12)
        size=os.path.getsize(out)
        mats={m.name for o in objs if o.type=='MESH' for m in o.data.materials if m}
        entry=dict(id=pack['id'],triangles=tris,meshes=sum(1 for o in objs if o.type=='MESH'),
            uniqueMaterials=len(mats),rawBytes=size,compressedBytes=size,
            textureMaxDim=max([max(i.size) for i in bpy.data.images if i.size[0]] or [0]),
            status='ready' if size<=pack['budget_mb']*1e6 else 'over-budget',warnings=warnings)
        print('PACK',json.dumps(entry));report.append(entry)
    with open(os.path.join(a.out_dir,'export_report.json'),'w') as f:json.dump(report,f,indent=2)
if __name__=='__main__':main()

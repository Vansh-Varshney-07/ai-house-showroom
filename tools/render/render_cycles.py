"""blender -b --factory-startup -P tools/render/render_cycles.py -- <out dir> <samples> [preset,...]
Renders the exported showroom with Cycles from the same cameras the website uses (transparent background)."""
import bpy,sys,json,math,bmesh
from mathutils import Vector,Matrix
a=sys.argv[sys.argv.index('--')+1:];out,samples=a[0],int(a[1]);only=a[2].split(',') if len(a)>2 else None
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath='out/cycles/scene.glb')
sc=bpy.context.scene;V=lambda p:Vector((p[0],-p[2],p[1]))
for o in list(sc.objects):
    if o.type!='MESH':continue
    cut=1.24 if 'CUTTALL_' in o.name else 1.62 if 'CUTHERO_' in o.name else None
    if cut:
        bm=bmesh.new();bm.from_mesh(o.data);z=(o.matrix_world.inverted()@Vector((0,0,cut)));n=(o.matrix_world.inverted().to_3x3()@Vector((0,0,1))).normalized()
        bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=z,plane_no=n,clear_outer=True);bm.to_mesh(o.data);bm.free()
for m in bpy.data.materials:
    if not m.use_nodes:continue
    b=next((n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'),None)
    if not b:continue
    k=m.name.lower()
    if 'poolwater' in k:b.inputs['Roughness'].default_value=.03
    if 'jaali' in k or 'led' in k:b.inputs['Emission Strength'].default_value=max(2.0,b.inputs['Emission Strength'].default_value*2.5)
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;bg=w.node_tree.nodes['Background'];bg.inputs[0].default_value=(.86,.9,1,1);bg.inputs[1].default_value=.62
l=bpy.data.lights.new('sun','SUN');l.energy=3.9;l.color=(1,.83,.62);l.angle=math.radians(1.6);s=bpy.data.objects.new('sun',l);sc.collection.objects.link(s)
s.rotation_euler=V((-13,14,12)).to_track_quat('Z','Y').to_euler()
for x,y,z,c,e in[(9.8,2.3,1.6,(1,.8,.55),14),(7,3.2,1.3,(1,.74,.42),12),(9.3,7.2,1.9,(1,.86,.7),22),(3.4,2.2,1.7,(1,.88,.72),16),(17,8.9,1.6,(1,.83,.63),14),(16.8,2.2,1.6,(1,.83,.63),14)]:
    q=bpy.data.lights.new('p','POINT');q.energy=e;q.color=c;q.shadow_soft_size=.25;o=bpy.data.objects.new('p',q);o.location=V((x-10,z,6.9-y));sc.collection.objects.link(o)
r=sc.render;r.engine='CYCLES';cy=sc.cycles;cy.samples=samples;cy.use_denoising=True;cy.denoiser='OPENIMAGEDENOISE';cy.max_bounces=8;cy.transparent_max_bounces=24;cy.use_adaptive_sampling=True;cy.adaptive_threshold=.02
P=bpy.context.preferences.addons['cycles'].preferences;P.compute_device_type='OPTIX';P.get_devices()
for d in P.devices:d.use=d.type=='OPTIX'
cy.device='GPU';r.film_transparent=True;r.resolution_x,r.resolution_y=1920,1080;r.image_settings.file_format='PNG';r.image_settings.color_mode='RGBA';r.use_persistent_data=True
sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast';sc.view_settings.exposure=.35
cam=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',cam);sc.collection.objects.link(co);sc.camera=co;cam.clip_end=300
for p in json.load(open('out/cycles/cameras.json')):
    if only and p['id'] not in only:continue
    e,t=V(p['pos']),V(p['target'])
    if p['mode']=='ORTHO':cam.type='ORTHO';cam.ortho_scale=p['orthoHeight']*16/9;co.location=e;co.rotation_euler=(0,0,0)
    else:
        cam.type='PERSP';cam.sensor_fit='VERTICAL';cam.angle_y=math.radians(p['fov']);co.location=e;co.rotation_euler=(t-e).to_track_quat('-Z','Y').to_euler()
    r.filepath=f"//{p['id']}.png" if False else bpy.path.abspath(f"{out}/{p['id']}.png");bpy.ops.render.render(write_still=True);print('RENDERED',p['id'],flush=True)

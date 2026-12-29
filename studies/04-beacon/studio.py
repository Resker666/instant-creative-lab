"""blender --background --factory-startup --python-exit-code 1 --python studio.py [-- draft]"""
import bpy, sys, os
from mathutils import Vector
from pathlib import Path
from math import pi,cos,sin,atan2,exp
from random import Random
HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE))
import coast as c

assert bpy.app.background
draft='draft' in sys.argv
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.name='Last light  |  North Jetty'
scene.render.engine='CYCLES'
scene.cycles.samples=6 if draft else 72
scene.cycles.use_denoising=False
scene.cycles.adaptive_threshold=.017
scene.cycles.max_bounces=4
scene.cycles.diffuse_bounces=2
scene.cycles.glossy_bounces=2
scene.cycles.sample_clamp_indirect=3.0
scene.render.resolution_x=480 if draft else 1280
scene.render.resolution_y=600 if draft else 1600
scene.render.resolution_percentage=100
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
scene.view_settings.exposure=.12
scene.render.image_settings.file_format='PNG'
scene.render.film_transparent=False
scene.render.use_persistent_data=False
scene.world=bpy.data.worlds.new('Cobalt sky')
scene.world.use_nodes=True
def rgb(s):
    return tuple(((i/255+.055)/1.055)**2.4 if i>10 else i/3294.6 for i in bytes.fromhex(s))
def rgba(s):return (*rgb(s),1)
def material(k,color,emit=0,rough=.71,metal=0):
    m=bpy.data.materials.new(k)
    m.diffuse_color=rgba(color)
    m.use_nodes=True
    bs=m.node_tree.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value=rgba(color)
    bs.inputs['Roughness'].default_value=rough
    bs.inputs['Metallic'].default_value=metal
    if emit:
        bs.inputs['Emission Color'].default_value=rgba(color)
        bs.inputs['Emission Strength'].default_value=emit
    return m
materials={k:material(k,col,{'lamp':6,'ember':2.5,'bead':4}.get(k,0),.58,.3 if k in ['bronze','brass','iron'] else 0) for k,col in c.COLORS.items()}
groups={}
def group(name):
    if name not in groups:
        groups[name]=bpy.data.collections.new(name)
        scene.collection.children.link(groups[name])
    return groups[name]
def obj(name,group_name,verts,faces,mat):
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(verts,[],faces)
    mesh.update()
    ob=bpy.data.objects.new(name,mesh)
    group(group_name).objects.link(ob)
    if mat:ob.data.materials.append(mat)
    return ob
parts=c.build()
print('Source geometry',c.check(parts),flush=True)
for g in sorted(set(p[0] for p in parts)):
    verts=[];faces=[]; mats=[];ids=[]
    for cat,m,v,f in parts:
        if g!=cat:continue
        if m not in mats:mats.append(m)
        base=len(verts)
        verts+=v
        faces.extend([[i+base for i in face] for face in f])
        ids+=[mats.index(m)]*len(f)
    ob=obj(g,g,verts,faces,None)
    for m in mats:ob.data.materials.append(materials[m])
    for face,mi in zip(ob.data.polygons,ids):face.material_index=mi
    if int(g[:2]) not in (5,6):
        bev=ob.modifiers.new('Rounded edges','BEVEL')
        bev.width=.009 if int(g[:2]) in (1,7,8) else .005
        bev.segments=2;bev.limit_method='ANGLE';bev.angle_limit=.62
        bev.harden_normals=True
# Independently import the Y-up OBJ, and check its dimensions and winding in Blender.
import bmesh
bpy.ops.wm.obj_import(filepath=str(HERE/'beacon.obj'),forward_axis='NEGATIVE_Z',up_axis='Y')
imported=list(bpy.context.selected_objects)
vs=[];count=0
for o in imported:
    bm=bmesh.new();bm.from_mesh(o.data);bm.transform(o.matrix_world)
    assert all(e.is_manifold and e.is_contiguous for e in bm.edges) and bm.calc_volume(signed=True)>0
    vs.extend(v.co.z for v in bm.verts)
    count+=len(bm.verts)
    bm.free()
    bpy.data.objects.remove(o,do_unlink=True)
assert abs(min(vs))<.001 and abs(max(vs)-c.HEIGHT-2.867)<.001
print('Reimport verified',len(imported),count,min(vs),max(vs),flush=True)
def point(name,p,color,watts,radius):
    light=bpy.data.lights.new(name,'POINT');light.energy=watts;light.color=rgb(color);light.shadow_soft_size=radius
    ob=bpy.data.objects.new(name,light);group('12 Lighting').objects.link(ob);ob.location=p
    return ob
def sun(name,origin,color,watts,angle):
    light=bpy.data.lights.new(name,'SUN');light.energy=watts;light.color=rgb(color);light.angle=angle
    ob=bpy.data.objects.new(name,light);group('12 Lighting').objects.link(ob);ob.location=origin
    ob.rotation_euler=(-Vector(origin)).to_track_quat('-Z','Y').to_euler()
    return ob
sun('Apricot key',(-12,-5,7),'ffbc84',4.6,.18)
sun('Ocean rim',(4,6,5),'97bbff',2.05,.26)
for i in (0,1):
    point('Jetty lamp',((.64,5.26)[i],-4.95,1.96),'ffaf4c',16,.18)
point('Keeper doorstep',(1.71,-1.01,3.8),'ffb647',23,.24)
point('Fresnel wash',(c.TX+.16,c.TY-.51,c.FOOT+c.HEIGHT+1.16),'ffad42',76,.42)
# Wavy water surface. The grid is coarser far from the camera.
rng=Random(209)
mat=material('North Atlantic','134563',.09,.25,.42)
def step(n):return n*.36+.000029*n**3
sea=[]
for i in range(-89,90):
    for j in range(-81,82):
        x,y=step(j)+rng.uniform(-.12,.12),step(i)+rng.uniform(-.12,.12)
        z=.024*sin(y*4+x*.95)+.018*sin(x*1.5-y*2)+rng.uniform(-.018,.018)
        sea.append((x,y,z))
faces=[]
for i in range(178):
    for j in range(162):
        k=i*163+j
        faces.extend([(k,k+1,k+163),(k+163,k+1,k+164)])
obj('Tidal surface','10 Sea',sea,faces,mat)
for k in range(3):
    points=[];fs=[]
    for i in range(170):
        a=rng.uniform(0,2*pi);r=rng.uniform(1.06,1.48)
        x,y=5.7*r*cos(a),.3+3.3*r*sin(a)
        w,h=rng.uniform(.05,.35),rng.uniform(.014,.07)
        j=len(points)
        points.extend([(x-w,y,.05),(x,y-h,.058),(x+w,y,.052),(x,y+h,.055)])
        fs.append((j,j+1,j+2,j+3))
    obj('Spindrift','10 Sea',points,fs,material('Foam '+str(k),['a0e2dd','6ab5c5','468eac'][k],.14))
cam=bpy.data.cameras.new('Portrait')
camera=bpy.data.objects.new('Portrait',cam);group('13 Camera').objects.link(camera);scene.camera=camera
camera.location=(9.03,-25.0,10.21)
target=Vector((0,-.45,4.4))
camera.rotation_euler=(target-camera.location).to_track_quat('-Z','Y').to_euler()
cam.lens=43.5;cam.sensor_fit='VERTICAL';cam.sensor_height=36;cam.clip_end=600
forward=Vector((target.x-camera.location.x,target.y-camera.location.y,0)).normalized()
right=Vector((forward.y,-forward.x,0))
def landscape(x,y,z):return tuple(x*right+y*forward+Vector((0,0,z)))
# Sky on a vertical backdrop, independent of ambient light.
scene.world.node_tree.nodes['Background'].inputs[0].default_value=rgba('9eb5fc')
scene.world.node_tree.nodes['Background'].inputs[1].default_value=.52
def flat(k,col,strength):
    m=bpy.data.materials.new(k);m.use_nodes=True;nt=m.node_tree;nt.nodes.clear()
    light=nt.nodes.new('ShaderNodeEmission');light.inputs[0].default_value=rgba(col);light.inputs[1].default_value=strength
    nt.links.new(light.outputs[0],nt.nodes.new('ShaderNodeOutputMaterial').inputs[0])
    return m,light
def horizon():
    sky,light=flat('Twilight','ffffff',1.14)
    nodes=sky.node_tree.nodes;links=sky.node_tree.links
    sep=nodes.new('ShaderNodeSeparateXYZ');links.new(nodes.new('ShaderNodeTexCoord').outputs['Generated'],sep.inputs[0])
    ramp=nodes.new('ShaderNodeValToRGB');r=ramp.color_ramp
    r.elements[0].color=rgba('ffad72');r.elements[1].color=rgba('292e5f')
    for f,col in [(.269,'ffb678'),(.46,'ef7466'),(.67,'71507a'),(.84,'41436e')]:
        r.elements.new(f).color=rgba(col)
    links.new(sep.outputs[2],ramp.inputs[0]);links.new(ramp.outputs[0],light.inputs[0])
    o=obj('Backdrop','11 Distance',[landscape(x,83,z) for x,z in [(-70,-5),(70,-5),(70,38),(-70,38)]],[(0,1,2,3)],sky)
    o.visible_shadow=False;o.visible_diffuse=False
    sunmat,_=flat('Sinking sun','ffce7b',3.1)
    disc=[landscape(12.4+4.9*cos(i*pi/48),73,15.8+4.9*sin(i*pi/48)) for i in range(96)]
    o=obj('Sinking sun','11 Distance',disc,[tuple(range(96))],sunmat)
    o.visible_shadow=False;o.visible_diffuse=False
    for j,(d,col) in enumerate([(66,'ac6573'),(49,'765371'),(35,'514567')]):
        m,_=flat('Headland',col,.9)
        pts=[];fs=[]
        for i in range(-32,33):
            x=i*1.4
            z=4.4-j*.4+sin(x*.23+j)*1.5+cos(x*.52+2*j)*.71+rng.uniform(-.52,.52)+abs(x)*.06
            pts+=[landscape(x,d,-1),landscape(x,d,z)]
            k=len(pts)-4
            if i>-32:fs.append((k,k+2,k+3,k+1))
        o=obj('Island '+str(j),'11 Distance',pts,fs,m)
        o.visible_shadow=False;o.visible_diffuse=False
    ink,_=flat('Petrels','32324d',.65)
    # A few tapering wings cut across the open sky.
    for i,(x,z,size) in enumerate([(-9.7,12.8,.83),(-12.15,13.65,.57),(-8.0,11.93,.4),(3.1,10.9,.47),(4.25,11.45,.31)]):
        pts=[];fs=[]
        tilt=[.09,-.11,-.17,.04,.22][i]
        for side in (-1,1):
            for j in range(7):
                f=j/6
                u=f*side*size
                v=size*(.34*sin(f*2.24)+f*side*tilt)
                t=size*(.088*(1-f)+.02)
                k=len(pts)
                pts.extend([landscape(x+u,23+f,z+v+dy) for dy in (0,t)])
                if j:fs.append((k-2,k-1,k+1,k))
        o=obj('Petrel','11 Distance',pts,fs,ink);o.visible_shadow=False;o.visible_diffuse=False
horizon()
scene.use_nodes=True
nt=scene.node_tree;nt.nodes.clear()
src=nt.nodes.new('CompositorNodeRLayers')
glare=nt.nodes.new('CompositorNodeGlare');glare.glare_type='FOG_GLOW';glare.quality='HIGH';glare.threshold=1.3;glare.size=7
out=nt.nodes.new('CompositorNodeComposite');src.location=(-260,0);out.location=(270,0)
nt.links.new(src.outputs['Image'],glare.inputs[0]);nt.links.new(glare.outputs[0],out.inputs['Image'])
scene.render.filepath='//coast.png'
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        area.spaces.active.region_3d.view_perspective='CAMERA'
        area.spaces.active.shading.color_type='MATERIAL'
        area.spaces.active.overlay.show_overlays=False
if not draft:
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(HERE/'last-light.blend'),compress=True)
scene.render.filepath=str(Path.cwd()/'draft.png' if draft else HERE/'coast.png')
bpy.ops.render.render(write_still=True)

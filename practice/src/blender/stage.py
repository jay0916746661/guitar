import bpy,math,sys,numpy as np,mathutils as M
V=M.Vector
LAY={'piano':((-1.08,.4),28,.9),'bass':((.27,-.42),-6,1),'drums':((1.42,.25),-12,1.1)}
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene
for n,((x,y),a,sc) in LAY.items():
    b=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=f'out/{n}.glb')
    e=bpy.data.objects.new(n,None);S.collection.objects.link(e)
    for o in set(bpy.data.objects)-b-{e}:
        if o.parent is None:o.parent=e
    e.location=(x,y,0);e.scale=(sc,)*3;e.rotation_euler=(0,0,math.radians(a))
def mat(n,img=None,col=(1,1,1),rough=.6,scale=(1,1),nor=None):
    m=bpy.data.materials.new(n);m.use_nodes=True;N=m.node_tree;p=N.nodes['Principled BSDF'];p.inputs['Roughness'].default_value=rough;p.inputs['Base Color'].default_value=(*col,1)
    if img:
        t=N.nodes.new('ShaderNodeTexImage');t.image=bpy.data.images.load(img);u=N.nodes.new('ShaderNodeUVMap');u.uv_map='t';N.links.new(u.outputs[0],t.inputs[0])
        mx=N.nodes.new('ShaderNodeMix');mx.data_type='RGBA';mx.blend_type='MULTIPLY';mx.inputs[0].default_value=1;mx.inputs[7].default_value=(*col,1);N.links.new(t.outputs[0],mx.inputs[6]);N.links.new(mx.outputs[2],p.inputs['Base Color'])
    return m
def grid(name,fn,nu,nv,m,tu,tv):
    vs=[fn(i/nu,j/nv) for j in range(nv+1) for i in range(nu+1)];fs=[(j*(nu+1)+i,j*(nu+1)+i+1,(j+1)*(nu+1)+i+1,(j+1)*(nu+1)+i) for j in range(nv) for i in range(nu)]
    me=bpy.data.meshes.new(name);me.from_pydata(vs,[],fs)
    for un,(a,b) in(('t',(tu,tv)),('bake',(1,1))):
        l=me.uv_layers.new(name=un)
        for lp in me.loops:j,i=divmod(lp.vertex_index,nu+1);l.data[lp.index].uv=(i/nu*a,j/nv*b)
    o=bpy.data.objects.new(name,me);S.collection.objects.link(o);me.materials.append(m)
    for p in me.polygons:p.use_smooth=True
    return o
import os
FX,FY0,FY1=5.0,-4.2,3.0
floor=grid('Floor',lambda u,v:(-FX+2*FX*u,FY0+(FY1-FY0)*v,0),1,1,mat('Floor',os.path.abspath('tex/f.jpg'),(.62,.44,.32),.45),2*FX/1.7,(FY1-FY0)/1.7)
# 布幕：弧形、不規則皺褶
def cur(u,v):
    a=(u-.5)*2;x=a*4.6;y=2.35-1.5*abs(a)**2.6
    s=u*2*math.pi;f=.085*math.sin(s*27+1.3*math.sin(s*3))+.03*math.sin(s*61+2*math.sin(s*5));f*=.75+.25*(1-v)
    return (x,y+f,4.4*v)
curtain=grid('Curtain',cur,900,6,mat('Curtain',None,(.30,.018,.022),.9),1,1)
W=bpy.data.worlds.new('w');S.world=W;W.use_nodes=True;W.node_tree.nodes['Background'].inputs[0].default_value=(.30,.36,.5,1);W.node_tree.nodes['Background'].inputs[1].default_value=.05
LT=[]
def spot(n,loc,tgt,e,col,ang=1.2,size=.16):
    l=bpy.data.lights.new(n,'SPOT');l.energy=e;l.color=col;l.spot_size=ang;l.spot_blend=.9;l.shadow_soft_size=size
    o=bpy.data.objects.new(n,l);S.collection.objects.link(o);o.location=loc;o.rotation_euler=(V(tgt)-V(loc)).to_track_quat('-Z','Y').to_euler();LT.append(o)
warm=(1,.80,.58)
spot('Lp',(-2.2,-2.6,3.9),(-1.15,.35,.7),1100,warm);spot('Lb',(.75,-2.4,3.9),(.13,-.45,.9),800,warm,.95);spot('Ld',(2.6,-2.3,3.8),(1.35,.4,.6),1000,warm)
spot('Lc1',(-2.4,1.0,.12),(-2.6,2.2,2.2),140,(1,.50,.28),1.9,.3);spot('Lc2',(2.6,1.0,.12),(2.7,2.2,2.2),140,(1,.50,.28),1.9,.3);spot('Lc3',(.1,1.6,.1),(.1,2.4,2.2),120,(1,.50,.28),2.1,.3)
c=bpy.data.objects.new('cam',bpy.data.cameras.new('cam'));S.collection.objects.link(c);S.camera=c;c.data.lens=50;c.location=(.9,-7.4,1.75);c.rotation_euler=(V((.05,.1,.78))-c.location).to_track_quat('-Z','Y').to_euler()
S.render.engine='CYCLES';S.cycles.use_denoising=True;S.view_settings.view_transform='AgX';S.view_settings.look='AgX - Medium High Contrast'
if 'prev' in sys.argv:
    S.cycles.samples=40;S.render.resolution_x=900;S.render.resolution_y=640;S.render.filepath=os.path.abspath('prev.png');bpy.ops.render.render(write_still=True)
if 'top' in sys.argv:
    c.data.type='ORTHO';c.data.ortho_scale=6;c.location=(0,0,9);c.rotation_euler=(0,0,0);S.cycles.samples=16;S.render.resolution_x=800;S.render.resolution_y=600;S.render.filepath=os.path.abspath('top.png');bpy.ops.render.render(write_still=True)
if 'bake' in sys.argv:
    S.cycles.samples=160;S.cycles.use_denoising=False
    G=[['Lp'],['Lb'],['Ld'],['Lc1','Lc2','Lc3']]
    for o,(w,h) in((floor,(1024,740)),(curtain,(1536,512))):
        o.data.uv_layers.active=o.data.uv_layers['bake'];o.data.uv_layers['bake'].active_render=False
        N=o.data.materials[0].node_tree;im=bpy.data.images.new('b_'+o.name,w,h,float_buffer=True);im.colorspace_settings.name='Non-Color';t=N.nodes.new('ShaderNodeTexImage');t.image=im;N.nodes.active=t
        bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
        for gi,g in enumerate(G+['w']):
            for l in LT:l.hide_render=l.name not in g
            W.node_tree.nodes['Background'].inputs[1].default_value=.05 if g=='w' else 0
            bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT'},margin=0,use_clear=True,uv_layer='bake')
            a=np.array(im.pixels[:],dtype=np.float32).reshape(h,w,4)[::-1,:,:3];np.save(f'bk_{o.name}_{gi}.npy',a);print(o.name,gi,a.max(axis=(0,1)),a.mean(axis=(0,1)),flush=True)

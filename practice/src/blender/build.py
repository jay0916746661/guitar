import bpy,bmesh,math,sys,os,numpy as np,mathutils as M
V=M.Vector
LAY={'piano':((-1.2,.25),30),'bass':((.12,-.55),-6),'drums':((1.33,.3),-14)}
def load(f):
    bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=f);bpy.context.view_layer.update()
def small(mx):
    for i in bpy.data.images:
        if i.size[0]>mx:i.scale(mx,max(1,int(mx*i.size[1]/i.size[0])))
def group(name,objs,pivot,T=M.Matrix(),parent=None,rot=None):
    """objs 併成一個網格、世界座標烘進頂點，原點放在 pivot（T 後的座標）"""
    p=T@V(pivot);R=rot.to_matrix().to_4x4() if rot else M.Matrix()
    A=M.Matrix.Translation(p)@R;inv=A.inverted()
    vs=bpy.context.view_layer
    new=[]
    for o in objs:
        me=o.data.copy();mt=inv@T@o.matrix_world;me.transform(mt)
        if mt.determinant()<0:me.flip_normals()
        n=bpy.data.objects.new('x',me);bpy.context.scene.collection.objects.link(n);new.append(n)
    if new:
        bpy.ops.object.select_all(action='DESELECT')
        for n in new:n.select_set(True)
        vs.objects.active=new[0]
        if len(new)>1:bpy.ops.object.join()
        o=vs.objects.active
        for _ in range(0):pass
        bpy.ops.object.material_slot_remove_unused()
    else:o=bpy.data.objects.new('x',None);bpy.context.scene.collection.objects.link(o)
    o.name='G_'+name;o.matrix_world=A
    return o
def finish(keep,name):
    for o in list(bpy.data.objects):
        if o not in keep:bpy.data.objects.remove(o)
    for o in keep:o.name=o.name[2:];o.data and setattr(o.data,'name',o.name)
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.wm.save_as_mainfile(filepath=f'/home/claude/m/out/{name}.blend')
    bpy.ops.export_scene.gltf(filepath=f'/home/claude/m/out/{name}.glb',export_format='GLB',export_image_format='WEBP',export_image_quality=82,export_animations=False,export_yup=True)
    print(name,os.path.getsize(f'/home/claude/m/out/{name}.glb'),len(keep))
def meshes():return [o for o in bpy.data.objects if o.type=='MESH']

if 'piano' in sys.argv:
    load('M31.glb');small(1024)
    k=[o for o in meshes() if o.name.startswith('Clavier_')][0]
    # 原模型左右相反（琴蓋鉸鏈在高音側），鏡射回來；中心移到原點
    T=M.Matrix.Scale(-1,4,(0,1,0))@M.Matrix.Translation((-7.45,5.985,0))
    rest=[o for o in meshes() if o is not k and 'Piano_Sol' not in o.name]
    keep=[group('PianoBody',rest,(0,0,0),T)]
    me=k.data.copy();me.transform(T@k.matrix_world);me.flip_normals();bm=bmesh.new();bm.from_mesh(me)
    bm.verts.ensure_lookup_table();key={}
    # 以位置合併找出每一鍵
    par={}
    def f(a):
        while par.setdefault(a,a)!=a:a=par[a]
        return a
    q=lambda v:tuple(round(c*2e4) for c in v.co)
    for e in bm.edges:
        a,b=f(q(e.verts[0])),f(q(e.verts[1]))
        if a!=b:par[a]=b
    G={}
    for fc in bm.faces:G.setdefault(f(q(fc.verts[0])),[]).append(fc.index)
    c={r:sum(q2[1] for q2 in [x for x in par if f(x)==r])/len([x for x in par if f(x)==r]) for r in G}
    order=sorted(G,key=lambda r:-c[r]);print('keys',len(order))
    for i,r in enumerate(order):
        b2=bmesh.new();b2.from_mesh(me);S=set(G[r]);b2.faces.ensure_lookup_table()
        bmesh.ops.delete(b2,geom=[x for x in b2.faces if x.index not in S],context='FACES')
        m2=bpy.data.meshes.new('k');b2.to_mesh(m2);b2.free()
        for mt in me.materials:m2.materials.append(mt)
        o=bpy.data.objects.new(f'G_PianoKey{29+i}',m2);bpy.context.scene.collection.objects.link(o);keep.append(o)
    # 琴椅：黑木腳＋皮墊
    wood=[m for m in bpy.data.materials if m.name=='Structure_Avant'][0]
    lea=bpy.data.materials.new('BenchLeather');lea.use_nodes=True;b=lea.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(.018,.012,.01,1);b.inputs['Roughness'].default_value=.42
    blk=bpy.data.materials.new('BenchWood');blk.use_nodes=True;b=blk.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(.012,.009,.008,1);b.inputs['Roughness'].default_value=.3
    parts=[]
    def box(sz,loc,mat,bev):
        bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.scale=sz;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
        m=o.modifiers.new('b','BEVEL');m.width=bev;m.segments=4;bpy.ops.object.modifier_apply(modifier='b');bpy.ops.object.shade_smooth();o.data.materials.append(mat);parts.append(o)
    cx=-1.62
    box((.36,.76,.075),(cx,0,.47),lea,.03);box((.33,.72,.05),(cx,0,.415),blk,.006)
    for sx in(-1,1):
        for sy in(-1,1):box((.045,.045,.40),(cx+sx*.135,sy*.325,.2),blk,.008)
    bpy.context.view_layer.update();keep.append(group('Bench',parts,(0,0,0)))
    finish(keep,'piano')

if 'drums' in sys.argv:
    load('M33.glb');small(1024);O=bpy.data.objects
    def desc(n):return [o for o in O[n].children_recursive if o.type=='MESH']+([O[n]] if O[n].type=='MESH' else [])
    used=set();keep=[]
    def g(name,objs,piv,**k):
        used.update(objs);keep.append(group(name,objs,piv,**k));return keep[-1]
    g('KickHead',[O['BassDrum_ResoHead']],(0,-.176,.24))
    g('KickBeater',[O['BassPedal_BeaterHead'],O['BassPedal_BeaterShaft']],(0,.236,.145))
    g('KickPedal',[O['BassPedal_Footboard']],(0,.467,.012))
    g('SnareHead',[O['Snare_BatterHead']],(.36,.414,.642));g('TomHead',[O['RackTom_BatterHead']],(.14,-.02,.758))
    g('RideCymbal',desc('Ride_CymbalPivot'),O['Ride_CymbalPivot'].matrix_world.translation)
    g('HiHatTop',desc('HiHat_TopCymbal_Assembly'),O['HiHat_TopCymbal_Assembly'].matrix_world.translation)
    g('HiHatPedal',[O['HiHat_Footboard']],(.437,.445,.012))
    # 鼓棒：原點在握把，沿本地 +Z；預設是準備姿勢
    def stick(name,o,grip,aim):
        P=np.array([o.matrix_world@v.co for v in o.data.vertices]);cen=P.mean(0);d=np.linalg.svd(P-cen,full_matrices=False)[2][0];t=(P-cen)@d
        if abs(t.max())<abs(t.min()):pass
        r=np.linalg.norm(P-cen-np.outer(t,d),axis=1);L=t.max()-t.min()
        thin=lambda s:r[(t-t.min())/L>.72].max() if s>0 else r[(t-t.min())/L<.28].max()
        if thin(1)>thin(-1):d=-d;t=-t
        butt=cen+d*t.min();print(name,'len',L)
        q=V(d).to_track_quat('Z','Y').to_matrix().to_4x4();loc=(M.Matrix.Translation(V(butt))@q).inverted()
        used.add(o);me=o.data.copy();me.transform(loc@o.matrix_world)
        n=O.new('G_'+name,me);bpy.context.scene.collection.objects.link(n)
        n.matrix_world=M.Matrix.Translation(V(grip))@(V(aim)-V(grip)).to_track_quat('Z','Y').to_matrix().to_4x4();keep.append(n)
    stick('LeftStick',O['Drumstick_7A_2'],(.47,.72,.80),(.38,.42,.70));stick('RightStick',O['Drumstick_7A_1'],(-.10,.55,1.06),(-.27,.22,1.05))
    for n,p in(('LeftElbow',(.40,.95,.92)),('RightElbow',(-.16,.88,1.0)),('SnareStrike',(.35,.43,.655)),('TomStrike',(.15,.02,.775)),('HiHatStrike',(.56,.36,.895)),('RideStrike',(-.27,.16,1.01))):g(n,[],p)
    skip=[o for o in meshes() if o.name.startswith(('Brush','JazzBrush'))]
    g('KitStatic',[o for o in meshes() if o not in used and o not in skip and not o.name.startswith('G_')],(0,0,0))
    finish(keep,'drums')

if 'bass' in sys.argv:
    load('M34.glb');small(1024);O=bpy.data.objects;keep=[]
    S=[O[n] for n in('String_E','String_A','String_D','String_G')]
    for i,o in enumerate(S):keep.append(group(f'BassString{i}',[o],(0,-.2,1.2)))
    # 立架
    mt=bpy.data.materials.new('StandBlack');mt.use_nodes=True;b=mt.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(.02,.02,.022,1);b.inputs['Metallic'].default_value=.6;b.inputs['Roughness'].default_value=.4
    parts=[]
    def tube(a,b,r=.011):
        a,b=V(a),V(b);bpy.ops.mesh.primitive_cylinder_add(vertices=14,radius=r,depth=(b-a).length,location=(a+b)/2);o=bpy.context.object;o.rotation_euler=(b-a).to_track_quat('Z','Y').to_euler();bpy.ops.object.shade_smooth();o.data.materials.append(mt);parts.append(o)
    for s in(-1,1):
        tube((0,.2,.30),(s*.33,.30,.012));tube((0,.2,.30),(s*.24,.17,.21));tube((s*.24,.17,.21),(s*.24,-.13,.20),.016);tube((s*.24,-.13,.20),(s*.24,-.135,.25),.016);tube((0,.2,.95),(s*.17,.155,.98));tube((s*.17,.155,.98),(s*.175,.05,1.0),.016)
    tube((0,.2,.28),(0,.2,.97),.014);tube((0,.2,.30),(0,-.22,.012))
    bpy.context.view_layer.update()
    keep.append(group('BassBody',[o for o in meshes() if o not in S and not o.name.startswith(('Bow_','G_'))],(0,0,0)))
    finish(keep,'bass')

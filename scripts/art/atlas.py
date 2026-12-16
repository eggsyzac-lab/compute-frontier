def bake(kinds,layer):
    global V,F,M
    for turn in [0,1,2,3]:
        if layer=="traffic" and turn!=0:continue
        if os.getenv('TURN') and str(turn)!=os.getenv('TURN'):continue
        meshes=[]
        for i,k in enumerate(kinds):
            V=[];F=[];M=[];k()
            me=bpy.data.meshes.new('Tile')
            me.from_pydata(V,[],F)
            for m in mats:me.materials.append(m)
            me.polygons.foreach_set('material_index',M)
            ob=bpy.data.objects.new('Tile',me)
            scene.collection.objects.link(ob)
            meshes.append(ob)
            bevel=ob.modifiers.new('Machined edge','BEVEL')
            bevel.width=.0032
            bevel.segments=1
            bevel.use_clamp_overlap=True
            ob.rotation_euler.z=-turn*pi/2
            sx=(i%4-1.5)*pitch
            sy=(i//4-1)*pitch
            ob.location=((sx+2*sy)/sqrt(2),(sx-2*sy)/sqrt(2),0)
        scene.render.filepath=str(out/f'{layer}-{turn}.png')
        bpy.ops.render.render(write_still=True)
        for ob in meshes:
            me=ob.data;bpy.data.objects.remove(ob,do_unlink=True)
            bpy.data.meshes.remove(me)
room=[rack,lambda:machinery(0),lambda:machinery(1),immersion,
    lambda:rack(amber,True),lambda:machinery(2),lambda:machinery(3),lab,
    gate,lambda:rack(blue),lambda:rack(aubergine),bridge]

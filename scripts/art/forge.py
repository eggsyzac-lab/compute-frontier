"""Offline original modular kit. Run via scripts/art/bake.sh with Blender 4.3+.
Y points down on the plan. Every object is constructed here from dimensioned
primitives. One isometric tile equals one metre in the authoring scene.
"""
from pathlib import Path
import math, os, sys, time, bpy
from math import pi, cos, sin, sqrt
from mathutils import Quaternion, Vector

out = Path(sys.argv[sys.argv.index('--')+1])
out.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = int(os.getenv('SAMPLES','30'))
scene.cycles.seed = 291
scene.cycles.max_bounces = 2
scene.cycles.use_denoising = False
scene.cycles.use_adaptive_sampling = True
scene.cycles.adaptive_threshold = .12
scene.render.film_transparent = True
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
scene.world = bpy.data.worlds.new('Overcast')
scene.world.use_nodes=True
bg=scene.world.node_tree.nodes.get('Background')
bg.inputs[0].default_value=(.53,.71,1.0,1)
bg.inputs[1].default_value=.76
cam=bpy.data.objects.new('Orthographic',bpy.data.cameras.new('Camera'))
scene.collection.objects.link(cam)
scene.camera=cam
cam.data.type='ORTHO'
cam.location=(9,-9,9*sqrt(2/3))
cam.rotation_euler=(-cam.location).to_track_quat('-Z','Y').to_euler()
cam.location.z+=(326-216)/256/sqrt(.75)
pitch=432/256
cam.data.ortho_scale=pitch*4
scene.render.resolution_x=1728
scene.render.resolution_y=1296
scene.render.resolution_percentage=100
def sun(n,loc,e,col,angle):
    ob=bpy.data.objects.new(n,bpy.data.lights.new(n,'SUN'))
    scene.collection.objects.link(ob)
    ob.data.color=col;ob.data.energy=e;ob.data.angle=angle
    ob.location=loc
    ob.rotation_euler=(-ob.location).to_track_quat('-Z','Y').to_euler()
sun('Warm key',(-3,-4,6),4.2,(1,.86,.7),.26)
sun('Rim',(1,4,2),1.7,(.6,.86,1),.46)

mats=[]
def mat(name,c,metal=.1,rough=.5,emit=0):
    m=bpy.data.materials.new(name);m.use_nodes=True
    f=lambda x: int(c[x:x+2],16)/255
    rgba=tuple(f(i)**2.2 for i in range(0,6,2))+(1,)
    p=m.node_tree.nodes.get('Principled BSDF')
    for k,v in [('Base Color',rgba),('Metallic',metal),('Roughness',rough),('Emission Color',rgba),('Emission Strength',emit)]:
        p.inputs[k].default_value=v
    mats.append(m);return len(mats)-1
char=mat('Powder coated ink','142035',.4,.37)
steel=mat('Extruded steel','607893',.66,.29)
al=mat('Aluminium','b1bdcb',.55,.3)
silver=mat('Brushed aluminium','dae3e6',.47,.32)
white=mat('Ceramic','f3f4e8')
black=mat('Rubber','060e18',.03,.58)
glass=mat('Tempered blue glass','10405b',.52,.16)
glass2=mat('Insulated glass','286684',.61,.24)
cyan=mat('Coolant','0c98ae',.5,.22)
mint=mat('Sensor','35fbcc',.04,.21,2.1)
blue=mat('Fibre','078fe7',.24,.3)
amber=mat('Cast amber','f3a338',.22,.38)
safety=mat('Safety orange','e8642f',.2,.4)
warm=mat('Beacon','ff9d42',0,.25,2.9)
light=mat('Neutral lamp','bbf8ff',.03,.34,2.3)
concrete=mat('Light concrete','a8a496',0,.73)
red=mat('Intake','cb3d30',.22,.4)
panel=mat('Photovoltaic','182d60',.55,.18)
verdant=mat('Bio-panel','57a889',.16,.6)
aubergine=mat('Experimental','5c467c',.43,.33)
rubber=mat('Dark rubber','273342',.04,.61)

# Draw all parts for one tile in a single mesh and assign materials by polygon.
def solid(m,verts,fs,x,y,z,a=0):
    b=len(V)
    for dx,dy,dz in verts:
        u=x+dx*cos(a)-dy*sin(a)
        v=y+dy*cos(a)+dx*sin(a)
        V.append((u,-v,z+dz))
    for face in fs:
        F.append(tuple(b+i for i in face))
        M.append(m)

def box(m,x,y,z,w,d,h,a=0):
    verts=[(xx*w/2,yy*d/2,zz*h) for zz in [0,1] for xx,yy in [(-1,1),(1,1),(1,-1),(-1,-1)]]
    solid(m,verts,[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],x,y,z,a)

def cyl(m,x,y,z,r,h,r2=None,n=20):
    if r2 is None:r2=r
    vs=[(cos(i*2*pi/n)*rr,-sin(i*2*pi/n)*rr,hh) for rr,hh in [(r,0),(r2,h)] for i in range(n)]
    fs=[list(reversed(range(n))),list(range(n,2*n))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]
    solid(m,vs,fs,x,y,z)
def rod(m,x,y,z,u,v,t,r=.01,n=8):
    D=Vector((u-x,y-v,t-z))
    Q=D.to_track_quat('Z','Y')
    vs=[]
    for o in (Vector((0,0,0)),D):
        for i in range(n):
            P=o+Q@Vector((cos(i*2*pi/n)*r,sin(i*2*pi/n)*r,0))
            vs.append((P.x,-P.y,P.z))
    fs=[list(reversed(range(n))),list(range(n,2*n))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]
    solid(m,vs,fs,x,y,z)
def tubes(m,*points,r=.012):
    for a,b in zip(points,points[1:]):rod(m,*a,*b,r=r)

def fan(x,y,z,r):
    for dz,k,m in [(0,1.12,al),(.012,.99,rubber),(.021,.94,black)]:cyl(m,x,y,z+dz,r*k,.012,n=28)
    for i in range(9):
        a=i*2*pi/9
        box(steel,x+cos(a)*r*.54,y+sin(a)*r*.54,z+.035,.6*r,.2*r,.01,a+.45)
    cyl(al,x,y,z+.035,r*.21,.021)
    for i in range(4):
        a=i*pi/4
        rod(char,x-r*cos(a),y-r*sin(a),z+.06,x+r*cos(a),y+r*sin(a),z+.06,.004)
def vent(x,y,z,w,d,n=7):
    box(rubber,x,y,z,w,d,.017)
    for i in range(n):box(steel,x,y+d*((i+.5)/n-.5),z+.017,w,d/n*.38,.009)
def stripe(x,y,z,l,d=.03):
    for i in range(8):
        box(amber if i%2==0 else black,x+(i-3.5)*l/8,y,z,l/8,d,.01,.22)
def casing(w,d,h,body=white):
    box(char,0,0,.004,w,d,.052)
    box(steel,0,0,.056,w-.03,d-.03,.035)
    box(body,0,0,.091,w,d,h-.12)
    box(al,0,0,h-.029,w+.009,d+.009,.029)
def rack(m=cyan,network=False):
    casing(.54,.72,.91,char)
    for sign in (-1,1):
        y=sign*.363
        box(black,0,y,.069,.46,.02,.8)
        for i in range(13):
            z=.085+.058*i
            box(steel if i%4==1 else rubber,0,y*1.035,z,.43,.025,.047)
            if sign>0:
                box(black,-.02,y*1.08,z+.012,.28,.015,.023)
                for j in range(5):
                    box(mint if j==i%4 else al,.025-.034*j,y*1.106,z+.015,.018,.009,.014)
                box(light if i in [0,9] else mint,.157,y*1.087,z+.012,.047,.01,.022)
                if network:
                    for j in (-1,1):
                        tubes(blue if i%2 else amber,(j*.14,.396,z+.016),(j*.14,.437,z+.009),(j*.25,.427,z-.014),(j*.263,.34,z-.012),r=.006)
            elif i%2==0:
                for j in (-1,1):
                    tubes(m,(j*.14,-.397,z),(j*.2,-.44,z-.009),(j*.23,-.434,z-.044),(j*.26,-.31,z-.063),r=.012)
        for j in (-1,1):
            box(m,j*.24,y,.055,.035,.029,.835)
            box(steel,j*.273,0,.084,.012,.65,.77)
            box(rubber,j*.281,0,.1,.008,.59,.73)
            box(char,j*.288,-.1,.62,.008,.25,.12)
            for i in range(6):
                box(steel,j*.29,0,.15+i*.034,.01,.47,.009)
        box(black,0,y,.825,.33,.012,.055)
        box(silver,0,y*1.038,.837,.2,.013,.03)
    if network:
        vent(0,0,.91,.37,.54)
    else:
        for y in [-.16,.16]:fan(0,y,.911,.135)
    for j in (-1,1):box(m,.25*j,0,.91,.024,.68,.017)
def machinery(mode):
    color=[cyan,blue,amber,safety,verdant,aubergine][mode]
    h=[.41,.69,.51,.68,.5,.51][mode]
    casing(.76,.7,h,silver)
    for i in (-1,1):
        side=i*.353
        box(color,0,side,h-.102,.759,.011,.053)
        for j in range(9):box(steel,i*.382,-.19+j*.047,.118,.014,.013,h-.259)
        box(black,.201,side*1.02,h-.19,.174,.014,.08)
        box(mint,.208,side*1.045,h-.179,.096,.007,.041)
        if mode==0:
            for j in range(5):box(char,-.135,side*1.016,.121+j*.029,.375,.014,.014)
        else:
            for j in range(3):
                box(al,-.231+.093*j,side,.12,.076,.019,h-.251)
                box(steel,-.231+.093*j,side*1.04,.16,.036,.012,.025)
    if mode==0:
        fan(0,0,h,.279)
    elif mode==1:
        for j in (-1,1):
            fan(0,j*.162,h,.123)
            tubes(cyan if j==1 else red,(.213*j,.236,h),(.213*j,.236,h+.08),(.213*j,-.32,h+.08),(.213*j,-.412,h+.012),(.213*j,-.412,.13),(.213*j,-.48,.089),r=.031)
    elif mode==2:
        for y in (-.19,0,.19):
            vent(.089,y,h,.43,.143,6)
            cyl(black,-.241,y,h,.057,.028)
            cyl(warm,-.241,y,h+.028,.022,.012)
    elif mode==3:
        for i in (-1,1):
            vent(i*.19,0,h,.203,.59)
            box(white,i*.19,.364,.22,.164,.013,.12)
            box(safety,i*.19,.377,.25,.044,.01,.053,.3)
    else:
        box(black,0,0,h,.68,.56,.05)
        for i in range(7):
            box(al,0,.236-i*.079,h+.045,.55,.059,.031)
            box(color,.225,.236-i*.079,h+.074,.045,.062,.012)
def immersion():
    casing(.86,.69,.315,steel)
    box(cyan,0,0,.31,.79,.58,.011)
    box(glass,0,0,.32,.76,.55,.027)
    for x in (-1,1):
        for y in (-1,1):box(white,.392*x,.273*y,.071,.062,.12,.279)
        box(cyan,0,x*.35,.12,.71,.018,.093)
        for j in range(3):box(rubber,-.18+j*.177,x*.362,.149,.092,.015,.021)
        cyl(steel,x*.41,0,.02,.03,.32)
    for i in range(12):
        x=-.324+i*.059
        box(black,x,0,.336,.029,.48,.029)
        box(mint if i%3 else light,x,.136,.36,.023,.075,.011)
        box(steel,x,-.137,.36,.017,.096,.009)
    for y in (-.299,.299):rod(silver,-.373,y,.376,.373,y,.376,.017)
def lab():
    casing(.78,.65,.22)
    cyl(al,0,0,.219,.305,.049)
    cyl(glass,0,0,.268,.228,.39)
    cyl(cyan,0,0,.658,.248,.048)
    cyl(silver,0,0,.708,.233,.046)
    cyl(char,0,0,.754,.182,.029)
    cyl(light,0,0,.783,.102,.016)
    for i in range(8):
        a=i*pi/4
        cyl(white,.238*cos(a),.238*sin(a),.24,.016,.455)
    for z in [.314,.516,.626]:cyl(mint,0,0,z,.234,.014)
    box(char,.186,.299,.196,.26,.107,.184)
    box(mint,.186,.356,.219,.212,.007,.121)
def gate():
    for i in (-1,1):
        box(steel,i*.387,0,0,.136,.331,.18)
        box(white,i*.387,0,.18,.111,.25,.448)
        for y in (-.135,.135):box(mint,.387*i,y,.18,.044,.025,.347)
    box(steel,0,0,.627,.96,.248,.077)
    box(black,0,0,.704,.893,.209,.019)
    for j in (-1,1):box(mint,0,.13*j,.654,.39,.012,.017)
    stripe(0,-.267,.002,.65)
    stripe(0,.267,.002,.65)
def bridge():
    for x in (-1,1):
        box(steel,x*.34,0,0,.074,.11,.781)
        box(amber,x*.34,0,.16,.086,.12,.15)
    for i in range(5):
        rod(blue if i%2 else cyan,-.49,-.114+i*.053,.746,.49,-.114+i*.053,.746,.02)
    for i in range(7):box(steel,-.45+i*.15,0,.76,.029,.302,.023)

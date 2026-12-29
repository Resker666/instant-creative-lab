"""A miniature lighthouse in metres. No dependencies beyond the Python standard library."""
from pathlib import Path
from math import sin,cos,pi,tau,sqrt,atan2
from random import Random
import base64, struct, json, zlib

HERE=Path(__file__).resolve().parent
SEED=208
# Tower proportions. Coordinates in this file are Z-up. OBJ uses Y-up.
FOOT=2.65
TX,TY=-1.34,.42
R_BASE,R_TOP,HEIGHT=1.08,.685,5.74
COLORS=dict(
 chalk='fff1d5', shell='e8dcca', trim='ffe9b8', stone='bcb2a1', red='cf4938', vermilion='ee6442', wine='8d3934',
 copper='af6250', brass='efb35d', bronze='98633a', gold='ffd375', night='223040', iron='334657',
 blue='365e6b', ocean='367a80', glass='294552', pale='9fced0', ember='ffc274', lamp='fff2b1', bead='ffd768',
 tile='b84f38', ridge='e9754d', wood='915439', plank='c98753', rail='e0b37c', sand='d8b978',
 rock='414960', shale='505c6d', basalt='34384b', flint='686a75', ash='858082', soil='624f44',
 grass='7f914b', herb='a2a753', fern='477450', moss='677f49', spruce='2a5852', needle='326a59',
 deep='214552', foam='bedbd1', water='205571', dune='beae70', darkred='762d27')
PARTS=[]
GROUP='Tower'
rng=Random(SEED)
def add(a,b):return tuple(i+j for i,j in zip(a,b))
def sub(a,b):return tuple(i-j for i,j in zip(a,b))
def mul(a,t):return tuple(i*t for i in a)
def dot(a,b):return sum(i*j for i,j in zip(a,b))
def cross(a,b):return (a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def unit(v):return mul(v,1/sqrt(dot(v,v)))
def xyz(a,r,z):return (r*cos(a),r*sin(a),z)
def rot(point,angle):
    x,y,z=point
    return (cos(angle)*x-sin(angle)*y,sin(angle)*x+cos(angle)*y,z)
def moved(p,off,a=0):return add(p,rot(off,a))
def mesh(mat,verts,faces):
    assert mat in COLORS
    PARTS.append((GROUP,mat,verts,faces))
def stack(mat,rings):
    n=len(rings[0])
    assert all(len(r)==n for r in rings)
    v=[p for ring in rings for p in ring]
    faces=[tuple(reversed(range(n)))]
    for j in range(len(rings)-1):
        for i in range(n):
            a,b=j*n+i,j*n+(i+1)%n
            faces.append((a,b,b+n,a+n))
    faces.append(tuple(range(len(v)-n,len(v))))
    mesh(mat,v,faces)
def tube(a,b,r,mat,n=10,top=None):
    axis=unit(sub(b,a))
    x=unit(cross((0,1,0) if abs(axis[2])>.95 else (0,0,1),axis))
    y=cross(axis,x)
    def ring(p,rad):
        return [add(p,add(mul(x,rad*cos(tau*i/n)),mul(y,rad*sin(tau*i/n)))) for i in range(n)]
    stack(mat,[ring(a,r),ring(b,r if top is None else top)])
def cyl(p,z,h,r,mat,n=20,rt=None):
    tube(add(p,(0,0,z)),add(p,(0,0,z+h)),r,mat,n,rt)
def box(p,size,mat,a=0,tilt=0):
    x,y,z=mul(size,.5)
    def point(u,v,w):
        return moved(p,(u,v*cos(tilt)-w*sin(tilt),w*cos(tilt)+v*sin(tilt)),a)
    stack(mat,[[point(u,v,w) for u,v in [(-x,-y),(x,-y),(x,y),(-x,y)]] for w in (-z,z)])
def ball(p,scale,mat,n=10):
    stack(mat,[[add(p,(scale[0]*cos(v)*cos(tau*i/n),scale[1]*cos(v)*sin(tau*i/n),scale[2]*sin(v))) for i in range(n)] for v in (-1.36,-.67,0,.67,1.36)])
def ring(p,r,bar,mat,n=24):
    pts=[add(p,xyz(tau*i/n,r,0)) for i in range(n)]
    for a,b in zip(pts,pts[1:]+pts[:1]):tube(a,b,bar,mat,6)
def rect_window(p,a,w,h,lit=True,shutter=True):
    def block(off,size,m):box(moved(p,off,a),size,m,a)
    block((0,0,0),(w+.10,.078,h+.105),'shell')
    block((0,-.05,0),(w,.065,h),'night')
    block((0,-.092,0),(w-.066,.035,h-.068),'ember' if lit else 'glass')
    block((0,-.121,0),(.032,.035,h),'iron')
    block((0,-.121,h*.09),(w,.035,.033),'iron')
    block((0,-.072,-h*.5-.046),(w+.19,.24,.065),'stone')
    if shutter:
        for side in (-1,1):
            block((side*(w*.68+.055),-.062,0),(w*.33,.065,h+.025),'ocean')
def tower():
    global GROUP
    P=(TX,TY,FOOT); H=HEIGHT
    def drum(z,h,r,m,rt=None,n=32):cyl(P,z,h,r,m,n,rt)
    def at(a,r,z):return add(P,xyz(a,r,z))
    def rad(z):return R_BASE+(R_TOP-R_BASE)*z/H
    GROUP='01 Masonry'
    drum(0,.18,1.34,'shale');drum(.18,.19,1.24,'stone',1.18)
    drum(.37,.12,1.17,'shell');drum(.48,.08,1.13,'chalk')
    for lo,hi,m in [(.55,1.86,'chalk'),(1.86,2.72,'red'),(2.72,4.02,'chalk'),(4.02,4.91,'red'),(4.91,H,'chalk')]:
        drum(lo,hi-lo,rad(lo),m,rad(hi))
    for z in [1.82,2.72,3.97,4.91]:drum(z,.045,rad(z)+.018,'shell')
    GROUP='02 Openings'
    a=.34
    for z,w,h,r,m in [(.986,.84,1.29,1.013,'stone'),(.976,.685,1.23,1.066,'iron'),(.967,.54,1.17,1.11,'blue')]:
        box(moved(P,(0,-r,z),a),(w,.175,h),m,a)
    for j in range(5):box(moved(P,((j-2)*.101,-1.204,.969),a),(.079,.018,1.09),'ocean',a)
    box(moved(P,(0,-1.097,1.68),a),(1.04,.47,.119),'wine',a)
    box(moved(P,(0,-1.15,1.755),a),(.93,.42,.055),'red',a)
    ball(moved(P,(.17,-1.24,1),a),(.044,.047,.045),'brass')
    for i in range(3):box(moved(P,(0,-1.23-.16*i,.306-.115*i),a),(1+.08*i,.35,.142),'stone',a)
    for j in range(4):
        for z in (1.08,3.34,5.31):
            if z==1.08 and j==0:continue
            t=a+pi*j/2
            rect_window(moved(P,(0,-rad(z)-.015,z),t),t,.3,.42 if z>5 else .565,True,False)
    GROUP='03 Gallery'
    for i in range(12):
        t=i*tau/12
        tube(at(t,.665,H-.49),at(t,1.061,H-.025),.055,'iron',8)
    drum(H-.13,.14,.81,'shell',1.105);drum(H,.11,1.20,'night');drum(H+.11,.072,1.24,'red')
    for i in range(18):
        t=i*tau/18;tube(at(t,1.13,H+.178),at(t,1.13,H+.752),.024,'night',6)
    for z,r,m in [(.43,.018,'iron'),(.73,.035,'night')]:ring(add(P,(0,0,H+z)),1.13,r,m,18)
    GROUP='04 Lantern'
    drum(H+.182,.394,.706,'vermilion',.669,16)
    drum(H+.566,.089,.765,'night',n=16);drum(H+.648,.051,.684,'brass')
    for i in range(10):
        t=i*tau/10;tube(at(t,.627,H+.689),at(t,.627,H+1.655),.036,'iron',8)
    drum(H+.692,.958,.355,'lamp',n=24)
    for i in range(9):drum(H+.725+i*.105,.024,.405,'bead',n=20)
    drum(H+1.628,.096,.732,'night');drum(H+1.714,.081,.88,'wine')
    drum(H+1.793,.554,.828,'red',.112,16)
    for i in range(8):
        t=i*tau/8;tube(at(t,.834,H+1.80),at(t,.108,H+2.36),.018,'copper',6)
    drum(H+2.34,.121,.12,'night');drum(H+2.42,.419,.032,'iron',n=8)
    ball(add(P,(0,0,H+2.62)),(.121,.121,.121),'brass')
    drum(H+2.82,.047,.04,'gold')
def rock(x,y,z,r,h,m):
    n=rng.randrange(5,9);a=rng.random()
    base=[(a+tau*i/n,r*rng.uniform(.78,1.12)) for i in range(n)]
    p=(x,y,z); skew=rng.uniform(-.3,.3)*r
    stack(m,[[add(p,add(xyz(t,rr*f,h*(offset+rng.uniform(-.045,.045))),(skew*offset,0,0))) for t,rr in base]
             for offset,f in [(-.48,.86),(.21,1),(.49,.66)]])
def pine(x,y,z,h):
    p=(x,y,z)
    cyl(p,0,.7*h,.052*h,'wood',7,.018*h)
    for j,m in enumerate(['deep','spruce','needle']):
        cyl(p,h*(.14+.202*j),(.476-.018*j)*h,(.239-.04*j)*h,m,8,.012*h)
def land():
    global GROUP
    GROUP='05 Island'
    pts=[(tau*j/39,rng.uniform(.95,1.045)) for j in range(39)]
    def shelf(z,s,t,m):
        stack(m,[[(5.62*r*f*cos(a),.25+3.17*r*f*sin(a),h) for a,r in pts] for f,h in [(s,z[0]),(t,z[1])]])
    shelf((-.32,2.44),1.15,.97,'rock');shelf((2.41,2.59),1,.987,'soil');shelf((2.57,FOOT),1.01,.97,'grass')
    rocks=['shale','basalt','rock','flint','rock']
    for i in range(45):
        a=tau*(i+rng.uniform(-.3,.3))/45
        x=5.53*cos(a);y=.25+3.15*sin(a)
        h=rng.uniform(1.3,2.76)
        if 2.28<x<4.8 and y<-1.35:h*=.42
        rock(x,y,h*.43,rng.uniform(.5,1.07),h,rng.choice(rocks))
        for j in range(2):
            f=rng.uniform(1.10,1.33)
            bx,by=f*x+rng.uniform(-.5,.5),f*y+rng.uniform(-.5,.5)
            br,bh=rng.uniform(.35,1.04),rng.uniform(.52,1.75)
            if 2.33<bx<4.66 and by<-.8:br*=.6;bh*=.58
            rock(bx,by,.28,br,bh,rng.choice(rocks))
    for i in range(75):
        a=rng.random()*tau
        x,y=5.28*cos(a),.25+2.98*sin(a)
        if (x>2.8 and y<-.9) or (-.85<x<.84 and y<0):continue
        r=rng.uniform(.16,.41)
        rock(x,y,2.61,r,rng.uniform(.14,.52),rng.choice(['herb','fern','moss','grass','moss']))
    GROUP='06 Pines'
    for x,y,h in [(-4.6,.34,1.52),(-4.02,1.06,2.28),(-3.45,1.75,1.7),(-3.6,-.24,1.29),(-3.13,.46,1.98),
                  (-2.2,2.43,2.25),(-1.5,2.61,1.49),(-.25,2.83,1.88),(.45,2.46,1.16),(1.82,2.51,2.26),
                  (2.74,1.87,2.15),(3.43,1.36,1.66),(4.4,1.04,2.04),(4.83,.56,1.1),(4.39,-.2,1.38)]:
        pine(x,y,2.59,h)
    for i in range(165):
        x,y=rng.uniform(-5.1,5.1),rng.uniform(-2.75,2.7)
        if (x/5.2)**2+(y/2.8)**2>.93 or (x>-.6 and y<1.4 and x<4): continue
        if abs(x-TX)<1.35 and abs(y-TY)<1.35:continue
        cyl((x,y,FOOT),-.02,rng.uniform(.065,.24),rng.uniform(.041,.082),rng.choice(['herb','dune','moss']),5,.005)
def cottage():
    global GROUP
    GROUP='07 Keeper house'
    p=(1.623,.215,FOOT)
    def block(x,y,z,w,d,h,m,a=0):box(add(p,(x,y,z)),(w,d,h),m,0,a)
    block(0,0,.105,2.78,1.99,.21,'shale')
    block(0,0,.817,2.62,1.85,1.29,'chalk')
    for i in range(12):block(0,-.93,.26+.1*i,2.61,.042,.019,'shell')
    for side in (-1,1):
        block(side*1.268,-.945,.79,.072,.06,1.24,'trim')
        rect_window(add(p,(side*.808,-.956,.879)),0,.411,.625)
    block(0,-.939,.728,.635,.131,1.128,'shell')
    block(0,-1,.714,.526,.087,1.083,'ocean')
    block(0,-1.054,1.077,.397,.021,.235,'ember')
    for i in range(2):block(0,-1.06-i*.17,.164-.099*i,.766,.29,.12,'stone')
    # The triangular gables close the two ends under the roof.
    mesh('chalk', [add(p,(x,y,z)) for x in (-1.31,1.31) for y,z in [(-.925,1.435),(.925,1.435),(0,2.185)]],
         [(2,1,0),(3,4,5),(0,1,4,3),(1,2,5,4),(2,0,3,5)])
    for side in (-1,1):
        t=-side*atan2(.80,1.11)
        block(0,side*.56,1.805,3.05,1.425,.142,'tile',t)
        for j in range(19):
            block(-1.48+.164*j,side*.558,1.881,.044,1.425,.043,'ridge',t)
        block(0,side*1.12,1.385,3.09,.10,.133,'wine')
        rect_window(add(p,(1.32,side*.376,.865)),pi/2,.356,.502,True,False)
    block(0,0,2.24,3.118,.116,.145,'wine')
    block(.893,.207,2.256,.328,.345,1.163,'red')
    block(.893,.207,2.854,.419,.425,.102,'iron')
    block(.893,.207,2.936,.33,.377,.069,'stone')
    for x in (-1.491,1.491):
        block(x,-.559,1.809,.089,1.44,.16,'trim',-t)
        block(x,.559,1.809,.089,1.44,.16,'trim',t)

def dock():
    global GROUP
    GROUP='08 Jetty'
    # Garden, split rail fences and stairs to the pontoon.
    for i in range(13):
        x=-.55+i*.33
        box((x,-1.71-.14*sin(i*.5),2.655),(.29,.54,.06),rng.choice(['stone','sand','sand']),rng.uniform(-.12,.12))
    for x0,y0,n in [(-4.05,-1.42,4),(.18,-2.13,5)]:
        for i in range(n):
            x=x0+i*.52
            box((x,y0,2.887),(.082,.081,.48),'wood')
            if i:box((x-.26,y0,2.998),(.545,.071,.067),'rail')
    for i in range(15):
        z=2.641-i*.148
        y=-1.974-i*.2
        box((3.52,y,z),(.923,.263,.135),'plank' if i%2==0 else 'rail')
        if i%2==0:
            for x in (3.115,3.925):
                box((x,y,z+.178),(.066,.075,.842),'wood')
                if i:tube((x,y,z+.583),(x,y+.4,z+.879),.044,'rail',6)
    for x in (3.195,3.845):tube((x,-2.01,2.48),(x,-4.81,.389),.092,'wood',7)
    for i in range(23):box((.61+i*.214,-5.374,.472),(.203,1.13,.114),rng.choice(['rail','plank','plank']))
    for y in (-4.96,-5.805):
        box((2.97,y,.332),(5.03,.147,.19),'wood')
        for x in (.61,1.74,2.88,4.18,5.315):
            cyl((x,y,0),-.48,1.26,.094,'wood',9)
            cyl((x,y,0),.724,.063,.105,'trim',9)
    for x,y in [(5.276,-4.903),(.641,-4.916)]:
        p=(x,y,0)
        cyl(p,.46,1.32,.064,'night',8);cyl(p,1.753,.083,.167,'iron',8)
        cyl(p,1.824,.276,.117,'bead',8);cyl(p,2.101,.116,.183,'night',8,.045)
    GROUP='09 Launch'
    p=(1.96,-6.71,0);a=-.048
    def local(x,y,z):return moved(p,(x,y,z),a)
    def block(x,y,z,w,d,h,m):box(local(x,y,z),(w,d,h),m,a)
    hull=[(-1.41,0),(-.93,-.446),(-.53,-.52),(.89,-.479),(1.20,-.344),(1.2,.344),(.89,.479),(-.53,.52),(-.93,.446)]
    for z1,z2,f,g,m in [(-.176,.205,.73,.93,'night'),(.205,.455,.93,1,'red'),(.455,.526,1,1.025,'chalk')]:
        stack(m,[[local(x*scale,y*scale,z) for x,y in hull] for z,scale in ((z1,f),(z2,g))])
    block(.024,0,.638,1.84,.74,.209,'rail')
    block(.216,0,.963,1.05,.752,.561,'chalk')
    block(.213,-.391,1.048,.91,.034,.26,'glass')
    block(.213,.391,1.048,.91,.034,.26,'glass')
    for x in (-.115,.221,.556):block(x,-.41,1.06,.054,.038,.284,'trim')
    block(-.33,0,1.012,.052,.591,.275,'glass')
    block(.231,0,1.292,1.276,.924,.109,'vermilion')
    tube(local(-.49,0,.677),local(-.49,0,2.028),.027,'iron',7)
    block(-.765,0,1.864,.542,.024,.218,'vermilion')
    ball(local(-.49,0,2.036),(.06,.06,.06),'lamp',8)
    for x in (-.79,.92):ball(local(x,-.48,.492),(.087,.088,.195),'chalk',7)
    for i in (-1,1):tube(local(i,0,.54),(.663 if i==-1 else 3.893,-5.78,.72),.017,'sand',5)
def build():
    PARTS.clear();rng.seed(SEED)
    tower();land();cottage();dock()
    return PARTS
def triangles(part):
    group,mat,v,f=part
    for face in f:
        for i in range(1,len(face)-1):yield tuple(v[k] for k in (face[0],face[i],face[i+1]))
def volume(part):
    return sum(dot(a,cross(b,c)) for a,b,c in triangles(part))/6
def check(parts):
    for g,m,v,f in parts:
        edges=[(i,j) for face in f for i,j in zip(face,face[1:]+face[:1])]
        edge_set=set(edges)
        assert len(edges)==len(edge_set) and all((j,i) in edge_set for i,j in edges),(g,m)
        assert len(v)-len(edges)//2+len(f)==2
        assert volume((g,m,v,f))>1e-9,(g,m,v[:2])
    return dict(solids=len(parts),vertices=sum(len(p[2]) for p in parts),faces=sum(len(p[3]) for p in parts),
                triangles=sum(len(face)-2 for p in parts for face in p[3]))
def baseline():
    verts=[];faces=[]
    # Convert original OBJ from Y-up to Z-up. Match the height including the finial.
    for line in (HERE/'original.obj').read_text().splitlines():
        cells=line.split()
        if cells[0]=='v':
            x,y,z=map(float,cells[1:])
            verts.append(add((TX,TY,FOOT),mul((x,-z,y),(HEIGHT+2.867)/4)))
        if cells[0]=='f':faces.append(tuple(int(k)-1 for k in cells[1:]))
    return [('00 Original','chalk',verts,faces)]
def save_obj(parts):
    out=['# Beacon, metres, Y up. Origin at tower foot.','mtllib beacon.mtl']
    i=1;group=None
    for g,m,vs,fs in parts:
        if group!=g:out.append('o '+g.replace(' ','_'));group=g
        out.append('usemtl '+m)
        for x,y,z in vs:out.append(f'v {x-TX:.6f} {z-FOOT:.6f} {TY-y:.6f}')
        for face in fs:out.append('f '+' '.join(str(i+k) for k in face))
        i+=len(vs)
    (HERE/'beacon.obj').write_text('\n'.join(out)+'\n')
    text=''
    for m in sorted(set(p[1] for p in parts)):
        color=' '.join(f'{v/255:.5f}' for v in bytes.fromhex(COLORS[m]))
        text+=f'newmtl {m}\nKd {color}\n'
    (HERE/'beacon.mtl').write_text(text)
def export():
    parts=build()
    detailed=[p for p in parts if int(p[0][:2])<=4]
    other=parts[len(detailed):]
    raw=baseline()
    report={k:check(v) for k,v in [('original',raw),('tower',detailed),('island_and_boat',other),('scene',parts)]}
    save_obj(detailed)
    print(json.dumps(report,indent=2))
    (HERE/'mesh.json').write_text(json.dumps(report,indent=2)+'\n')
    if not (HERE/'viewer.in').exists():return
    data=bytearray()
    for pieces in (raw,detailed,other):
        for part in pieces:
            m=part[1]
            col=bytes.fromhex(COLORS[m])
            intensity={'lamp':255,'bead':200,'ember':120}.get(m,0)
            for tri in triangles(part):
                data.extend(struct.pack('<9h',*(round(x*2000) for p in tri for x in p)))
                data.extend(col+bytes([intensity]))
    payload=base64.b64encode(zlib.compress(data,9)).decode()
    html=(HERE/'viewer.in').read_text(encoding='utf-8').replace('__MESH__',payload).replace('__COUNTS__',json.dumps(report))
    (HERE/'beacon.html').write_text(html,encoding='utf-8')
if __name__=='__main__':export()

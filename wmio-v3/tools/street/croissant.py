"""The croissant on the third sign (the bakery's new website): modelled and rendered here, then cut out for the page.
    pip install bpy numpy pillow      then:   python tools/street/croissant.py        (about 6 minutes on two processor cores)"""
import numpy as np, bpy, sys, math, os
from PIL import Image
from mathutils import Vector
A=dict(a.split('=') for a in sys.argv[1:] if '=' in a); NS=int(A.get('ns',2800)); NT=int(A.get('nt',1300)); W=int(A.get('w',1500)); H=int(A.get('h',1160)); SPP=int(A.get('spp',72))
HERE=os.path.dirname(os.path.abspath(__file__)); RAW=os.path.join(HERE,'out','croissant.png'); PAGE=os.path.join(HERE,'..','..','assets','dough','croissant.webp')
rng=np.random.default_rng(7)
def sm(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def noise1(n,seed):                                                   # smooth value noise on a line
    r=np.random.default_rng(seed); v=r.random(4096)
    def f(x): i=np.floor(x).astype(int); t=x-i; t=t*t*(3-2*t); return v[i%4096]*(1-t)+v[(i+1)%4096]*t
    return f
def noise2(seed):
    r=np.random.default_rng(seed); v=r.random((256,256))
    def f(x,y): i=np.floor(x).astype(int); j=np.floor(y).astype(int); t=x-i; u=y-j; t=t*t*(3-2*t); u=u*u*(3-2*u); g=lambda a,b:v[a%256,b%256]; return (g(i,j)*(1-t)+g(i+1,j)*t)*(1-u)+(g(i,j+1)*(1-t)+g(i+1,j+1)*t)*u
    return f
n1,n2,n3,n4=noise2(1),noise2(2),noise2(3),noise2(4); fbm=lambda f,x,y,o=4:sum(f(x*2**k+17*k,y*2**k+31*k)/2**k for k in range(o))/sum(1/2**k for k in range(o))
s=np.linspace(-1,1,NS)[:,None]; th=np.linspace(0,2*np.pi,NT,endpoint=False)[None,:]            # along, and round it (th=pi/2 is the top)
S=np.repeat(s,NT,1); T=np.repeat(th,NS,0); cu,sv=np.cos(T),np.sin(T)
# the rolled bands: a wide one in the middle, lapping over the next ones out to the tips. Their edges run at a slant round the roll
edges=np.array([0,.15,.325,.495,.65,.79,.905,1.02]); side=np.sign(S)+(S==0)
wob=(fbm(n1,cu*1.3+9,sv*1.3+S*1.5+9,3)-.5)
u=np.abs(S+.03*cu+.015)+.085*(-cu)*(1-.45*np.abs(S))+.028*(sv-.5)+.06*wob
u=np.clip(u,0,1.015); i=np.clip(np.searchsorted(edges,u.ravel(),side='right').reshape(u.shape)-1,0,6); a=edges[i]; b=edges[i+1]; t=(u-a)/(b-a)      # t: 0 where it comes out from under its neighbour, 1 at its own free edge
size=np.array([1.0,.955,.85,.71,.555,.40,.25])[i]
puff=np.where(i==0,np.sqrt(np.clip(1-(t*.84)**5,0,1))*(1+.03*sm(0,.8,t)),(sm(-.04,.40,t)*.20+.80)*np.sqrt(np.clip(1-np.clip((t-.55)/.55,0,1)**3.*.40,0,1)))
r=size*puff; r=r*(1-.0*t)
# thin layers: fine lines running along each band's edge, stronger near the edge
warp=.045*(fbm(n2,T*2.2,S*6,3)-.5); q=t+warp; ln=noise1(0,5); lay=(ln(q*17+i*37)*.42+ln(q*39+i*91)*.33+ln(q*88+i*13)*.25)-.5; band=sm(.15,.9,t); fl=np.clip(ln(q*23+i*51+3*fbm(n4,T*1.4+i,S*3,2))-.70,0,1)*sm(.5,.62,fbm(n3,T*2.6+i*9,S*9+7,2))
crust=fbm(n3,T*5,S*26,4)-.5; blis=np.clip(fbm(n4,T*9,S*44,2)-.62,0,1)
r=r+size*(.066*lay*(.30+.70*band)+.024*crust+.045*blis+.10*fl)
r=r*(1-sm(.93,1.0,np.abs(S))*.75)
R0=.62; flat=np.where(sv<0,.72,1.0)
# the curve it's bent along
ang=S*1.50+.05*np.sin(3*S); bend=1.52; cx=bend*np.sin(ang)*1.12; cy=-bend*np.cos(ang)*1.0; nx=np.sin(ang); ny=-np.cos(ang)
rr=r*R0; X=cx+nx*rr*cu*1.05; Y=cy+ny*rr*cu*1.05; Z=rr*sv*flat*.98+size*0
lift=.62*R0*.72; Z=Z+lift*0+R0*.70*(1-.35*np.abs(S)**2); Z=np.maximum(Z,0.002+0*Z)
V=np.stack([X,Y,Z],-1).reshape(-1,3)
# colour: baked dark where it stands proud, pale gold where the layers opened up
top=np.clip(sv,0,1); proud=np.where(i==0,.62+.25*sm(.1,.7,t),sm(.08,.5,t)*(1-.75*sm(.74,.98,t)))
bake=.16+.62*proud*(.45+.55*top)+.55*(fbm(n1,T*1.6+40,S*7+40,4)-.5)+.42*lay*(.35+.65*band)+.25*crust+.5*blis
bake=bake+.16*np.abs(S)**4+.35*fl-.10*np.clip(-lay,0,1)*band; bake=np.clip(bake-(1-top)*.10,0,1)
stops=np.array([0,.18,.38,.58,.78,1.0]); cols=np.array([[.94,.72,.36],[.89,.56,.18],[.78,.375,.075],[.58,.21,.032],[.34,.095,.015],[.15,.038,.009]])
C=np.stack([np.interp(bake,stops,cols[:,k]) for k in range(3)]+[np.ones_like(bake)],-1).reshape(-1,4).astype('f')
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
ii=np.arange(NS-1)[:,None]; jj=np.arange(NT)[None,:]; j2=(jj+1)%NT; F=np.stack(np.broadcast_arrays(ii*NT+jj,ii*NT+j2,(ii+1)*NT+j2,(ii+1)*NT+jj),-1).reshape(-1,4)
m=bpy.data.meshes.new('c'); m.vertices.add(len(V)); m.vertices.foreach_set('co',V.astype('f').ravel()); m.loops.add(F.size); m.loops.foreach_set('vertex_index',F.astype('i').ravel()); m.polygons.add(len(F)); m.polygons.foreach_set('loop_start',np.arange(0,F.size,4,dtype='i')); m.update(calc_edges=True); m.validate()
at=m.color_attributes.new('col','FLOAT_COLOR','POINT'); at.data.foreach_set('color',C.ravel()); m.polygons.foreach_set('use_smooth',np.ones(len(F),bool))
ob=bpy.data.objects.new('c',m); sc.collection.objects.link(ob)
mt=bpy.data.materials.new('m'); mt.use_nodes=True; nt=mt.node_tree; B=nt.nodes['Principled BSDF']; ca=nt.nodes.new('ShaderNodeVertexColor'); ca.layer_name='col'; nt.links.new(ca.outputs[0],B.inputs['Base Color'])
B.inputs['Roughness'].default_value=.42; B.inputs['Coat Weight'].default_value=.35; B.inputs['Coat Roughness'].default_value=.22; B.inputs['Subsurface Weight'].default_value=.12; B.inputs['Subsurface Radius'].default_value=(.10,.045,.015); B.inputs['Subsurface Scale'].default_value=.5; m.materials.append(mt)
bpy.ops.mesh.primitive_plane_add(size=40); pl=bpy.context.object; pl.is_shadow_catcher=True
def light(loc,to,size,power,col=(1,1,1)):
    l=bpy.data.lights.new('l','AREA'); l.size=size; l.energy=power; l.color=col; o=bpy.data.objects.new('l',l); o.location=loc; o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); sc.collection.objects.link(o)
light((-3.6,3.4,4.4),(0,-.3,.3),3.2,470,(1,.955,.89)); light((4.5,-2.5,4.0),(0,-.3,.3),5,190,(.90,.95,1)); light((2.6,3.8,1.9),(0,-.3,.4),1.4,130,(1,.97,.92))
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.78,.88,1,1); w.node_tree.nodes['Background'].inputs[1].default_value=.60
cam=bpy.data.cameras.new('c'); cam.lens=70; co=bpy.data.objects.new('cam',cam); loc=[float(v) for v in A.get('cam','0,-4.6,9.9').split(',')]; tgt=[float(v) for v in A.get('to','.12,-.72,.2').split(',')]; co.location=loc; co.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); sc.collection.objects.link(co); sc.camera=co
sc.render.engine='CYCLES'; sc.cycles.samples=SPP; sc.cycles.use_denoising=True; sc.render.film_transparent=True; sc.render.resolution_x=W; sc.render.resolution_y=H; sc.view_settings.view_transform='AgX' if A.get('agx') else 'Standard'; sc.view_settings.look='None'; sc.view_settings.exposure=float(A.get('ev',0)); sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGBA'; sc.render.filepath=RAW; ob.rotation_euler=(0,0,math.radians(float(A.get('rot',-28))))
bpy.ops.render.render(write_still=True)
# the croissant as the page uses it: its shadow takes the colour of the paper it lies on, and fades out before the picture's edge
a=np.asarray(Image.open(RAW)).astype(float).copy(); H,W=a.shape[:2]; al=a[...,3:]/255; k=np.clip((al-.86)/.13,0,1); col=np.array([130,62,0.])
y,x=np.mgrid[0:H,0:W]; m=np.minimum(np.minimum(x,W-1-x)/(W*.10),np.minimum(y,H-1-y)/(H*.10)).clip(0,1); m=(m*m*(3-2*m))[...,None]
t=(a[...,:3]/255)**1.22; t=t*(1+.10*(t-.45)); g=t.mean(2,keepdims=True); t=(g+(t-g)*1.10).clip(0,1)*255      # a little deeper in the bake
rgb=t*k+col*(1-k); alpha=np.where(k<1,al*(k+(1-k)*.60*m),al)
o=np.concatenate([rgb,alpha*255],-1).clip(0,255).astype('uint8'); im=Image.fromarray(o); im.save(PAGE,quality=88,method=6,alpha_quality=90); print('croissant.webp',im.size)

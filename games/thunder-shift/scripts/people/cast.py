"""The people of Thunder Shift: face, hair, clothes. Units: decimetres, standing with the arms a little out, facing +z."""
import os,sys,ctypes,numpy as np;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));from body import *;from stance import solve,POSE,STAND
AO=ctypes.CDLL(os.path.join(os.path.dirname(os.path.abspath(__file__)),'ao.so'));RD=ctypes.CDLL(os.path.join(os.path.dirname(os.path.abspath(__file__)),'rend.so'));fp=lambda a:np.ascontiguousarray(a,np.float32).ctypes.data_as(ctypes.POINTER(ctypes.c_float));ip=lambda a:np.ascontiguousarray(a,np.int32).ctypes.data_as(ctypes.POINTER(ctypes.c_int))
SKIN,HAIR,CLOTH,LEATHER,EYE,GLOSS,RUBBER=4.3,4.2,4.1,4.15,4.35,4.4,4.05
rgb=lambda h:np.array([(h>>16&255)/255,(h>>8&255)/255,(h&255)/255])
unit=lambda a:a/np.maximum(1e-9,np.linalg.norm(a,axis=-1,keepdims=True))
class M:
    """corners: place, bones, colour, material, and if known the direction they face"""
    def __init__(s,p,w,f,c,m,n=None): s.p,s.w,s.f=np.asarray(p,float),w,np.asarray(f,int).reshape(-1,3);k=len(s.p);s.c=np.broadcast_to(np.asarray(c,float),(k,3)).copy();s.m=np.broadcast_to(m,(k,)).copy().astype(float);s.n=n
    def copy(s): return M(s.p.copy(),s.w.copy(),s.f.copy(),s.c.copy(),s.m.copy(),None if s.n is None else s.n.copy())
    def tidy(s):
        u,i=np.unique(s.f,return_inverse=True);s.p,s.w,s.c,s.m=s.p[u],s.w[u],s.c[u],s.m[u];s.n=None if s.n is None else s.n[u];s.f=i.reshape(-1,3)
        for k in ('q','src'):
            if hasattr(s,k): setattr(s,k,getattr(s,k)[u])
        return s
def tris(f): return np.concatenate([f[:,[0,1,2]],f[:,[0,2,3]]])
def clip(m,d,*extra):
    """keep where d>0, cut exactly along d=0; extra per-corner arrays are cut with it"""
    A=[m.p,m.w,m.c,m.m[:,None]]+([m.n] if m.n is not None else [])+[e if e.ndim>1 else e[:,None] for e in extra];k=len(m.p);new=[[] for _ in A];made={};F=[];s=d>0
    def cut(a,b):
        q=(min(a,b),max(a,b))
        if q not in made:
            t=d[a]/(d[a]-d[b]);made[q]=k+len(made)
            for o,x in zip(new,A): o.append(x[a]+(x[b]-x[a])*t)
            if 1: new[3][-1]=A[3][a]
        return made[q]
    n=s[m.f].sum(1);F=[m.f[n==3]]
    o=[]
    for t in m.f[(n==1)|(n==2)]:
        r=[]
        for i in range(3):
            a,b=t[i],t[(i+1)%3]
            if s[a]: r.append(a)
            if s[a]!=s[b]: r.append(cut(a,b))
        for i in range(1,len(r)-1): o.append([r[0],r[i],r[i+1]])
    if o: F.append(np.array(o))
    A=[np.concatenate([x,np.array(y)]) if y else x for x,y in zip(A,new)];r=M(A[0],A[1],np.concatenate(F),A[2],A[3][:,0],A[4] if m.n is not None else None)
    ex=A[5 if m.n is not None else 4:];u=np.unique(r.f);ex=[e[u] if extra[i].ndim>1 else e[u][:,0] for i,e in enumerate(ex)];r.tidy();return (r,*ex) if extra else r
def split(m,d,*e): return clip(m,d,*e),clip(m,-d,*e)
def rim(m,depth,c=None,inward=True):
    """a turned-in edge, so that cloth has thickness"""
    E={}
    for t in m.f:
        for i in range(3):
            a,b=t[i],t[(i+1)%3];E[(a,b)]=E.get((a,b),0)+1
    B=[(a,b) for a,b in E if (b,a) not in E]
    if not B: return m
    n=vn(m);v=sorted({x for e in B for x in e});ix={x:i for i,x in enumerate(v)};k=len(m.p);p=m.p[v]-n[v]*depth
    f=[]
    for a,b in B: f+=[[a,k+ix[a],b],[b,k+ix[a],k+ix[b]]]
    # own corners for the edge, so that it is not shaded round
    o=M(np.concatenate([m.p[v],p]),np.concatenate([m.w[v]]*2),[[ix[a] if a<k and a in ix else a-k+len(v) for a in t] for t in f],np.concatenate([m.c[v]]*2)*.8 if c is None else c,np.concatenate([m.m[v]]*2));return join(m,o)
def vn(m):
    a=m.p[m.f[:,0]];n=np.cross(m.p[m.f[:,1]]-a,m.p[m.f[:,2]]-a);o=np.zeros_like(m.p)
    for k in range(3): np.add.at(o,m.f[:,k],n)
    return unit(o)
def join(*l):
    l=[m for m in l if m is not None and len(m.f)];k=np.cumsum([0]+[len(m.p) for m in l]);any_n=any(m.n is not None for m in l)
    return M(np.concatenate([m.p for m in l]),np.concatenate([m.w for m in l]),np.concatenate([m.f+a for m,a in zip(l,k)]),np.concatenate([m.c for m in l]),np.concatenate([m.m for m in l]),np.concatenate([m.n if m.n is not None else vn(m) for m in l]) if any_n else None)
def smooth(p,f,it,keep=None,k=.5):
    a=np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]);a=np.unique(np.sort(a,1),axis=0);deg=np.bincount(a.ravel(),minlength=len(p))[:,None].clip(1)
    for _ in range(it):
        s=np.zeros_like(p);np.add.at(s,a[:,0],p[a[:,1]]);np.add.at(s,a[:,1],p[a[:,0]]);q=p+k*(s/deg-p);p=q if keep is None else np.where(keep[:,None],p,q)
    return p
def finer(m,*ex):
    """every triangle in four"""
    e=np.sort(np.concatenate([m.f[:,[0,1]],m.f[:,[1,2]],m.f[:,[2,0]]]),1);u,i=np.unique(e,axis=0,return_inverse=True);i=i.reshape(3,-1).T+len(m.p);a=lambda x:np.concatenate([x,x[u].mean(1)]);f=m.f
    o=M(a(m.p),a(m.w),np.concatenate([np.stack([f[:,0],i[:,0],i[:,2]],1),np.stack([f[:,1],i[:,1],i[:,0]],1),np.stack([f[:,2],i[:,2],i[:,1]],1),i]),a(m.c),np.concatenate([m.m,m.m[u[:,0]]]));return (o,*[a(x) for x in ex])
# ---- helpers on the body ----
def weld_tights(v):
    f=tris(F[G=='helper-tights']);u,i=np.unique(f,return_inverse=True);i=i.reshape(-1,3);key=np.round(V[u],3);_,a,b=np.unique(key,axis=0,return_index=True,return_inverse=True);b=b.ravel();g=b[i];g=g[(g[:,0]!=g[:,1])&(g[:,1]!=g[:,2])&(g[:,2]!=g[:,0])];w=u[a];return w,g
TI,TF=weld_tights(V);REST=V[TI]
Jb=joints(V);jb=lambda b:Jb[KEEP.index(b)]
def noise(p,s,seed=0):
    """smooth value noise in space, -1..1"""
    q=p*s+np.array([seed*17.3,seed*9.1,seed*31.7]);i=np.floor(q).astype(np.int64);f=q-i;f=f*f*(3-2*f);o=0
    for a in (0,1):
        for b in (0,1):
            for c in (0,1):
                h=((i[:,0]+a)*374761393+(i[:,1]+b)*668265263+(i[:,2]+c)*2147483647)&0xffffffff;h=((h^(h>>13))*1274126177)&0xffffffff;h=((h^(h>>16))&0xffff)/65535.
                o=o+h*(f[:,0] if a else 1-f[:,0])*(f[:,1] if b else 1-f[:,1])*(f[:,2] if c else 1-f[:,2])
    return o*2-1
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
ARM=np.array([jb('upperarm01.L'),jb('lowerarm01.L'),jb('wrist.L')]);L1=np.linalg.norm(ARM[1]-ARM[0]);L2=np.linalg.norm(ARM[2]-ARM[1])
def along(q,ARM=ARM):
    L1=np.linalg.norm(ARM[1]-ARM[0]);L2=np.linalg.norm(ARM[2]-ARM[1])
    """0 at the shoulder, 1 at the elbow, 2 at the wrist (mirrored for the other side)"""
    p=q.copy();p[:,0]=abs(p[:,0]);a=((p-ARM[0])@(ARM[1]-ARM[0]))/L1**2;b=((p-ARM[1])@(ARM[2]-ARM[1]))/L2**2;return np.where(b>0,1+b,np.minimum(a,1))
isarm=W[:,[i for i,b in enumerate(KEEP) if b[:5] in('upper','lower','wrist','finge') and 'leg' not in b]].sum(1)
class Person:
    def __init__(s,name,seed=1,**k):
        s.name=name;s.v=shape(**k);s.seed=seed;s.rng=np.random.default_rng(seed);s.parts=[];s.J=joints(s.v);s.sex=k.get('sex',1);v=s.v
        s.eye=[v[np.unique(F[G==f'helper-{a}-eye'])] for a in 'lr'];s.ec=[(e.max(0)+e.min(0))/2 for e in s.eye];s.er=[(e.max(0)-e.min(0)).max()/2 for e in s.eye]
        s.H=(s.ec[0]+s.ec[1])/2;s.bodyf=tris(F[G=='body']);b=s.bodyf[(s.v[s.bodyf][:,:,1]>s.H[1]-3).all(1)];s.hf=b;s.hn=normals(v,s.bodyf);front=b[(s.hn[b].mean(1)[:,2]>.05)];s.front=front
        s.ground=v[np.unique(F[G=='body']),1].min()
    def on(s,x,y,lift=0):
        """the face at x,y seen from the front"""
        t=s.v[s.front];A,B,C=t[:,0],t[:,1],t[:,2];d=(B[:,0]-A[:,0])*(C[:,1]-A[:,1])-(C[:,0]-A[:,0])*(B[:,1]-A[:,1]);d=np.where(abs(d)<1e-9,1e-9,d);u=((x-A[:,0])*(C[:,1]-A[:,1])-(C[:,0]-A[:,0])*(y-A[:,1]))/d;w=((B[:,0]-A[:,0])*(y-A[:,1])-(x-A[:,0])*(B[:,1]-A[:,1]))/d;k=(u>=-.01)&(w>=-.01)&(u+w<=1.01)
        if not k.any(): return np.array([x,y,s.H[2]]),np.array([0,0,1.])
        z=A[:,2]+u*(B[:,2]-A[:,2])+w*(C[:,2]-A[:,2]);i=np.where(k,z,-99).argmax();n=s.hn[s.front[i]].mean(0);n=unit(n);return np.array([x,y,z[i]])+n*lift,n
    def add(s,m): s.parts.append(m);return m
    def W1(s,n,b): w=np.zeros((n,len(KEEP)));w[:,KEEP.index(b)]=1;return w
    # ---- skin ----
    def skin(s,tone,lips=None,stubble=0,hair=0x1a120e,hands=True,blush=.10,gloves=None,arms=False,neck=1.75,old=0,make=0):
        v=s.v;f=s.bodyf;y0=s.J[KEEP.index('neck01')][1]-neck;ia=along(V);hand=(isarm>.6)&(ia>(1.0 if arms else 1.90));keep=((v[:,1]>y0)&(isarm<.3))|(hand if hands or gloves else False)
        if arms: keep|=(isarm>.35)&(ia>.25)
        f=f[keep[f].all(1)];t=rgb(tone);c=np.tile(t,(N,1));E=s.H;x=abs(v[:,0]);y=v[:,1]-E[1];z=v[:,2]-E[2];fr=sm(-.1,.35,s.hn[:,2])*(isarm<.3)
        # redder on cheeks, nose, ears and knuckles; darker round the eyes
        red=np.exp(-((x-.52)/.24)**2-((y+.42)/.24)**2)*fr+.7*np.exp(-(x/.16)**2-((y+.42)/.16)**2)*fr+.55*sm(.66,.80,x)*sm(.55,.3,abs(y+.25))*sm(-.35,-.6,z);c=c*(1+blush*np.outer(red,[.55,-.75,-.55]))
        for e,r in zip(s.ec,s.er): q=np.exp(-((v[:,0]-e[0])/(r*1.75))**2-((v[:,1]-e[1]+.02)/(r*1.05))**2)*fr;c*=1-np.outer(q,np.array([.16,.22,.20])*(1+old*.5+make*1.4))
        # the lips: found from where the mouth opens
        m=s.mouth();lx,ly,lw,lu,ld=m;lw*=.93;X=(v[:,0])/lw;up=ly+lu*(1-.9*X**2)-.05*lu*np.exp(-(X/.12)**2)*1.5;lo=ly-ld*(1-X**2);lip=sm(-.030,.016,np.minimum(up-v[:,1],v[:,1]-lo))*sm(1.0,.84,abs(X))*(z>-.1)*(isarm<.3)
        L=rgb(lips) if lips else t*np.array([.85,.715,.695]);c=c*(1-.70*lip[:,None])+L*.70*lip[:,None];m_=np.where(lip>.5,4.32,SKIN)
        if stubble:
            jaw=sm(-.42,-.72,y+.10*sm(.25,.55,x))*sm(.95,.6,-y-.55)*(1-lip)*(isarm<.3)*sm(-1.0,-.5,z);jaw=np.maximum(jaw,.9*np.exp(-((y+.62)/.09)**2)*(x<.36)*fr*(1-lip));jaw*=sm(-2.0,-1.3,y);c=c*(1-stubble*jaw[:,None]*.5)+rgb(hair)*stubble*jaw[:,None]*.5
        # scalp under the hair
        if s.scalp is not None: q=sm(-.10,.12,s.scalpf(v))*(isarm<.3)*(v[:,1]>E[1]-1.3);c=c*(1-.78*q[:,None])+rgb(hair)*.78*q[:,None]
        c[hand]=c[hand]*np.array([1.0,.97,.96]);
        if gloves is not None: g_=(isarm>.5)&(ia>1.80);c[g_]=rgb(gloves);m_=np.where(g_,LEATHER,m_)
        o=M(v,W,f,c.clip(0,1),m_);o.src=np.arange(len(v));o.tidy();
        s.add(o);s.tone=t;return o
    def mouth(s):
        """half width, and the heights of both lips, from the closed mouth's corners of the base body"""
        b=getattr(Person,'_mouth',None)
        if b is None:
            # the lip corners move most with the corner puller
            i,d=target('mouth/mouth-scale-horiz-incr');k=i[np.argsort(-abs(d[:,0]))[:40]];k=k[abs(V[k,0])>.28];i2,d2=target('mouth/mouth-upperlip-height-incr');i3,d3=target('mouth/mouth-lowerlip-height-incr');Person._mouth=b=(k,i2[np.argmax(d2[:,1])],i3[np.argmin(d3[:,1])])
        k,a,c=b;v=s.v;bx=np.unique(F[G=='body']);near=bx[(abs(v[bx,0])<.03)&(v[bx,2]>s.H[2]+.1)];yy=v[a,1],v[c,1];mid=(yy[0]+yy[1])/2;return 0,mid,abs(v[k,0]).max()*.98,max(.05,abs(yy[0]-mid)+.015),max(.06,abs(yy[1]-mid)+.03)
    def eyes(s,iris,white=0xe9e4df):
        for e,r0 in zip(s.ec,s.er):
            r=r0*1.0;nu,nv_=28,22;p=[];c=[];I=rgb(iris)
            for j in range(nv_+1):
                a=np.pi*.62*(j/nv_)**1.15
                for i in range(nu):
                    b=2*np.pi*i/nu;bulge=.045*r*np.exp(-(a/.45)**2);p.append([np.sin(a)*np.cos(b)*(r+bulge),np.sin(a)*np.sin(b)*(r+bulge),np.cos(a)*(r+bulge)]);d=a/.50
                    if d<.40: k=np.array([.012]*3)
                    elif d<1: k=I*(.55+.75*(d-.4))*(1+.22*np.sin(b*9+j)+.10*np.sin(b*23));k=k*(1-.85*sm(.86,1.,d))
                    else: k=rgb(white)*(1-.30*sm(1.0,2.2,d));k=k*np.array([1,.97-.05*sm(1.4,2.4,d),.95-.06*sm(1.4,2.4,d)])
                    c.append(k)
            f=[]
            for j in range(nv_):
                for i in range(nu): a=j*nu+i;b=j*nu+(i+1)%nu;f+=[[a,a+nu,b],[b,a+nu,b+nu]]
            p=np.array(p);s.add(M(p+e,s.W1(len(p),'eye.L' if e[0]>0 else 'eye.R'),f,np.clip(c,0,1),EYE,unit(p)))
    def strand(s,curves,width,col,m=HAIR,w=None,tip=.25,round_=.55,bone='head'):
        """curves: k x rows x 3 with their outward directions; every one becomes a flat lock that is shaded round"""
        P,O=curves;k,r,_=P.shape;d=np.gradient(P,axis=1);x=unit(np.cross(d,O));t=np.linspace(0,1,r)[None,:,None];wd=np.asarray(width).reshape(-1,1,1)*(1-(1-tip)*t**1.6)*(.55+.45*np.minimum(1,t*5));a=P-x*wd/2;b=P+x*wd/2;n=unit(O);na,nb=unit(n-x*round_),unit(n+x*round_)
        p=np.stack([a,b],2).reshape(-1,3);nn=np.stack([na,nb],2).reshape(-1,3);f=[]
        i=np.arange(k)[:,None]*2*r+np.arange(r-1)[None]*2;i=i.ravel();f=np.concatenate([np.stack([i,i+2,i+1],1),np.stack([i+1,i+2,i+3],1)]);c=np.repeat(np.asarray(col).reshape(k,1,3),2*r,1);sh=np.tile(np.repeat(.62+.45*np.linspace(0,1,r),2),k)[:,None];c=c.reshape(-1,3)*sh
        q=s.add(M(p,s.W1(len(p),bone),f,c.clip(0,1),m,nn));q.lock=dict(P=P,O=unit(O),w=np.broadcast_to(np.asarray(width,float).ravel(),(k,)),c=np.broadcast_to(np.asarray(col,float).reshape(-1,3),(k,3)),tip=tip,round=round_,bone=bone);return q
    def tint(s,col,k,vary=.16):
        c=rgb(col)[None]*(1+vary*s.rng.normal(size=(k,1)));return c.clip(.004,1)
    def brows(s,col,thick=1.,arch=.5,low=0,angle=0,full=1.):
        for sd in (1,-1):
            k=int(110*full);t=s.rng.random(k)**.9;e=s.ec[0 if sd>0 else 1];x0,x1=.125,.50;x=x0+(x1-x0)*t;y=e[1]+.178-low+.060*arch*np.sin(np.pi*np.clip(t*1.1,0,1)**1.3)-.055*t**3-.045*(1-t)**2+angle*(t-.3)*.2;th=(.036*(1-.72*t**1.5)+.006)*thick;y=y+th*(s.rng.random(k)*2-1);L=.065+.04*s.rng.random(k);dx=np.cos(.95-1.25*t)*L;dy=np.sin(.95-1.25*t)*L*.7;C=[];O=[]
            for i in range(k):
                q=[s.on(sd*(x[i]+dx[i]*u),y[i]+dy[i]*u,.006+.008*np.sin(np.pi*u)) for u in (0,.5,1)];C.append([a[0] for a in q]);O.append([a[1] for a in q])
            s.strand((np.array(C),np.array(O)),.009+.005*s.rng.random(k),s.tint(col,k,.25),tip=.2)
    def lashes(s,col=0x0c0908,long=1.):
        for g in ('l','r'):
            for q,L in (('2',1.),('1',.55)):
                f=F[G==f'helper-{g}-eyelashes-{q}'];u=np.unique(f);p=s.v[u];e=s.ec[0 if g=='l' else 1];x=np.linspace(p[:,0].min()+.01,p[:,0].max()-.01,34);C=[];O=[]
                for a in x:
                    near=p[np.argsort(abs(p[:,0]-a))[:6]];d=np.linalg.norm(near-e,axis=1);r=near[d.argmin()];o=near[d.argmax()];r=np.array([a,r[1],r[2]]);o=r+(o-np.array([o[0],r[1],r[2]])+[0,0,.0])*L*long;m=(r+o)/2-[0,.012 if q=='2' else -.008,0];C.append([r,m,o]);O.append([[0,.3,1]]*3)
                s.strand((np.array(C),np.array(O,float)),.014,s.tint(col,len(x),0),tip=.12).lash=q=='2'
    # ---- hair ----
    scalp=None
    LINE=[(0,.70),(25,.68),(42,.58),(54,.38),(64,.08),(74,-.24),(86,-.06),(100,.12),(118,-.10),(135,-.62),(155,-.84),(180,-.88)]
    def setline(s,up=0,temple=0,nape=0,side=0): 
        L=np.array(s.LINE,float);L[:,1]+=up*np.exp(-(L[:,0]/50)**2)+temple*np.exp(-((L[:,0]-45)/20)**2)+nape*(L[:,0]>125)+side*np.exp(-((L[:,0]-78)/14)**2);s.scalp=L
    def centre(s): return s.H+np.array([0,.35,-1.0+(.0)])
    def scalpf(s,p):
        q=p-s.centre();a=np.degrees(np.arctan2(abs(q[:,0]),q[:,2]));return (p[:,1]-s.H[1])-np.interp(a,s.scalp[:,0],s.scalp[:,1])
    def roots(s,k,margin=.03,maxy=9):
        f=s.hf;t=s.v[f];a=np.linalg.norm(np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]),axis=1);ok=(s.scalpf(t.mean(1))>-.15)&(t.mean(1)[:,1]>s.H[1]-1.2);e=s.v[s.hf].mean(1);ears=(abs(t.mean(1)[:,0])>s.earx())&(t.mean(1)[:,2]<s.H[2]-.72);a=a*ok*~ears*(t.mean(1)[:,1]<s.H[1]+maxy);i=s.rng.choice(len(f),k*2,p=a/a.sum());u=s.rng.random((k*2,2));u=np.where(u.sum(1,keepdims=True)>1,1-u,u);p=t[i,0]+u[:,:1]*(t[i,1]-t[i,0])+u[:,1:]*(t[i,2]-t[i,0]);n=unit(s.hn[f[i]].mean(1));g=s.scalpf(p)>margin+.05*noise(p,9,3);return p[g][:k],n[g][:k]
    def earx(s):
        q=np.unique(s.hf);y=s.v[q,1]-s.H[1];return abs(s.v[q][(y>.55)&(y<.9),0]).max()+.02
    def skull(s):
        q=np.unique(s.hf);q=q[(s.v[q,1]>s.H[1]-3.0)];return s.v[q],s.hn[q]
    def cap(s,col,lift=.05,soft=.05):
        """a closed layer under the locks"""
        f=s.hf;u,i=np.unique(f,return_inverse=True);p=s.v[u];n=s.hn[u];d=s.scalpf(p)+soft*noise(p,7,5)-.02;ear=abs(p[:,0])>s.earx();d=np.where(ear&(p[:,1]<s.H[1]+.5),-.2,d);m=M(p+n*(lift*sm(0,.25,d))[:,None]+n*.006,W[u],i.reshape(-1,3),rgb(col)*.55,HAIR,n);m=clip(m,d);s.add(m)
    def hair(s,col,k=900,length=.9,flow=None,lift=.35,width=.11,rows=5,gravity=.3,stick=.55,curl=0,margin=.03,vary=.16,clear=.05,lenf=None,tip=.25,wave=0,cap=.05,bone='head',maxy=9):
        s.cap(col,cap);p,n=s.roots(k,margin,maxy);k=len(p);S,SN=s.skull();L=np.full(k,length)*(.75+.5*s.rng.random(k))
        if lenf is not None: L=L*lenf(p-s.H,n)
        P=[p-n*.02];O=[n];q=p.copy();d=None;st=L/(rows-1);ph=s.rng.random(k)*6.28;g=clear+.10*s.rng.random(k)*min(1,length)
        for r in range(1,rows):
            near=((q[:,None]-S[None])**2).sum(2).argmin(1);m=SN[near];fl=flow(q-s.H,m) if flow else np.zeros_like(q);fl=fl-m*(fl*m).sum(1,keepdims=True);t=(r-1)/(rows-1);a=unit(fl)+m*lift*(1-t*1.3)+np.array([0,-gravity*(.4+t*1.6),0]);
            if curl: a+=curl*np.stack([np.cos(ph+r*2.2),np.sin(ph*1.3+r*1.9),np.sin(ph+r*2.6)],1)
            a=unit(a);d=a if d is None else unit(d*.35+a*.65);q=q+d*st[:,None]
            if wave: q=q+unit(np.cross(d,m))*(wave*np.sin(ph*.25+t*7)*t)[:,None]
            near=((q[:,None]-S[None])**2).sum(2).argmin(1);h=((q-S[near])*SN[near]).sum(1);far=np.linalg.norm(q-S[near],axis=1);w_=g*min(1,r/2);push=np.where(far<1.2,np.maximum(0,w_-h)-stick*np.maximum(0,h-w_-.10),0);q=q+SN[near]*push[:,None];P.append(q);O.append(unit(SN[near]*.8+m*.2+np.array([0,.05,0])))
        s.strand((np.stack(P,1),np.stack(O,1)),width*(.7+.6*s.rng.random(k)),s.tint(col,k,vary),tip=tip,bone=bone)
    def beard(s,col,k=700,length=.22,full=1.,vary=.2):
        f=s.hf;t=s.v[f];c=t.mean(1)-s.H;x=abs(c[:,0]);lx,ly,lw,lu,ld=s.mouth();my=ly-s.H[1];n=s.hn[f].mean(1)
        side=np.interp(x,[0,.3,.5,.7,.85],[my+.30,my+.24,my+.05,my+.42,my+.95]);ok=(c[:,1]<side)&(c[:,1]>my-1.05)&(c[:,2]>-1.05)&(n[:,1]>-.95);lip=(abs(c[:,1]-my)<(lu+ld)*.75)&(x<lw*1.03);ok&=~lip;ok&=~((c[:,1]<my-.55)&(c[:,2]<-.35));a=np.linalg.norm(np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]),axis=1)*ok;i=s.rng.choice(len(f),k,p=a/a.sum());u=s.rng.random((k,2));u=np.where(u.sum(1,keepdims=True)>1,1-u,u);p=t[i,0]+u[:,:1]*(t[i,1]-t[i,0])+u[:,1:]*(t[i,2]-t[i,0]);n=unit(n[i]);d=np.array([0,-1,.12]);d=unit(d-n*(n@d)[:,None]*.9+n*.38);L=(length*(.6+.8*s.rng.random(k))*np.where(p[:,1]>ly,.50,1))[:,None]
        s.strand((np.stack([p-n*.01,p+d*L*.5+n*L*.10,p+d*L],1),np.stack([n]*3,1)),.030+.02*s.rng.random(k),s.tint(col,k,vary),tip=.2,bone='jaw')
    # ---- clothes ----
    def hole(s,h=5.60,v=0): return lambda q,a,arm:np.where((q[:,1]>3.2)&(abs(q[:,0])<1.9),h+1.2*np.maximum(0,abs(q[:,0])-.75)-(q[:,1]+.42*q[:,2])-v*np.maximum(0,1-abs(q[:,0])/.55)*(q[:,2]>.3),9.)
    def cloth(s,lo=None,hi=None,sleeve=None,off=.15,loose=0,smooth_=2,c=0x333333,m=CLOTH,fine=1,fold=.5,legs=False,seed=0,thick=.10,field=None,waist=.09):
        """a garment from the close-fitting suit of the base body. lo, hi: heights on the base body; sleeve: how far down the arm (0..2)"""
        q=REST.copy();p=s.v[TI];w=W[TI];o=M(p,w,TF,rgb(c),m);a=along(q);arm=isarm[TI]
        n=vn(o);
        if smooth_: 
            e=smooth(p,TF,smooth_);o.p=e
        for _ in range(fine): o,q,a,arm=finer(o,q,a,arm);o.p=smooth(o.p,o.f,1,k=.5)
        n=vn(o);d=off+loose*0;
        # folds: where the arm bends and hangs, where cloth stacks above the shoe, and broad soft ones over the body
        b=noise(o.p,[1.0,2.2,1.0],seed+1)*.55+noise(o.p,[2.0,4.2,2.0],seed+2)*.35;ring=np.sin(a*19+2.2*noise(q,1.1,seed+4)+3*np.arctan2(q[:,2]-np.interp(a,[0,1,2],ARM[:,2]),q[:,1]-np.interp(a,[0,1,2],ARM[:,1])));be=np.exp(-((a-1)/.32)**2)*.8+np.exp(-((a-1.75)/.25)**2)*.8+.25
        k=np.where(arm>.5,ring*be*.055+b*.03,b*.055)
        if legs: 
            y=q[:,1];st=np.exp(-((y+6.9)/.7)**2)+.7*np.exp(-((y+3.6)/.7)**2)+.5*np.exp(-((y-.1)/.6)**2);k=np.sin(y*6.5+2.6*noise(q,.8,seed+6)+2*np.sign(q[:,0])*np.arctan2(q[:,2],abs(q[:,0])-1.6))*st*.05+b*.045
        if not legs: d=d*(1-.50*sm(4.0,5.1,q[:,1])*sm(3.0,1.5,abs(q[:,0])))*(1-.22*(arm>.5))
        d=d+k*fold*(1-.7*sm(4.2,5.,q[:,1])*(1-legs));d=d+loose*(sm(3.6,1.4,q[:,1])*(arm<.5) if not legs else sm(-.5,-5.5,q[:,1]))-(waist*sm(-.6,.5,q[:,1]) if legs else 0);o.p=o.p+n*np.asarray(d)[:,None]
        # where the cloth really lies now, in the measures of the base body: hems are cut there, level
        Y=lambda J,g_:np.array([g_]+[J[KEEP.index(b)][1] for b in ('foot.L','lowerleg01.L','upperleg01.L','spine03','spine01','neck01','head')]);q=o.p.copy();yc,yb=Y(s.J,s.ground),Y(Jb,-8.17);q[:,1]=np.where(q[:,1]>yc[-1],yb[-1]+q[:,1]-yc[-1],np.interp(q[:,1],yc,yb));a=along(o.p,np.array([s.J[KEEP.index(b)] for b in ('upperarm01.L','lowerarm01.L','wrist.L')]));arm=smooth(arm[:,None],o.f,1)[:,0]
        g=np.full(len(o.p),9.)
        if lo is not None: g=np.minimum(g,np.where(arm>.5,9,q[:,1]-lo))
        if hi is not None: g=np.minimum(g,np.where((arm>.5)&(q[:,1]>1),9,hi-q[:,1]))
        if sleeve is not None: g=np.minimum(g,np.where(arm>.3,(sleeve-a)*2,9))
        if field is not None: g=np.minimum(g,field(q,a,arm))
        o,q,a,arm=clip(o,g,q,a,arm);o.q=q;o.a=a;o.arm=arm
        return o
    def two(s,o,field,c,m=None):
        """a part of a garment in another colour, with a clean edge"""
        d=field(o.q,o.a,o.arm);A,qa,aa,ra=clip(o,d,o.q,o.a,o.arm);B,qb,ab,rb=clip(o,-d,o.q,o.a,o.arm);n=vn(o);A.c[:]=rgb(c)
        if m: A.m[:]=m
        r=M(np.concatenate([A.p,B.p]),np.concatenate([A.w,B.w]),np.concatenate([A.f,B.f+len(A.p)]),np.concatenate([A.c,B.c]),np.concatenate([A.m,B.m]));r.q=np.concatenate([qa,qb]);r.a=np.concatenate([aa,ab]);r.arm=np.concatenate([ra,rb]);return r
    def wear(s,o,thick=.10,c=None): 
        # weld for shading where colours meet
        k=np.round(o.p,5);_,i,j=np.unique(k,axis=0,return_index=True,return_inverse=True);j=j.ravel();z=M(o.p[i],o.w[i],j[o.f],0,0);n=vn(z)[j];r=M(o.p,o.w,o.f,o.c,o.m,n);e=rim(M(o.p[i],o.w[i],j[o.f],o.c[i],o.m[i]),thick,c) if thick else None
        s.add(r)
        if e is not None: x=M(e.p[len(i):],e.w[len(i):],e.f[len(z.f):]-len(i),e.c[len(i):],e.m[len(i):]);s.add(x)
        return r
    def nearest(s,p,who=None):
        who=s.v if who is None else who;return ((np.asarray(p)[:,None]-who[None])**2).sum(2).argmin(1)
    def ring(s,rows,c,m=CLOTH,seg=40,open_=0,bone='neck01',wb=None,close=False):
        """rows: (centre, rx, rz, tilt) from bottom to top, a collar, a hood edge, a cap. open_: half the angle left free at the front"""
        p=[];a0=open_;A=np.linspace(a0,2*np.pi-a0,seg+1)
        for (x,y,z),rx,rz,tl in rows: p.append(np.stack([x+rx*np.sin(A),y+tl*np.cos(A),z+rz*np.cos(A)],1))
        r=len(p);p=np.concatenate(p);f=[]
        for j in range(r-1):
            for i in range(seg): a=j*(seg+1)+i;f+=[[a,a+1,a+seg+1],[a+1,a+seg+2,a+seg+1]]
        w=s.W1(len(p),bone)
        if wb is not None: w=wb(p)
        return s.add(M(p,w,f,rgb(c),m))
    def tube(s,pts,r,c,m=CLOTH,seg=8,bone=None,flat=1.,wv=None):
        pts=np.array(pts,float);d=np.gradient(pts,axis=0);d=unit(d);u=unit(np.cross(d,[0.01,.2,1.]));v=np.cross(d,u);A=np.linspace(0,2*np.pi,seg,endpoint=False);r=np.broadcast_to(r,(len(pts),));p=(pts[:,None]+(u[:,None]*np.cos(A)[None,:,None]+v[:,None]*np.sin(A)[None,:,None]*flat)*r[:,None,None]).reshape(-1,3);f=[]
        for j in range(len(pts)-1):
            for i in range(seg): a=j*seg+i;b=j*seg+(i+1)%seg;f+=[[a,b,a+seg],[b,b+seg,a+seg]]
        w=s.W1(len(p),bone) if bone else W[s.nearest(p)];return s.add(M(p,w,f,rgb(c),m))
    def shoes(s,c=0xd8d8d4,sole=0xf2f2ee,m=LEATHER,lace=0xffffff,high=0,boot=False,stripe=None):
        top=-7.15+(.75 if boot else .25*high);o=s.cloth(hi=top,off=.12,fold=0,smooth_=1,c=c,m=m,fine=1,field=lambda q,a,arm:np.where(arm>.5,-1,top-q[:,1]+.18*sm(-.3,.9,q[:,2])*(0 if boot else -1)));g=s.ground-.12;y=o.p[:,1]
        # the foot becomes a shoe: a straight sole and a rounded toe box
        h=sm(.95,.30,y-g);o.p[:,1]=np.where(y-g<.32,g+.20+(y-g-.0)*.38,y);o.p[:,1]+=.10*np.exp(-((o.q[:,2]-1.55)/.45)**2)*sm(.05,.4,y-g)
        A=s.two(o,lambda q,a,arm:np.zeros(len(q))-1,c);s.wear(o,.08)
        for sd in (1,-1):
            k=o.p[(o.p[:,0]*sd>0)&(o.p[:,1]-g<.62)][:,[0,2]];C=k.mean(0);a=np.arctan2(k[:,1]-C[1],k[:,0]-C[0]);R=np.hypot(k[:,0]-C[0],k[:,1]-C[1]);A=np.linspace(-np.pi,np.pi,48,endpoint=False);r=np.array([R[abs((a-x+np.pi)%(2*np.pi)-np.pi)<.16].max(initial=.3) for x in A]);r=(np.roll(r,1)+2*r+np.roll(r,-1))/4;rows=[(g,.0),(g,.97),(g+.03,1.015),(g+.24,1.03),(g+.29,1.0),(g+.29,.8)];p=np.concatenate([np.stack([C[0]+np.cos(A)*r*q+np.cos(A)*(.03 if q>.5 else 0),np.full(48,h_)+.05*sm(.7,1.6,C[1]+np.sin(A)*r*q-C[1])*(h_>g-.1),C[1]+np.sin(A)*r*q+np.sin(A)*(.03 if q>.5 else 0)],1) for h_,q in rows]);f=[]
            for j in range(len(rows)-1):
                for i in range(48): a_=j*48+i;b=j*48+(i+1)%48;f+=[[a_,a_+48,b],[b,a_+48,b+48]]
            s.add(M(p,s.W1(len(p),'foot.L' if sd>0 else 'foot.R'),f,rgb(sole),RUBBER))
            if lace is not None:
                F_=o.p[(o.p[:,0]*sd>0)];q=o.q[(o.p[:,0]*sd>0)]
                for z in np.linspace(.35,1.05,5):
                    w=F_[abs(q[:,2]-z)<.10];w=w[w[:,1]>w[:,1].max()-.34]
                    if len(w)<3: continue
                    w=w[np.argsort(w[:,0])];x=np.linspace(w[:,0].min()+.05,w[:,0].max()-.05,5);ys=np.interp(x,w[:,0],w[:,1]);s.tube(np.stack([x,np.maximum(ys,ys.max()-.06)+.035,np.full(5,w[:,2].mean())],1),.032,lace,CLOTH,5,bone='foot.L' if sd>0 else 'foot.R')
    # ---- result ----
    def relaxed(s): return 'stand'
    def mesh(s): 
        m=join(*s.parts);m.n=np.concatenate([x.n if x.n is not None else vn(x) for x in s.parts if len(x.f)]);return m
    def posed(s,m,turn):
        R,T=solve(s.J,POSE(turn));return np.einsum('vb,bij,vj->vi',m.w,R,m.p)+m.w@T,unit(np.einsum('vb,bij,vj->vi',m.w,R,m.n))
    def done(s):
        m=s.mesh();p,n=s.posed(m,s.relaxed());o=np.zeros(len(p),np.float32);AO.ao(len(p),fp(p),fp(n),len(m.f),ip(m.f),90,ctypes.c_float(.07),o.ctypes.data_as(ctypes.POINTER(ctypes.c_float)));m.o=o;s.m=m;return m
    def look(s,view=0,box='full',S=900,ao=True,turn=None):
        m=s.m;p,n=s.posed(m,turn or s.relaxed());a=np.radians(view);R=np.array([[np.cos(a),0,-np.sin(a)],[0,1,0],[np.sin(a),0,np.cos(a)]]);p=p@R.T;n=n@R.T;h=s.H
        if box=='face': c=(R@np.array([0,h[1]-.12,h[2]-.9]));w=1.55;x0,x1,y0,y1=c[0]-w,c[0]+w,c[1]-w*1.05,c[1]+w*1.05
        elif box=='bust': c=(R@np.array([0,h[1]-1.2,0]));w=3.;x0,x1,y0,y1=c[0]-w,c[0]+w,c[1]-w,c[1]+w
        else: y0=s.ground-.3;y1=p[:,1].max()+.3;w=(y1-y0)*.27;x0,x1=-w,w
        k=S*2/(y1-y0);H_=S*2;W_=int((x1-x0)*k);q=np.stack([(p[:,0]-x0)*k,(y1-p[:,1])*k,p[:,2]],1);c=m.c**2*(.25+.75*m.o[:,None] if ao else 1);gl=np.where(abs(m.m-EYE)<.01,.95,np.where(abs(m.m-SKIN)<.01,.22,np.where(abs(m.m-4.32)<.005,.45,np.where(abs(m.m-HAIR)<.01,.35,np.where(abs(m.m-LEATHER)<.01,.35,np.where(abs(m.m-GLOSS)<.01,.8,.02))))))
        im=np.tile(np.array([.045,.052,.062],np.float32),(H_*W_,1)).astype(np.float32);RD.rend(W_,H_,len(p),fp(q),fp(n),fp(c),fp(gl),len(m.f),ip(m.f),im.ctypes.data_as(ctypes.POINTER(ctypes.c_float)));im=im.reshape(H_,W_,3);im=np.clip(im,0,1)**(1/2.2)
        from PIL import Image;return Image.fromarray((im*255).astype(np.uint8)).resize((W_//2,S),Image.LANCZOS)

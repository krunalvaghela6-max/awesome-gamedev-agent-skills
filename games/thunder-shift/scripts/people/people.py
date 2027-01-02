import os,sys;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));from cast import *
rgb2=lambda c:c
def neck_at(p,y,who=None):
    v=p.v;k=np.unique(p.bodyf);q=v[k];q=q[(abs(q[:,1]-y)<.16)&(abs(q[:,0])<1.15)];lo,hi=q.min(0),q.max(0);return np.array([0,y,(lo[2]+hi[2])/2]),(hi[0]-lo[0])/2,(hi[2]-lo[2])/2
def nb(p): return p.J[KEEP.index('neck01')][1]
def nw(p):
    def f(q):
        t=sm(nb(p)-.45,nb(p)+.25,q[:,1]);w=np.zeros((len(q),len(KEEP)));w[:,KEEP.index('spine01')]=1-t;w[:,KEEP.index('neck01')]=t;return w
    return f
def collar(p,c,h=.42,open_=.35,lift=.0,wide=.16,m=CLOTH,flare=.05,thick=.05,deep=True,low=None):
    """a stand collar that leans back with the neck"""
    y=nb(p)-.34+lift;(C,rx,rz),(C2,rx2,rz2)=neck_at(p,y+.25),neck_at(p,y+.25+h);rows=[((0,y-.42,C[2]-.04),rx+wide+.62,rz+wide+.26,-.44),((0,y-.20,C[2]-.02),rx+wide+.24,rz+wide+.24,-.36),((0,y+.04,C[2]),rx+wide+.08,rz+wide+.10,-.32),((0,y+h*.5,(C[2]+C2[2])/2),rx2+wide,rz2+wide+.04,-.26),((0,y+h,C2[2]),rx2+wide+flare,rz2+wide+flare,-.24)]
    i=[((a,b-.02*0,c_),r-thick,q-thick,t) for (a,b,c_),r,q,t in rows[::-1]];rows=rows if deep else rows[2:];
    if deep and low is not None: p.ring(rows[:2],low,m,48,open_,wb=nw(p));rows=rows[1:]
    p.ring(rows+i[:2],c,m,48,open_,wb=nw(p))
def front(p,o,x0,lift,ys,tilt=0):
    """points down the front of a garment at x0"""
    q=o.p[(o.arm<.4)&(vn(o)[:,2]>.15)] if len(o.arm)==len(o.p) else o.p;r=[]
    for y in ys:
        x=x0+tilt*(ys[0]-y);d=(q[:,0]-x)**2+(q[:,1]-y)**2;k=np.argsort(d)[:6];w=1/(d[k]+1e-4);r.append([x,y,(q[k,2]*w).sum()/w.sum()+lift])
    return np.array(r)
def skirt(p,o,lo,c,m=CLOTH,open_=.0,flare=.05,q0=.56):
    """what hangs below the hips of a coat: round, not round each leg"""
    Y=lambda q:np.interp(q,[-3.69,.49,1.87],[p.J[KEEP.index('lowerleg01.L')][1],p.J[KEEP.index('upperleg01.L')][1],p.J[KEEP.index('spine03')][1]]);k=(o.arm<.3)&(abs(o.q[:,1]-q0-.08)<.12);P=o.p[k];A=np.arctan2(P[:,0],P[:,2]);R=np.hypot(P[:,0],P[:,2]);n=57;T=np.linspace(open_,2*np.pi-open_,n);r=np.array([np.median(R[abs((A-t+np.pi)%(2*np.pi)-np.pi)<.16]) for t in T]);
    for _ in range(3): r=np.concatenate([[r[0]],(r[:-2]+2*r[1:-1]+r[2:])/4,[r[-1]]])
    rows=9;V_=[];w=[]
    for j,q in enumerate(np.linspace(q0+.07,lo,rows)):
        d=q0-q;rr=r+.004+flare*max(0,d)+.020*max(0,d)*np.sin(T*9+.8)+.03*max(0,d)*np.cos(T*4);x,z=rr*np.sin(T),rr*np.cos(T);V_.append(np.stack([x,np.full(n,Y(q)),z],1));t=np.clip(d/1.7,0,1)*.75+.12;s=sm(-.9,.9,x);a=np.zeros((n,len(KEEP)));a[:,KEEP.index('root')]=1-t;a[:,KEEP.index('upperleg01.L')]=t*s;a[:,KEEP.index('upperleg01.R')]=t*(1-s);w.append(a)
    f=[]
    for j in range(rows-1):
        for i in range(n-1): a=j*n+i;f+=[[a,a+n,a+1],[a+1,a+n,a+n+1]]
    x=M(np.concatenate(V_),np.concatenate(w),f,rgb(c),m);g=vn(x);x=rim(x,.06);x.n=None;p.add(x);b=x.copy();b.f=b.f[:,::-1];b.p=b.p-np.concatenate([g,np.zeros((len(x.p)-len(g),3))])*.03;b.c=b.c*.6;p.add(b)
def jacket(p,c,c2=None,trim=None,m=CLOTH,lo=.35,off=.19,loose=.17,open_=None,stripe=None,sleeve=1.95,zip_=0xa8acb0,collar_=True,shoulder=None,rib=None,seed=0,fold=1,h=.46,pocket=True,band=None,chest=None,sm_=3):
    f=p.hole(5.62);low=lo;lo=max(lo,.56) if lo<.3 else lo
    if open_: 
        g=lambda q,a,r:np.minimum(f(q,a,r),np.where((q[:,2]>-.1)&(r<.5),abs(q[:,0])-np.interp(q[:,1],[0,2,4.6,5.6],open_),9))
    else: g=f
    o=p.cloth(lo=lo,sleeve=sleeve,off=off,loose=loose,smooth_=sm_,c=c,m=m,fold=fold,seed=seed,field=g);full=o
    if shoulder: o=p.two(o,lambda q,a,r:np.where(r>.5,.30-a,q[:,1]-4.55-.25*abs(q[:,0])),shoulder)
    if chest: o=p.two(o,lambda q,a,r:np.where(r<.5,np.minimum(q[:,1]-chest[1],chest[2]-q[:,1]),-1),chest[0])
    if stripe: o=p.two(o,lambda q,a,r:np.where(r>.5,.115-abs(np.arctan2(q[:,2]-np.interp(a,[0,1,2],ARM[:,2]),q[:,1]-np.interp(a,[0,1,2],ARM[:,1])+.0)*.55-.28),-1),stripe)
    if band: o=p.two(o,lambda q,a,r:np.where(r>.5,.10-abs(a-.62),-1),band)
    if rib: o=p.two(o,lambda q,a,r:np.where(r>.5,a-sleeve+.17,lo+.36-q[:,1]),rib)
    p.wear(o,.06 if low==lo else 0)
    if low<lo: skirt(p,full,low,c,m,np.interp(.5,[0,2],open_[:2])/1.25 if open_ else .0)
    ys=np.linspace(nb(p)-.62,p.J[0][1]*0+np.interp(lo+.02,[.49,1.87],[p.J[KEEP.index('upperleg01.L')][1],p.J[KEEP.index('spine03')][1]]),16)
    if zip_ is not None and not open_: q=front(p,full,0,.012,ys);p.tube(q,.035,0x0c0d0f,CLOTH,6,flat=.5);p.tube(q+[0,0,.016],.014,zip_,GLOSS,5,flat=.6)
    if pocket:
        for s in (1,-1): y=np.linspace(0,1,5);a=np.interp(1.9,[1.87,4.33],[p.J[KEEP.index('spine03')][1],p.J[KEEP.index('spine01')][1]]);q=np.array([front(p,full,s*(.62+.28*t),.010,[a-.75*t])[0] for t in y]);p.tube(q,.026,0x0c0d0f,CLOTH,5)
    if collar_: collar(p,trim if trim is not None else c,h,.30 if not open_ else .5,m=m,low=c)
    return full
def shirt(p,c,sleeve=.5,off=.10,lo=.2,h=5.66,v=0,m=CLOTH): o=p.cloth(lo=lo,sleeve=sleeve,off=off,loose=.06,smooth_=1,c=c,m=m,fold=.5,field=p.hole(h,v),fine=1);p.wear(o,.05);return o
def under(p,c,off=.10,h=5.66,v=0,m=CLOTH,lo=.5): 
    """only the part that shows in an open jacket"""
    hole=p.hole(h,v);o=p.cloth(lo=lo,off=off,loose=.06,smooth_=1,c=c,m=m,fold=.5,field=lambda q,a,r:np.minimum(hole(q,a,r),np.minimum(.80-abs(q[:,0]),np.where(r<.4,q[:,2]+.1,-1))));p.wear(o,0);return o
def trousers(p,c,m=CLOTH,lo=-7.55,loose=.20,off=.12,belt=0x15110e,side=None,knee=None,hi=1.15,fold=1):
    o=p.cloth(hi=hi,lo=lo,off=off,loose=loose,smooth_=2,c=c,m=m,fold=fold,legs=True,seed=3,field=lambda q,a,r:np.where(r>.4,-1.,9.))
    if side: o=p.two(o,lambda q,a,r:np.minimum(.13-abs(q[:,2]-np.interp(q[:,1],[-7.5,-3.7,.5],[-.05,.15,.05])),(abs(q[:,0])-np.interp(q[:,1],[-7.5,-3.7,.5],[2.2,1.6,1.1]))*2),side)
    if knee: o=p.two(o,lambda q,a,r:np.minimum(.75-abs(q[:,1]+3.6),q[:,2]-.25),knee)
    if belt is not None: o=p.two(o,lambda q,a,r:q[:,1]-hi+.28,belt,LEATHER)
    p.wear(o,.05)
def glasses(p,c=0x101114,r=.20,lens=0x9fb4be,round_=True,thick=.016):
    for s,e in ((1,p.ec[0]),(-1,p.ec[1])):
        A=np.linspace(0,2*np.pi,29);z=e[2]+p.er[0]+.16;k=1 if round_ else .82;q=np.stack([e[0]+s*.015+r*np.cos(A)*1.06,e[1]-.01+r*k*np.sin(A),z-.05*abs(np.cos(A))*(np.cos(A)*s>0)],1);p.tube(q,thick,c,GLOSS,6,bone='head')
        ex=abs(p.H[0])+p.earx()-.04;p.tube([[e[0]+s*(r+.02),e[1]+.06,z-.05],[s*ex,e[1]+.05,z-.45],[s*(ex+.02),e[1]+.02,p.H[2]-.75],[s*ex,e[1]-.16,p.H[2]-.95]],thick*.9,c,GLOSS,6,bone='head')
    z=p.ec[0][2]+p.er[0]+.17;x=p.ec[0][0]-r+.02;p.tube([[-x,p.H[1]+.04,z],[0,p.H[1]+.075,z+.02],[x,p.H[1]+.04,z]],thick,c,GLOSS,6,bone='head')
def dome(p,c,y0,lift=.10,m=CLOTH,tall=1.,back=0,c2=None,rows=9):
    """a cap or beanie that follows the skull; y0: height of its edge above the eyes"""
    f=p.hf;u,i=np.unique(f,return_inverse=True);q=p.v[u];n=p.hn[u];y=q[:,1]-p.H[1];d=y-y0+back*(q[:,2]-p.H[2]+1.);ear=(abs(q[:,0])>p.earx()+.02)&(y<.6);d=np.where(ear,-.2,d);t=sm(.2,1.2,y-y0);e=smooth(q,i.reshape(-1,3),3);z=M(e+n*(lift+.10*sm(0,.5,d))[:,None]+np.array([0,1,0])*(t*(tall-1))[:,None],W[u],i.reshape(-1,3),rgb(c),m);r=clip(z,d);r.n=None;k=vn(r);a=rim(r,.06);a.n=None;p.add(M(a.p,a.w,a.f,a.c,m,np.concatenate([k,k[:0]]) if len(a.p)==len(k) else vn(a)));return r
def brim(p,c,y0,L=.62,w=.80,down=.16,m=CLOTH,back=False,c2=None):
    C=p.centre();s=-1 if back else 1;rows=[];x=np.linspace(-1,1,21);q,_=p.skull();zf=q[(abs(q[:,0])<.2)&(abs(q[:,1]-p.H[1]-y0)<.25),2];zf=(zf.max() if s>0 else zf.min())+s*.08;P=[]
    for t in np.linspace(0,1,7): P.append(np.stack([x*w*(1-.10*t),p.H[1]+y0+.03-down*t-.16*x**2*(1+.2*t),zf+s*(-.52*x**2*(1-.35*t)+L*t*(1-.55*x**2))],1))
    P=np.concatenate(P);f=[]
    for j in range(6):
        for i in range(20): a=j*21+i;f+=[[a,a+1,a+21],[a+1,a+22,a+21]]
    for o,k in ((0,1),(-.035,.5)): p.add(M(P+[0,o,0],p.W1(len(P),'head'),f,rgb(c)*k,m))
def hood(p,c,m=CLOTH):
    y=nb(p)-.22;C,rx,rz=neck_at(p,y+.2);rows=[]
    for t in np.linspace(0,np.pi*1.55,9): r=.25;rows.append(((0,y+.16+r*np.sin(t)*.9,C[2]-.10-.0*t),rx+.34-r*np.cos(t)*.75,rz+.36-r*np.cos(t)*.8,-.42))
    p.ring(rows,c,m,44,.10,wb=nw(p))
    C2=np.array([0,y-.22,C[2]-rz-.42]);A=np.linspace(-1,1,15);P=[];
    for j,t in enumerate(np.linspace(0,1,8)): P.append(np.stack([A*(rx+.50)*(1-.62*t**2),np.full(15,y+.18-1.15*t)-.0*A,C[2]-rz*(1-.35*A**2)-.30-.34*np.sin(np.pi*min(1,t*.9+.12))*(1-.55*A**2)+.18*A**2],1))
    P=np.concatenate(P);f=[]
    for j in range(7):
        for i in range(14): a=j*15+i;f+=[[a,a+1,a+15],[a+1,a+16,a+15]]
    p.add(M(P,W[p.nearest(P)],f,rgb(c)*.95,m))
    for s in (1,-1): x=s*.20;q=front(p,p._top,x,.02,np.linspace(nb(p)-.75,nb(p)-2.0,7),0);p.tube(q,.022,0xd8d8d0,CLOTH,5)
def phones(p,c=0xe85aa0,c2=0x1a1a1f):
    e=p.earx()+.36;y=p.H[1]-.20;z=p.H[2]-.86;top=p.v[np.unique(p.hf),1].max()+.16;A=np.linspace(0,np.pi,21);p.tube(np.stack([np.cos(A)*(e+.05),y+.1+np.sin(A)*(top-y-.1),np.full(21,z-.06)],1),.062,c2,GLOSS,8,bone='head',flat=1.5)
    for s in (1,-1):
        for r,w,k,cc in ((.30,.10,.02,c2),(.27,.15,.10,c),(.16,.19,.14,c2)): B=np.linspace(0,2*np.pi,24,endpoint=False);P=np.concatenate([[[s*(e-.10+k),y+r*1.15*np.sin(b),z+r*np.cos(b)] for b in B],[[s*(e-.10+k+w),y+r*1.05*np.sin(b),z+r*.92*np.cos(b)] for b in B],[[s*(e-.08+k+w),y,z]]]);f=[[i,(i+1)%24,24+i] for i in range(24)]+[[(i+1)%24,24+(i+1)%24,24+i] for i in range(24)]+[[24+i,24+(i+1)%24,48] for i in range(24)];p.add(M(P,p.W1(len(P),'head'),f,rgb(cc),GLOSS))
def scarf(p,c,m=CLOTH):
    y=nb(p)-.22;C,rx,rz=neck_at(p,y+.3)
    for q,(dy,r,o) in enumerate(((0,.21,.10),(.25,.17,.0))):
        n=48;A=np.linspace(0,2*np.pi,n,endpoint=False);P=[]
        for t in np.linspace(-np.pi,np.pi,11)[:-1]: k=r*(1+.16*np.sin(A*3+q*2)+.10*np.sin(A*7+t*2+q));R=1+np.cos(t);P.append(np.stack([(rx+o-.04+k*R*.85)*np.sin(A),y+dy+k*np.sin(t)-.30*np.cos(A)+.03*np.sin(A*5+q*3),C[2]+(rz+o-.02+k*R*.85)*np.cos(A)],1))
        P=np.concatenate(P);f=[]
        for j in range(10):
            for i in range(n): a=j*n+i;b=j*n+(i+1)%n;a2=((j+1)%10)*n+i;b2=((j+1)%10)*n+(i+1)%n;f+=[[a,b,a2],[b,b2,a2]]
        p.add(M(P,nw(p)(P),f,rgb(c)*(1-.08*q),m))
    for s,L in ((.10,1.5),(-.16,1.15)):
        t=front(p,p._top,s,.10,np.linspace(y-.30,y-.30-L,8),-.05);p.tube(t,np.linspace(.15,.24,8),rgb2(c),m,10,flat=.28)
def lapels(p,o,c,c2):
    for s in (1,-1):
        ys=np.linspace(nb(p)-.34,nb(p)-3.05,10);t=np.linspace(0,1,10);a=np.interp(ys,[nb(p)-3.05,nb(p)-.15],[.10,.72])*s;w=.62*np.sin(np.pi*np.clip(t*.92+.10,0,1))**.6+.02;q=o.p[(vn(o)[:,2]>.05)];P=[]
        for k in (0,.5,1):
            for i in range(10): x=a[i]+s*w[i]*k;d=(q[:,0]-x)**2+(q[:,1]-ys[i])**2;j=d.argmin();P.append([x,ys[i]+.10*k*(t[i]<.3),q[j,2]+.055-.02*k])
        f=[]
        for j in range(2):
            for i in range(9): b=j*10+i;f+=[[b,b+10,b+1],[b+1,b+10,b+11]]
        P=np.array(P);p.add(M(P,W[p.nearest(P)],f,rgb(c),CLOTH))
def tie(p,o,c):
    ys=np.linspace(nb(p)-.35,nb(p)-3.3,9);q=front(p,o,0,.05,ys);w=np.interp(np.linspace(0,1,9),[0,.08,1],[.13,.09,.19]);P=np.concatenate([q-np.stack([w,0*w,.03+0*w],1),q+[0,0,.02],q+np.stack([w,0*w,-.03+0*w],1)]);f=[]
    for j in range(2):
        for i in range(8): b=j*9+i;f+=[[b,b+9,b+1],[b+1,b+9,b+10]]
    p.add(M(P,W[p.nearest(P)],f,rgb(c),CLOTH));p.tube([q[0]+[0,.13,-.02],q[0]+[0,-.06,.02]],[.15,.10],c,CLOTH,8,flat=.7)
def badge(p,o,x,y,c=0xc9a23a): q=front(p,o,x,.03,[y])[0];A=np.linspace(0,2*np.pi,7);P=np.concatenate([[q+[0,0,.04]],[q+[.15*np.sin(a),.17*np.cos(a),0] for a in A]]);p.add(M(P,W[p.nearest(P)],[[0,i+1,i+2] for i in range(6)][::1],rgb(c),GLOSS))
swept=lambda x=.3,top=.9:(lambda q,n:np.stack([q[:,0]*.5+x,np.where(q[:,1]>top,.1,-.9),np.where(q[:,1]>top,.1-.5*(q[:,2]<-.8),-.35)],1))
backward=lambda q,n:np.stack([q[:,0]*.15,np.where(q[:,2]>-.5,.35,-.6),-np.ones(len(q))],1)
def part(px,wide=.84):
    def f(q,n):
        sd=np.sign(q[:,0]-px);face=(q[:,2]>-.62)&(abs(q[:,0])<wide);top=q[:,1]>.95
        return np.stack([np.where(face,sd*1.5,np.where(top,sd*1.0,sd*.10)),np.where(face,-.30,np.where(top,-.15,-1.)),np.where(face,-.75,np.where(top,-.25,-.06))],1)
    return f
down=lambda q,n:np.stack([q[:,0]*.2,-np.ones(len(q)),-.12-.0*q[:,2]],1)
C={}
def person(f): C[f.__name__]=f;return f
S_ASIA=(.62,.06,.32)
@person
def veer():
    p=Person('veer',3,sex=1,age=.0,race=S_ASIA,muscle=.62,weight=.45,height=.62,face={'chin-width-incr':.3,'nose-hump-incr':.2,'*-cheek-bones-incr':.3});p.setline();H=0x17110e;p.skin(0xb08062,stubble=.45,hair=H);p.eyes(0x3d2413);p.brows(H,1.15,.5);p.lashes()
    p.hair(H,820,.80,swept(.35),lift=.45,width=.10,rows=4,lenf=lambda q,n:.40+.65*sm(.6,1.0,q[:,1]));under(p,0xc9c7c0);p._top=o=jacket(p,0x1d2836,trim=0x151c28,open_=[.16,.20,.42,.55],band=0xd06a1c,rib=0x10151e,seed=1);trousers(p,0x23262e,knee=None);p.shoes();return p
@person
def tara():
    p=Person('tara',5,sex=0,age=.06,race=S_ASIA,muscle=.55,weight=.42,height=.66,face={'nose-hump-incr':.15,'*-cheek-bones-incr':.5,'mouth-upperlip-volume-incr':.3,'chin-prominent-incr':.2});p.setline(up=.05,side=.2);H=0x15100d;p.skin(0xb08162,lips=0x9c5a4c,make=.35);p.eyes(0x42270f);p.brows(H,.72,.8);p.lashes(long=1.25)
    p.hair(H,760,3.4,part(.16),lift=.28,width=.16,rows=7,gravity=.6,wave=.06,lenf=lambda q,n:.75+.25*sm(.9,-.2,q[:,1]));under(p,0x1a1b1e);jacket(p,0x5c636b,trim=0x464c54,m=LEATHER,open_=[.14,.18,.40,.55],loose=.12,off=.20,shoulder=0x3a3f46,rib=0x3a3f46,seed=2);trousers(p,0x1b1e24,loose=.02,off=.09,lo=-6.35);p.shoes(c=0x1b1a1a,sole=0x26231f,lace=0x111111,boot=True);return p
@person
def pip():
    p=Person('pip',7,sex=0,age=.0,race=(.60,.15,.25),muscle=.45,weight=.5,height=.36,face={'head-round':.45,'*-cheek-volume-incr':.4,'nose-point-up':.4,'*-eye-scale-incr':.35,'mouth-angles-up':.3});p.setline(side=.1);H=0x1d130e;p.skin(0xa97554,lips=0xa4604f,neck=2.5);p.eyes(0x35200f);p.brows(H,.85,.7);p.lashes(long=1.1)
    p.hair(H,900,1.05,part(-.1),lift=.5,width=.12,rows=6,gravity=.35,curl=.7,lenf=lambda q,n:1.1-.15*q[:,1],vary=.2,maxy=.74);dome(p,0xb3381f,.66,.20,tall=1.02,back=-.16);shirt(p,0xe6dfd0,sleeve=.62,off=.13,lo=.9,h=5.85)
    o=p.cloth(hi=3.9,lo=-7.5,off=.34,waist=.0,loose=.10,smooth_=2,c=0x7a4a2c,fold=1,legs=True,seed=5,field=lambda q,a,r:np.where(r>.42,-1,np.maximum(1.4-q[:,1],np.minimum(1.12-abs(q[:,0]),np.where(q[:,2]>0,9,3.0-q[:,1])))));p._top=o;p.wear(o,.06)
    for s in (1,-1):
        v=p.v;t=np.linspace(0,1,13);k=np.array([s*.78,0,0]);P=[]
        y1=np.interp(3.9,[1.87,4.33],[p.J[KEEP.index('spine03')][1],p.J[KEEP.index('spine01')][1]])
        k=np.unique(p.bodyf);q=v[k];band=q[(abs(q[:,0]-s*.72)<.10)&(q[:,1]>y1-.15)&(q[:,1]<nb(p)+.2)];f_=band[band[:,2]>np.median(band[:,2])];a=np.arctan2(band[:,1]-(y1-.2),band[:,2]-.1);b=np.linspace(a.min(),a.max(),15);R=np.hypot(band[:,1]-(y1-.2),band[:,2]-.1);P=[[s*.72,y1-.2+np.sin(x)*(R[abs(a-x)<.2].max(initial=1.)+.12),.1+np.cos(x)*(R[abs(a-x)<.2].max(initial=1.)+.12)] for x in b];p.tube(P,.10,0x6a3f25,CLOTH,6,flat=.35)
    p.shoes(c=0x3a2c22,sole=0x8a6a44,lace=0xd8a040,boot=True);return p
@person
def bash():
    p=Person('bash',11,sex=1,age=.80,race=(.66,.10,.24),muscle=.6,weight=.72,height=.52,face={'nose-volume-incr':.5,'chin-width-incr':.5,'neck-double-incr':.3});p.setline(up=.42,temple=.35);H=0x8f8a82;p.skin(0x9a6a4a,hair=H,old=.7,arms=True);p.eyes(0x2d1a0e,white=0xdcd3c8);p.brows(0x77716a,1.5,.2);p.lashes(long=.6)
    p.hair(H,620,.42,backward,lift=.3,width=.07,rows=4,gravity=.2,vary=.25);p.beard(H,950,.24);shirt(p,0x5f6b70,sleeve=1.05,off=.11,v=.3);p._top=o=p.cloth(lo=.2,off=.30,loose=.20,smooth_=2,c=0x3b352c,fold=1,field=lambda q,a,r:np.minimum(p.hole(5.5)(q,a,r),np.where(r>.5,.02-a,np.where(q[:,2]>0,abs(q[:,0])-np.interp(q[:,1],[0,2,4.6,5.6],[.5,.45,.5,.7]),9))));p.wear(o,.07);trousers(p,0x20242c,loose=.24);p.shoes(c=0x2a2320,sole=0x15120f,lace=0x51453a,boot=True);return p
@person
def dsouza():
    p=Person('dsouza',13,sex=0,age=.34,race=(.62,.14,.24),muscle=.6,weight=.5,height=.6,face={'head-square':.3,'nose-hump-incr':.3,'*-cheek-bones-incr':.5,'chin-prominent-incr':.3});p.setline(side=.1);H=0x14100e;p.skin(0x9c6a4b,lips=0x8a5043,old=.3,make=.15);p.eyes(0x2c190d);p.brows(H,.95,.6);p.lashes()
    p.hair(H,620,.95,backward,lift=.12,width=.11,rows=5,gravity=.1,clear=.03);bun(p,H);police(p,0x1c2a44,cap=True);return p
def bun(p,H,r=.36,at=(0,.15,-.30)):
    q,_=p.skull();b=q[q[:,2].argmin()];c=np.array([0,p.H[1]+at[1],b[2]+.05]);k=240;a=p.rng.random(k)*6.28;t=p.rng.random(k)*np.pi;P=[];O=[]
    for u in np.linspace(-.5,.5,5): n=np.stack([np.sin(t)*np.cos(a+u),np.sin(t)*np.sin(a+u),-np.cos(t)*np.ones(k)],1);P.append(c+n*r*np.array([1,1,.72]));O.append(n)
    p.strand((np.stack(P,1),np.stack(O,1)),.10,p.tint(H,k),tip=.6)
def police(p,c,cap=True,coat=True):
    under(p,0xaebfd4,h=5.7);p._top=o=jacket(p,c,trim=c,loose=.16,open_=None,zip_=0xb9a050,rib=None,band=None,lo=.05,seed=4,h=.36);badge(p,o,.62,np.interp(3.9,[1.87,4.33],[p.J[KEEP.index('spine03')][1],p.J[KEEP.index('spine01')][1]]))
    trousers(p,0x141a26,loose=.14,side=0x2f4468);p.shoes(c=0x0c0c0e,sole=0x0a0a0a,lace=None,boot=True)
    if cap:
        q,_=p.skull();y=p.H[1]+.78;C=p.centre();m_=q[abs(q[:,1]-y)<.2];rx,rz,zc=abs(m_[:,0]).max()+.07,(m_[:,2].max()-m_[:,2].min())/2+.07,(m_[:,2].max()+m_[:,2].min())/2
        K=[((0,y-.16,zc),rx,rz,.02),((0,y+.16,zc),rx+.02,rz+.02,.06)];p.ring(K,0x0e1524,CLOTH,44,0,'head');K=[((0,y+.16,zc),rx+.02,rz+.02,.06),((0,y+.40,zc),rx+.24,rz+.24,.10),((0,y+.50,zc),rx+.22,rz+.22,.12),((0,y+.58,zc),rx*.6,rz*.6,.06),((0,y+.60,zc),.01,.01,0)];p.ring(K,0x18243c,CLOTH,44,0,'head');brim(p,0x08090c,.60,.42,.80,.20,GLOSS)
        A=np.linspace(0,2*np.pi,9);c0=np.array([0,y+.27,zc+rz+.14]);P=np.concatenate([[c0+[0,0,.05]],[c0+[.12*np.sin(a),.14*np.cos(a),0] for a in A]]);p.add(M(P,p.W1(10,'head'),[[0,i+1,i+2] for i in range(8)],rgb(0xd0ab48),GLOSS))
@person
def badge_():
    p=Person('badge',17,sex=1,age=.06,race=(1,0,0),muscle=.72,weight=.5,height=.68,face={'chin-width-incr':.6,'chin-cleft-incr':.6,'*-cheek-bones-incr':.3,'mouth-angles-up':.25});p.setline(temple=.08);H=0x6e4f2a;p.skin(0xd2a184,stubble=.25,hair=H);p.eyes(0x4b6f86);p.brows(0x5a4022,1.0,.4);p.lashes(0x3a2716)
    p.hair(H,820,.55,lambda q,n:np.stack([q[:,0]*.2-.15,np.where(q[:,1]>.9,.9,-.9),np.where(q[:,1]>.9,.15,-.3)],1),lift=.75,width=.08,rows=4,gravity=.05,stick=.2,lenf=lambda q,n:.38+.72*sm(.65,1.05,q[:,1]));under(p,0x17191c);p._top=jacket(p,0x2c3a30,trim=0x1f2a22,open_=[.14,.18,.38,.55],stripe=0xc9b45a,rib=0x1a231d,seed=6);trousers(p,0x1a1c20,loose=.12);p.shoes(c=0x24262a,sole=0xd8d8d2);return p
@person
def zero():
    p=Person('zero',19,sex=1,age=.22,race=(.72,.10,.18),muscle=.58,weight=.4,height=.72,face={'*-cheek-inner-decr':.5,'*-cheek-bones-incr':.7,'nose-greek-incr':.4,'chin-prominent-incr':.3,'head-oval':.3});p.setline(temple=.12);H=0x0c0b0c;p.skin(0xa98468,stubble=.35,hair=H,gloves=0x0a0a0b);p.eyes(0x59656b);p.brows(H,1.0,.35,low=.015);p.lashes()
    p.hair(H,820,.95,backward,lift=.25,width=.10,rows=5,gravity=.12,clear=.05,lenf=lambda q,n:.45+.6*sm(.4,.9,q[:,1]));p._top=jacket(p,0x0d0e10,m=LEATHER,zip_=0x6a6e74,loose=.10,off=.18,h=.66,lo=.15,seed=7);trousers(p,0x0b0c0e,loose=.06,off=.10);p.shoes(c=0x0c0c0d,sole=0x0c0c0d,lace=0x0c0c0d,boot=True);return p
@person
def marsh():
    p=Person('marsh',23,sex=1,age=.72,race=(1,0,0),muscle=.45,weight=.66,height=.62,face={'neck-double-incr':.3,'mouth-angles-up':.4,'nose-volume-incr':.3,'head-rectangular':.3});p.setline(up=.16,temple=.25);H=0xa9a7a3;p.skin(0xcf9f86,hair=H,old=.5,blush=.07);p.eyes(0x5f7480,white=0xdfd8d0);p.brows(0x8a8580,1.1,.3);p.lashes(0x5a5048,long=.6)
    p.hair(H,800,.80,lambda q,n:backward(q,n)+[.45,0,0],lift=.2,width=.09,rows=5,gravity=.1,clear=.04,vary=.12);s=under(p,0xe9ebee,h=5.9,off=.12,lo=1.5);collar(p,0xeef0f2,.30,.34,wide=.08,flare=.06,deep=False);tie(p,s,0x5a1620);p._top=o=jacket(p,0x3e434b,open_=[.05,.10,.48,.86],collar_=False,loose=.20,off=.24,lo=-.55,pocket=False,zip_=None,fold=.55,seed=8);lapels(p,o,0x343940,0);trousers(p,0x343940,loose=.16,fold=.5,lo=-7.7);p.shoes(c=0x1c1512,sole=0x0e0b0a,lace=0x120d0b,high=-.5);return p
@person
def biscuit():
    p=Person('biscuit',29,sex=1,age=.10,race=(.60,.18,.22),muscle=.45,weight=.95,height=.5,face={'head-round':.7,'*-cheek-volume-incr':.6,'mouth-angles-up':.5,'neck-double-incr':.5});p.setline();H=0x17110d;p.skin(0xa97252,stubble=.6,hair=H,blush=.11);p.eyes(0x33200f);p.brows(H,1.2,.6);p.lashes()
    p.hair(H,620,.45,down,lift=.4,width=.08,rows=4,curl=.5,maxy=.66);p.beard(H,520,.16);dome(p,0xd8641a,.70,.13,tall=1.04);brim(p,0xd8641a,.72,.58);p._top=jacket(p,0xc8581a,trim=0x2b2b2e,loose=.16,chest=(0xf0e6d2,3.1,3.75),rib=0x2b2b2e,zip_=0xf0e6d2,seed=9);trousers(p,0x2a2e36,loose=.22);p.shoes(c=0xe8e2d4,sole=0xd8641a);return p
def twin(p,c,c2,H):
    p._top=jacket(p,c,trim=c2,shoulder=c2,stripe=None,rib=c2,loose=.10,off=.18,zip_=0x2a2a2e,seed=10);trousers(p,0x1d2026,loose=.06,side=c2);p.shoes(c=0xe8e8e4,sole=c2)
@person
def tick():
    p=Person('tick',31,sex=0,age=.04,race=(.9,0,.1),muscle=.5,weight=.4,height=.5,face={'nose-point-up':.3,'chin-triangle':.5,'*-cheek-bones-incr':.5,'head-oval':.3});p.setline(side=.1);H=0x3a2114;p.skin(0xcb9a7e,lips=0xb06457,make=.3);p.eyes(0x4f6a48);p.brows(0x2f1b10,.75,.8);p.lashes(long=1.25)
    p.hair(H,950,1.75,part(-.22),lift=.22,width=.12,rows=7,gravity=.5,clear=.06,lenf=lambda q,n:.72+.45*sm(.1,1.,q[:,1]),tip=.25);twin(p,0xe4e1d8,0xa8322a,H);return p
@person
def tock():
    p=Person('tock',33,sex=1,age=.04,race=(.9,0,.1),muscle=.5,weight=.42,height=.58,face={'chin-triangle':.4,'*-cheek-bones-incr':.5,'nose-point-up':.2,'head-oval':.3});p.setline();H=0x3a2114;p.skin(0xcb9a7e,stubble=.15,hair=H);p.eyes(0x4f6a48);p.brows(0x2f1b10,1.,.5);p.lashes()
    p.hair(H,820,.85,swept(-.5),lift=.4,width=.10,rows=4,lenf=lambda q,n:.40+.7*sm(.6,1.,q[:,1]));twin(p,0xa8322a,0xe4e1d8,H);return p
@person
def duchess():
    p=Person('duchess',37,sex=0,age=.66,race=(1,0,0),muscle=.5,weight=.42,height=.58,face={'*-cheek-bones-incr':.7,'nose-hump-incr':.3,'head-oval':.3});p.setline(side=.1);H=0xbdb7ac;p.skin(0xd0a086,lips=0x9e3a38,old=.2,make=.35,gloves=0x3a2214);p.eyes(0x4c6670);p.brows(0x857c70,.7,.9);p.lashes(0x2a2018,long=1.)
    p.hair(H,820,.95,lambda q,n:part(.2)(q,n)+[0,.3,-.5],lift=.4,width=.13,rows=6,gravity=.45,wave=.05,clear=.07,vary=.1,lenf=lambda q,n:.8+.3*sm(.4,1.,q[:,1]));p._top=o=jacket(p,0x6a5638,trim=0x4a3a26,collar_=False,loose=.14,lo=-.5,zip_=0x2a2018,seed=11);scarf(p,0x8a2320);trousers(p,0xcfc4ae,loose=.02,off=.09,lo=-6.35);p.shoes(c=0x3a2416,sole=0x1c120c,lace=None,boot=True);return p
@person
def hammer():
    p=Person('hammer',41,sex=1,age=.40,race=(1,0,0),muscle=.95,weight=.78,height=.86,face={'chin-width-incr':.9,'head-square':.7,'nose-volume-incr':.5,'nose-hump-incr':.4,'neck-scale-horiz-incr':.5});p.setline(up=.05,temple=.1);H=0x2e2620;p.skin(0xc2937a,stubble=.9,hair=H,old=.4);p.eyes(0x5b6a70);p.brows(H,1.5,.1,low=.02);p.lashes(long=.6);p.cap(H,.03);p.hair(H,700,.16,down,lift=.7,width=.05,rows=3);p.beard(H,1000,.20)
    under(p,0x6a6c6a,h=5.72);p._top=jacket(p,0x17181a,trim=0x17181a,m=LEATHER,open_=[.35,.38,.55,.70],loose=.20,rib=None,seed=12);trousers(p,0x2b3340,loose=.20);p.shoes(c=0x4a3422,sole=0x16110d,lace=0x8a7040,boot=True);return p
@person
def neon():
    p=Person('neon',43,sex=0,age=.0,race=(.66,.06,.28),muscle=.5,weight=.42,height=.5,face={'mouth-upperlip-volume-incr':.5,'mouth-lowerlip-volume-incr':.4,'*-eye-scale-incr':.3,'*-cheek-bones-incr':.5,'chin-triangle':.3});p.setline(side=.15);H=0x1c1218;p.skin(0xb98567,lips=0xc2476e,make=.7);p.eyes(0x5a3a1c);p.brows(0x1a1014,.8,.9);p.lashes(long=1.5)
    n=p.rng.bit_generator.state;p.hair(H,520,2.3,part(.05),lift=.25,width=.15,rows=7,gravity=.6,clear=.05,tip=.3);p.hair(0xe0509a,330,2.45,part(.05),lift=.27,width=.14,rows=7,gravity=.6,clear=.08,tip=.3,cap=.02,lenf=lambda q,n:1+0*q[:,0]);phones(p);under(p,0x121216,lo=1.9);p._top=jacket(p,0xd8dade,trim=0xe0509a,stripe=0xe0509a,rib=0xe0509a,open_=[.10,.16,.42,.55],loose=.22,lo=.9,seed=13);trousers(p,0x16161c,loose=.14,side=0xe0509a);p.shoes(c=0xf2f2f2,sole=0xe0509a,lace=0xe0509a);return p
@person
def professor():
    p=Person('professor',47,sex=1,age=.46,race=(0,1,0),muscle=.45,weight=.45,height=.64,face={'head-oval':.5});p.setline(up=.14,temple=.15);H=0x2b2826;p.skin(0x5f3d2a,hair=H,stubble=.7,lips=0x5a352c,blush=.04);p.eyes(0x1e120b,white=0xdcd4ca);p.brows(0x1c1816,1.0,.4);p.lashes(0x0c0908,.7);p.cap(H,.07);p.hair(H,1000,.14,lambda q,n:n*0+[0,.1,0],lift=1.,width=.05,rows=3,curl=.9,gravity=0,stick=0,vary=.35);p.beard(H,700,.07)
    glasses(p);s=under(p,0x7d93a6,h=5.85,off=.13);collar(p,0x8aa0b2,.28,.36,wide=.08,flare=.07,deep=False);p._top=o=jacket(p,0xc9ccd0,open_=[.16,.20,.50,.80],collar_=False,loose=.20,lo=-1.1,pocket=False,zip_=None,fold=.6,seed=14);lapels(p,o,0xbcc0c5,0);trousers(p,0x24262c,loose=.14,fold=.6);p.shoes(c=0x3a2a20,sole=0x15100c,lace=0x201610,high=-.5);return p
# ---- People of the street: nobody of the story --------------------------------------------------------------------------------
@person
def s_vendor():
    p=Person('s_vendor',61,sex=1,age=.62,race=(.66,.12,.22),muscle=.45,weight=.78,height=.42,face={'nose-volume-incr':.3,'head-round':.3,'neck-double-incr':.3});p.setline(up=.10,temple=.15);H=0x2a2522;p.skin(0x8d5f42,stubble=.35,hair=H,old=.45,arms=True);p.eyes(0x24150c,white=0xdcd3c8);p.brows(0x1f1a17,1.2,.3);p.lashes(long=.6)
    p.hair(H,480,.50,swept(.3),lift=.3,width=.11,rows=4,gravity=.2);shirt(p,0xb9a583,sleeve=1.1,off=.13,lo=-.35,v=.25);p._top=o=p.cloth(lo=.2,off=.24,loose=.10,smooth_=2,c=0x7a2f26,fold=.7,field=lambda q,a,r:np.minimum(p.hole(5.2)(q,a,r),np.where(r>.5,-1,np.where(q[:,2]>-.2,4.3-q[:,1],-1))));p.wear(o,.05);trousers(p,0x3a3d42,loose=.22);p.shoes(c=0x3a2a20,sole=0x15120f);return p
@person
def s_clerk():
    p=Person('s_clerk',63,sex=1,age=.24,race=(.70,.10,.20),muscle=.45,weight=.5,height=.60,face={'head-oval':.5,'nose-hump-incr':.3});p.setline(temple=.1);H=0x14100e;p.skin(0xa9785a,stubble=.25,hair=H);p.eyes(0x2c190d);p.brows(H,1.1,.5);p.lashes()
    p.hair(H,480,.62,swept(-.45),lift=.25,width=.12,rows=4);s=under(p,0xd6dde4,h=5.9,off=.12,lo=1.5);collar(p,0xdfe5ea,.30,.34,wide=.08,flare=.06,deep=False);tie(p,s,0x24405e);p._top=o=jacket(p,0x4a5058,open_=[.08,.14,.48,.84],collar_=False,loose=.18,off=.22,lo=-.9,pocket=False,zip_=None,fold=.6,seed=21);lapels(p,o,0x3f454d,0);trousers(p,0x23262c,loose=.15,fold=.6);p.shoes(c=0x1c1512,sole=0x0e0b0a,lace=0x120d0b,high=-.5);return p
@person
def s_student():
    p=Person('s_student',65,sex=1,age=.02,race=(.4,.25,.35),muscle=.45,weight=.38,height=.66,face={'head-oval':.3,'chin-triangle':.3});p.setline();H=0x17100d;p.skin(0x8f6146,hair=H,stubble=.1);p.eyes(0x26160c);p.brows(H,1.0,.5);p.lashes()
    p.hair(H,560,.55,down,lift=.8,width=.08,rows=4,curl=.7,gravity=.1);under(p,0x2a2c30);p._top=jacket(p,0x3d5a4a,trim=0x314a3c,open_=[.10,.14,.30,.50],rib=0x2c4236,loose=.26,seed=22);trousers(p,0x39465a,loose=.20);p.shoes(c=0xd8d4c8,sole=0xe8e6e0);return p
@person
def s_docker():
    p=Person('s_docker',67,sex=1,age=.36,race=(.55,.35,.10),muscle=.8,weight=.62,height=.60,face={'head-square':.5,'chin-width-incr':.4,'nose-volume-incr':.3});p.setline(temple=.1);H=0x15100d;p.skin(0x7d5339,stubble=.8,hair=H,old=.25);p.eyes(0x22130b,white=0xdcd4ca);p.brows(0x120e0c,1.3,.3);p.lashes(long=.6);p.cap(H,.03)
    p._top=jacket(p,0xc46a1e,trim=0x2a2e33,chest=(0xd9ddb0,2.9,3.35),band=0xd9ddb0,rib=0x2a2e33,loose=.20,lo=.1,seed=23);dome(p,0xd9c23a,.52,.20,m=RUBBER,tall=1.05);brim(p,0xd9c23a,.54,.30,.80,.05,RUBBER);trousers(p,0x2c3646,loose=.24);p.shoes(c=0x4a3422,sole=0x16110d,lace=0x8a7040,boot=True);return p
@person
def s_aunt():
    p=Person('s_aunt',69,sex=0,age=.62,race=(.68,.10,.22),muscle=.4,weight=.78,height=.42,face={'head-round':.5,'*-cheek-volume-incr':.4,'neck-double-incr':.3});p.setline(side=.1);H=0x3a3634;p.skin(0x9a694a,lips=0x8a4f45,old=.35);p.eyes(0x2c190d);p.brows(0x2a2522,.9,.5);p.lashes()
    p.hair(H,480,.95,backward,lift=.12,width=.12,rows=5,gravity=.1,clear=.03);bun(p,H);p._top=o=jacket(p,0x2f6a66,trim=0xc8953a,collar_=False,loose=.14,lo=-2.6,zip_=None,pocket=False,fold=.7,rib=0xc8953a,seed=24);scarf(p,0xb8702c);trousers(p,0xd2c7ae,loose=.14);p.shoes(c=0x5a3a22,sole=0x1c120c,lace=None,high=-.5);return p
@person
def s_coat():
    p=Person('s_coat',71,sex=0,age=.20,race=(.70,.05,.25),muscle=.48,weight=.45,height=.52,face={'head-oval':.4,'*-cheek-bones-incr':.3});p.setline(side=.12);H=0x15100d;p.skin(0xb08466,lips=0x9c5a4c,make=.25);p.eyes(0x3a2212);p.brows(H,.85,.7);p.lashes(long=1.1)
    p.hair(H,520,1.15,part(.12),lift=.2,width=.14,rows=6,gravity=.5,clear=.05,tip=.25);p._top=jacket(p,0xc9a02c,trim=0xb08a22,m=RUBBER,loose=.18,lo=-1.5,zip_=0x6a6456,fold=.6,seed=25);trousers(p,0x232a38,loose=.06,off=.10);p.shoes(c=0x1c1d20,sole=0x0e0e10,lace=None,boot=True);return p
if __name__=='__main__':
    import time;from PIL import Image
    for n in sys.argv[2:]:
        t=time.time();p=C[n]();m=p.done();o=[p.look(0,'face',520),p.look(42,'face',520),p.look(8,'full',520),p.look(160,'full',520)];im=Image.new('RGB',(sum(i.width for i in o),520));x=0
        for i in o: im.paste(i,(x,0));x+=i.width
        im.save(f'hum/p_{n}.png');print(n,len(m.p),len(m.f),round(time.time()-t,1))

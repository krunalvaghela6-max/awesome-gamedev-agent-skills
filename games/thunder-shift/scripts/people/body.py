"""A person from the CC0 base body of MakeHuman: shape targets, rig, pose. Everything below is our own code; only data is read."""
import numpy as np, json, glob, os, functools
import os;D=os.environ.get('MAKEHUMAN','makehuman')+'/data/'
V=[];UV=[];F=[];FU=[];G=[];g=''
for l in open(D+'3dobjs/base.obj'):
    p=l.split()
    if not p: continue
    if p[0]=='v': V.append([float(x) for x in p[1:4]])
    elif p[0]=='vt': UV.append([float(x) for x in p[1:3]])
    elif p[0]=='g': g=p[1]
    elif p[0]=='f':
        q=[x.split('/') for x in p[1:]]; F.append([int(a[0])-1 for a in q]); FU.append([int(a[1])-1 for a in q]); G.append(g)
V=np.array(V);UV=np.array(UV);F=[f if len(f)==4 else f+[f[2]] for f in F];F=np.array(F);G=np.array(G);N=len(V)
@functools.lru_cache(None)
def target(path):
    i=[];d=[]
    for l in open(D+'targets/'+path+'.target'):
        if l[0]=='#' or not l.strip(): continue
        p=l.split(); i.append(int(p[0])); d.append([float(x) for x in p[1:4]])
    return np.array(i,int),np.array(d).reshape(-1,3)
def add(v,path,w):
    if abs(w)<1e-4: return
    i,d=target(path); v[i]+=w*d
def mix2(**k): return [(n,w) for n,w in k.items() if w>0]
def shape(sex=1.,age=.25,muscle=.5,weight=.5,height=.5,race=(1,0,0),prop=.7,face={}):
    """sex 1 man 0 woman; age 0 young(25) .. 1 old(70); muscle/weight 0..1 (.5 average); race = caucasian, african, asian."""
    v=V.copy();S=[('male',sex),('female',1-sex)];A=[('young',1-age),('old',age)]
    lev=lambda x,n:[(('min','average','max')[i]+n,w) for i,w in enumerate((max(0,1-2*x),1-abs(2*x-1),max(0,2*x-1)))]
    for s,a in S:
        for g_,b in A:
            for r,c in zip(('caucasian','african','asian'),race): add(v,f'macrodetails/{r}-{s}-{g_}',a*b*c)
            for m,c in lev(muscle,'muscle'):
                for w_,d in lev(weight,'weight'):
                    w=a*b*c*d; add(v,f'macrodetails/universal-{s}-{g_}-{m}-{w_}',w)
                    if prop: add(v,f'macrodetails/proportions/{s}-{g_}-{m}-{w_}-idealproportions',w*prop)
                    h=abs(2*height-1)
                    if h: add(v,f'macrodetails/height/{s}-{g_}-{m}-{w_}-{"maxheight" if height>.5 else "minheight"}',w*h)
    for k,w in face.items():
        for q in (['l-'+k[2:],'r-'+k[2:]] if k.startswith('*-') else [k]):
            if '|' in q: a,b=q.split('|'); base,n=a,b
            d=[p for p in DIRS if os.path.exists(f'{D}targets/{p}/{q}.target')]
            if not d: raise KeyError(q)
            add(v,d[0]+'/'+q,w)
    return v
DIRS=['cheek','chin','ears','eyebrows','eyes','forehead','head','mouth','neck','nose','stomach','torso','hip','armslegs','breast','expression/units/caucasian']
RIG=json.load(open(D+'rigs/default.mhskel'));W_=json.load(open(D+'rigs/default_weights.mhw'))['weights']
# The bones a dressed person needs; everything finer goes to its parent.
KEEP=['root','spine03','spine01','neck01','head','jaw','eye.L','eye.R']+[b+s for s in ('.L','.R') for b in ('clavicle','upperarm01','lowerarm01','wrist','upperleg01','lowerleg01','foot')]+[f'finger{i}-{j}{s}' for s in ('.L','.R') for i in range(1,6) for j in (1,2,3)]
def up(b):
    while b and b not in KEEP: b=RIG['bones'][b]['parent']
    return b or 'root'
PAR=[KEEP.index(up(RIG['bones'][b]['parent'])) if RIG['bones'][b]['parent'] else -1 for b in KEEP]
W=np.zeros((N,len(KEEP)))
for b,l in W_.items():
    j=KEEP.index(up(b)) if b in RIG['bones'] else 0
    for i,w in l: W[i,j]+=w
W[W.sum(1)==0,0]=1;W/=W.sum(1,keepdims=True)
def joints(v):
    o=[]
    for b in KEEP:
        h=RIG['bones'][b]['head'];o.append(v[RIG['joints'][h]].mean(0))
    return np.array(o)
def tail(v,b): return v[RIG['joints'][RIG['bones'][b]['tail']]].mean(0)
def rot(axis,deg):
    a=np.radians(deg);x,y,z=np.array(axis,float)/np.linalg.norm(axis);c,s=np.cos(a),np.sin(a);C=1-c
    return np.array([[c+x*x*C,x*y*C-z*s,x*z*C+y*s],[y*x*C+z*s,c+y*y*C,y*z*C-x*s],[z*x*C-y*s,z*y*C+x*s,c+z*z*C]])
def pose(v,turn,W=W,J=None):
    """turn: bone -> 3x3 in world axes, applied about the joint, children follow."""
    J=joints(v) if J is None else J;R=[];T=[]
    for i,b in enumerate(KEEP):
        L=turn.get(b,np.eye(3));p=PAR[i]
        if p<0: R.append(L);T.append(J[i]-L@J[i])
        else:
            # world-axis turn about the moved joint
            q=R[p]@J[i]+T[p];r=L@R[p];R.append(r);T.append(q-r@J[i])
    R=np.array(R);T=np.array(T);return np.einsum('vb,bij,vj->vi',W,R,v)+W@T
def normals(v,f):
    a=v[f[:,0]];n=np.cross(v[f[:,2]]-a,v[f[:,-1]]-v[f[:,1]]);o=np.zeros_like(v)
    for k in range(f.shape[1]): np.add.at(o,f[:,k],n)
    return o/np.maximum(1e-9,np.linalg.norm(o,axis=1,keepdims=True))

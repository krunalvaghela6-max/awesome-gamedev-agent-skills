import os,sys,struct,gzip,base64,json;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));from people import *;OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'out');os.makedirs(OUT,exist_ok=True)
DC=ctypes.CDLL(os.path.join(os.path.dirname(os.path.abspath(__file__)),'dec.so'));DC.dec.argtypes=[ctypes.c_int]+[ctypes.c_void_p]*3+[ctypes.c_int,ctypes.c_void_p,ctypes.c_int,ctypes.c_float,ctypes.c_float]
MATS=[SKIN,4.32,HAIR,CLOTH,LEATHER,EYE,GLOSS,RUBBER]
def fewer(m,o,goal):
    p,n,c=[np.ascontiguousarray(x,np.float32) for x in (m.p,m.n,m.c)];f=np.ascontiguousarray(m.f,np.int32).copy();k=DC.dec(len(p),p.ctypes.data,n.ctypes.data,c.ctypes.data,len(f),f.ctypes.data,goal,.03,.003);f=f[:k];u,i=np.unique(f,return_inverse=True);return m.p[u],m.n[u],m.c[u],m.m[u],m.w[u],o[u],i.reshape(-1,3),(m.src[u] if hasattr(m,'src') else np.full(len(u),-1))
def octa(n):
    n=n/np.abs(n).sum(1,keepdims=True);x,y=n[:,0],n[:,1];a=np.where(n[:,2]<0,(1-abs(y))*np.where(x<0,-1,1),x);b=np.where(n[:,2]<0,(1-abs(x))*np.where(y<0,-1,1),y);return np.clip(np.round(np.stack([a,b],1)*127),-127,127).astype(int)
def spread3(v): v=v.astype(np.uint64);v=(v|v<<16)&0x0000ff0000ff;v=(v|v<<8)&0x00f00f00f00f;v=(v|v<<4)&0x0c30c30c30c3;v=(v|v<<2)&0x249249249249;return v
def d8(a): a=np.asarray(a).astype(int);return (np.diff(a,axis=0,prepend=a[:1]*0)&255).astype(np.uint8).T.tobytes()
def d16(a): a=np.asarray(a).astype(int);d=(np.diff(a,axis=0,prepend=a[:1]*0)+32768)%65536-32768;z=np.where(d<0,-2*d-1,2*d)&65535;z=z.T.ravel();return (z&255).astype(np.uint8).tobytes()+(z>>8).astype(np.uint8).tobytes()
POS=2000.
def mesh(L):
    k=np.cumsum([0]+[len(x[0]) for x in L]);p,n,c,m,w,o=[np.concatenate([x[i] for x in L]) for i in range(6)];src=np.concatenate([x[7] for x in L]);f=np.concatenate([x[6]+a for x,a in zip(L,k)])
    q=np.clip((p[f].mean(1)+10)*12,0,255).astype(int);key=spread3(q[:,0])|spread3(q[:,1])<<np.uint64(1)|spread3(q[:,2])<<np.uint64(2);f=f[np.argsort(key,kind='stable')]
    # corners in the order of first use
    fl=f.ravel();_,first=np.unique(fl,return_index=True);order=fl[np.sort(first)];new=np.empty(len(p),int);new[order]=np.arange(len(order));f=new[f];j=f.argmin(1);f=np.stack([f[np.arange(len(f)),(j+a)%3] for a in range(3)],1);p,n,c,m,w,o,src=[x[order] for x in (p,n,c,m,w,o,src)]
    c=c*np.sqrt(.25+.75*np.clip(o,0,1))[:,None];t=np.argsort(-w,1)[:,:3];v=np.take_along_axis(w,t,1);v=v/v.sum(1,keepdims=True);v=np.round(v*255).astype(int);t=np.where(v>0,t,0);mi=np.array([np.argmin([abs(x-y) for y in MATS]) for x in m])
    b=struct.pack('<II',len(p),len(f))+d16(np.round(p*POS))+d8(octa(n))+d8(np.round(c.clip(0,1)*255))+d8(mi[:,None])+d8(t)+d8(v[:,:2])+d16(f)+b''.join(morph(src,t) for t in MORPH);return b,len(p),len(f)
TG='expression/units/caucasian/'
def moved(names):
    d=np.zeros((N,3))
    for n in names: i,x=target(TG+n);d[i]+=x
    return d
MORPH=[moved(['eye-left-closure','eye-right-closure']),moved(['mouth-corner-puller'])]
def morph(src,t):
    d=np.where((src>=0)[:,None],t[src],0);k=np.where(np.abs(d).max(1)>.004)[0];return struct.pack('<H',len(k))+d16(k[:,None])+d8(np.round(d[k]*350).clip(-127,127))
def pack(p):
    sh=.45 if p.name.startswith('s_') else 1.;m=p.done();k=0;H=[];A=[];B=[];nh=0
    for x in p.parts:
        o=m.o[k:k+len(x.p)];nrm=m.n[k:k+len(x.p)];k+=len(x.p)
        if hasattr(x,'lock'):
            L=x.lock;q,r,_=L['P'].shape;a=o.reshape(q,r,2).mean(2);la=getattr(x,'lash',False);near=p.nearest(L['P'][:,0]) if la else None;H.append(struct.pack('<HBBBBB',q,r,KEEP.index(L['bone']),int(L['tip']*255),int(L['round']*255),int(la))+(d8(np.round(MORPH[0][near]*350).clip(-127,127)) if la else b'')+d16(np.round(L['P'].reshape(-1,3)*POS))+d8(octa(L['O'].reshape(-1,3)))+d8(np.round(np.sqrt(.25+.75*a.clip(0,1)).reshape(-1,1)*255))+d8(np.round(L['w'][:,None]*600).clip(1,255))+d8(np.round(L['c'].clip(0,1)*255)));nh+=q*r*2;continue
        if not len(x.f): continue
        y=x.copy();y.n=nrm;
        if hasattr(x,'src'): y.src=x.src
        sk=abs(x.m[0]-SKIN)<.03 and len(x.p)>3000;A.append(fewer(y,o,int(len(y.f)*sh*(.62 if sk else .40)) if len(y.f)>400 else len(y.f)));B.append(fewer(y,o,int(len(y.f)*(.5 if sh<1 else 1)*(.13 if sk else .09)) if len(y.f)>60 else len(y.f)))
    a,va,fa=mesh(A);b,vb,fb=mesh(B);raw=struct.pack('<HH',len(H),0)+np.round(p.J*POS).astype('<i2').tobytes()+struct.pack('<f',p.ground-.12)+b''.join(H);raw+=b'\0'*(-len(raw)%4);raw=struct.pack('<III',len(raw)+12,len(a),len(b))+raw+a+b;z=gzip.compress(raw,9,mtime=0);return z,(va,fa,vb,fb,nh,len(raw))
if __name__=='__main__':
    for n in sys.argv[1:]:
        z,i=pack(C[n]());open(f'{OUT}/{n.strip("_")}.gz','wb').write(z);print(n,'full',i[:2],'lite',i[2:4],'hair',i[4],'raw',i[5]//1024,'gz',len(z)//1024,flush=True)

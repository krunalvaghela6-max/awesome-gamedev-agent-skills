"""Poses from directions: the same sums as in the page (people.js). Every limb is pointed, so a pose fits everybody."""
from body import *;import numpy as np
U=lambda a:np.array(a,float)/np.linalg.norm(a)
def aim(a,b):
    a,b=U(a),U(b);c=a@b;v=np.cross(a,b);k=1/(1+c) if c>-.999 else 0;x,y,z=v;K=np.array([[0,-z,y],[z,0,-x],[-y,x,0]]);return np.eye(3)+K+K@K*k
def base(f,n): f=U(f);n=U(np.array(n,float)-f*(np.array(n,float)@f));return np.stack([f,n,np.cross(f,n)],1)
I_=KEEP.index
# side: +1 is the left (x>0)
STAND={'up':[.30,-1,-.05],'lo':[.10,-1,.30],'hand':[.02,-1,.20],'palm':[-1,-.05,-.25],'curl':.42,'th':[.03,-1,.02],'sh':[.02,-1,-.05],'foot':9,'spread':.25}
def solve(J,P):
    """P: {'L':{...},'R':{...},'root':(3x3),'spine','head'} -> global rotations and shifts for every bone"""
    n=len(KEEP);R=[None]*n;E=np.eye(3)
    root=P.get('root',E);chest=P.get('chest',root);head=P.get('head',chest);R[0]=root;R[I_('spine03')]=P.get('belly',(root+chest)/2);R[I_('spine01')]=chest;R[I_('neck01')]=P.get('neck',head);R[I_('head')]=head;R[I_('jaw')]=head;R[I_('eye.L')]=R[I_('eye.R')]=P.get('eyes',head)
    for s,k in ((1,'.L'),(-1,'.R')):
        q={**STAND,**P.get('LR'[s<0],{})};m=np.array([s,1,1.]);j=lambda b:J[I_(b+k)];d=lambda a,b:j(b)-j(a);g=lambda key:chest@(np.array(q[key],float)*m)
        lift=q.get('shrug',0);R[I_('clavicle'+k)]=chest@rot([0,0,1],s*(lift-6))
        R[I_('upperarm01'+k)]=aim(d('upperarm01','lowerarm01'),g('up'));A=R[I_('lowerarm01'+k)]=aim(d('lowerarm01','wrist'),g('lo'))
        mid=j('finger3-1')-j('wrist');kn=np.cross(j('finger5-1')-j('finger2-1'),mid)*s   # out of the palm
        H=base(g('hand'),g('palm'))@base(mid,kn).T;R[I_('wrist'+k)]=H
        # the forearm takes half the turn of the hand
        rel=H@A.T;f=U(g('lo'));t=np.cross(f,[0,0,1.]) if abs(f[2])<.9 else np.cross(f,[1.,0,0]);t=U(t);t2=rel@t;t2=t2-f*(t2@f);an=np.degrees(np.arctan2(np.cross(t,t2)@f,t@t2));R[I_('lowerarm01'+k)]=rot(f,an*.5)@A
        c3=U(j('finger3-3')-j('finger3-1'))
        for i in range(1,6):
            f1=U(j(f'finger{i}-3')-j(f'finger{i}-1'));K=U(kn);ax=U(np.cross(f1,K));clo=E if i==1 else aim(f1,f1*(1-.6)+c3*.6)
            G=H
            for a in (1,2,3): w=q['curl']*([0,38,55,40][a] if i>1 else [0,10,18,22][a])*(1+.10*(i-2) if i>1 else 1);G=G@rot(ax,w)@(clo if a==1 else E);R[I_(f'finger{i}-{a}{k}')]=G
        g2=lambda key:np.array(q[key],float)*m
        R[I_('upperleg01'+k)]=root@aim(d('upperleg01','lowerleg01'),g2('th'));R[I_('lowerleg01'+k)]=root@aim(d('lowerleg01','foot'),g2('sh'));R[I_('foot'+k)]=rot([0,1,0],s*q['foot'])@rot([1,0,0],q.get('toe',0))
    T=[None]*n
    for i in range(n): p=PAR[i];T[i]=(np.zeros(3) if p<0 else R[p]@J[i]+T[p]-R[i]@J[i])
    lo=min((R[I_(f'foot{k}')]@J[I_(f'foot{k}')]+T[I_(f'foot{k}')]-J[I_(f'foot{k}')])[1]-(P.get('toes',0)) for k in ('.L','.R'));T=np.array(T);T[:,1]-=lo;return np.array(R),T
rx=lambda a:rot([1,0,0],a);ry=lambda a:rot([0,1,0],a);rz=lambda a:rot([0,0,1],a)
def POSE(name):
    if name=='stand': return {'root':rz(-1.6)@ry(-3),'chest':rz(1.2)@ry(2)@rx(1),'head':ry(4)@rx(1),'L':{'th':[.10,-1,.10],'sh':[.07,-1,-.13],'foot':17,'up':[.26,-1,-.02],'lo':[.06,-1,.34]},'R':{'th':[.0,-1,-.02],'sh':[.01,-1,-.05],'up':[.30,-1,-.08]}}
    if name=='cheer': return {'root':rx(0),'chest':rx(-6),'head':rx(-10),'L':{'up':[.62,.95,.20],'lo':[-.05,1,.25],'hand':[0,1,.1],'palm':[-.6,0,1],'curl':1.5,'shrug':18},'R':{'up':[.75,.60,.25],'lo':[.05,1,.22],'hand':[0,1,.1],'palm':[-.6,0,1],'curl':1.5,'shrug':14}}
    if name=='give': return {'chest':ry(-6)@rx(3),'head':rx(5),'L':{'up':[.16,-1,.10],'lo':[-.20,.03,1],'hand':[-.10,0,1],'palm':[0,1,0],'curl':.35}}
    if name=='flask': return {'head':rx(8),'L':{'up':[.22,-1,.02],'lo':[-.50,-.18,1],'hand':[-.45,.0,1],'palm':[-1,.1,-.4],'curl':1.15},'R':{'up':[.22,-1,-.02],'lo':[-.50,.06,1],'hand':[-.45,.1,1],'palm':[-1,.1,-.4],'curl':1.15}}
    if name=='stick': return {'root':rz(-1.5),'chest':rz(1)@rx(3),'head':rx(2),'L':{'up':[.30,-1,-.10],'lo':[.16,-1,.46],'hand':[.05,-.75,.6],'palm':[-.25,-.8,-.6],'curl':1.2}}
    u=name/8*2*np.pi;o={'root':ry(5*np.sin(u)),'chest':ry(-5*np.sin(u))@rx(3),'head':rx(2)}
    for s,k in ((1,'L'),(-1,'R')):
        a=u+(np.pi if s>0 else 0);S,C=np.sin(a),np.cos(a);bend=max(0,C)*.80+max(0,-S)*.22;th=.10+.42*S+.10*max(0,C);o[k]={'th':[.0,-1,th],'sh':[.0,-1,np.tan(np.arctan(th)-bend)],'foot':7,'toe':(-14*max(0,S)+24*max(0,-S)*(1 if C<.3 else .4)),'up':[.20,-1,-.06-.42*S],'lo':[.02,-1,.28-.42*S],'curl':.55}
    return o

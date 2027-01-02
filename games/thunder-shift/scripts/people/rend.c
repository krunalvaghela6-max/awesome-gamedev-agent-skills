#include <math.h>
#include <stdlib.h>
/* quick look: p = screen x,y and depth; n normals in view; c linear colour; g gloss */
void rend(int W,int H,int nv,const float*p,const float*n,const float*c,const float*g,int nt,const int*t,float*im){
 float*z=malloc(W*H*4);for(int i=0;i<W*H;i++)z[i]=-1e9;float L[3]={.42f,.52f,.74f},R[3]={-.75f,.25f,-.35f},HV[3];float l=sqrtf(L[0]*L[0]+L[1]*L[1]+(L[2]+1)*(L[2]+1));HV[0]=L[0]/l;HV[1]=L[1]/l;HV[2]=(L[2]+1)/l;
 for(int i=0;i<nt;i++){const int*q=t+3*i;const float*A=p+3*q[0],*B=p+3*q[1],*C=p+3*q[2];float e=(B[0]-A[0])*(C[1]-A[1])-(C[0]-A[0])*(B[1]-A[1]);if(fabsf(e)<1e-7)continue;
  int x0=fmaxf(0,fminf(A[0],fminf(B[0],C[0]))),x1=fminf(W-1,fmaxf(A[0],fmaxf(B[0],C[0]))+1),y0=fmaxf(0,fminf(A[1],fminf(B[1],C[1]))),y1=fminf(H-1,fmaxf(A[1],fmaxf(B[1],C[1]))+1);
  for(int Y=y0;Y<=y1;Y++)for(int X=x0;X<=x1;X++){float u=((X-A[0])*(C[1]-A[1])-(C[0]-A[0])*(Y-A[1]))/e,w=((B[0]-A[0])*(Y-A[1])-(X-A[0])*(B[1]-A[1]))/e;if(u<0||w<0||u+w>1)continue;float h=A[2]+u*(B[2]-A[2])+w*(C[2]-A[2]);if(h<=z[Y*W+X])continue;z[Y*W+X]=h;float a=1-u-w,N[3],K[3],G=a*g[q[0]]+u*g[q[1]]+w*g[q[2]];
   for(int k=0;k<3;k++){N[k]=a*n[3*q[0]+k]+u*n[3*q[1]+k]+w*n[3*q[2]+k];K[k]=a*c[3*q[0]+k]+u*c[3*q[1]+k]+w*c[3*q[2]+k];}
   float m=sqrtf(N[0]*N[0]+N[1]*N[1]+N[2]*N[2])+1e-9;if(N[2]<0)m=-m;float d=0,r=0,s=0;for(int k=0;k<3;k++){N[k]/=m;d+=N[k]*L[k];r+=N[k]*R[k];s+=N[k]*HV[k];}
   float dif=.30f+.12f*N[1]+1.05f*(d>0?d:0)+.35f*(r>0?r:0),sp=powf(s>0?s:0,10+110*G)*(.05f+.9f*G*G);
   for(int k=0;k<3;k++)im[3*(Y*W+X)+k]=K[k]*dif+sp;}}
 free(z);}

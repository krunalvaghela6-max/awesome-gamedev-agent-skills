#include <math.h>
#include <stdlib.h>
#define S 420
/* How much of the sky each corner sees: depth pictures from many directions. */
void ao(int nv,const float*v,const float*n,int nt,const int*t,int nd,float eps,float*out){
 float*z=malloc(S*S*4),*p=malloc(nv*12),*w=calloc(nv,4);for(int i=0;i<nv;i++)out[i]=0;
 for(int d=0;d<nd;d++){
  float y=1-1.5f*(d+.5f)/nd,r=sqrtf(1-y*y),a=d*2.399963f,D[3]={r*cosf(a),y,r*sinf(a)},U[3]={-sinf(a),0,cosf(a)},T[3]={D[1]*U[2]-D[2]*U[1],D[2]*U[0]-D[0]*U[2],D[0]*U[1]-D[1]*U[0]};
  float lo[2]={1e9,1e9},hi[2]={-1e9,-1e9};
  for(int i=0;i<nv;i++){const float*q=v+3*i;p[3*i]=q[0]*U[0]+q[1]*U[1]+q[2]*U[2];p[3*i+1]=q[0]*T[0]+q[1]*T[1]+q[2]*T[2];p[3*i+2]=q[0]*D[0]+q[1]*D[1]+q[2]*D[2];for(int k=0;k<2;k++){if(p[3*i+k]<lo[k])lo[k]=p[3*i+k];if(p[3*i+k]>hi[k])hi[k]=p[3*i+k];}}
  float s=(S-3)/fmaxf(hi[0]-lo[0],hi[1]-lo[1]);for(int i=0;i<nv;i++){p[3*i]=(p[3*i]-lo[0])*s+1;p[3*i+1]=(p[3*i+1]-lo[1])*s+1;}
  for(int i=0;i<S*S;i++)z[i]=-1e9;
  for(int i=0;i<nt;i++){float*A=p+3*t[3*i],*B=p+3*t[3*i+1],*C=p+3*t[3*i+2];float e=(B[0]-A[0])*(C[1]-A[1])-(C[0]-A[0])*(B[1]-A[1]);if(fabsf(e)<1e-6)continue;
   int x0=fminf(A[0],fminf(B[0],C[0])),x1=fmaxf(A[0],fmaxf(B[0],C[0]))+1,y0=fminf(A[1],fminf(B[1],C[1])),y1=fmaxf(A[1],fmaxf(B[1],C[1]))+1;
   for(int Y=y0;Y<=y1;Y++)for(int X=x0;X<=x1;X++){float u=((X-A[0])*(C[1]-A[1])-(C[0]-A[0])*(Y-A[1]))/e,q=((B[0]-A[0])*(Y-A[1])-(X-A[0])*(B[1]-A[1]))/e;if(u<-.001||q<-.001||u+q>1.001)continue;float h=A[2]+u*(B[2]-A[2])+q*(C[2]-A[2]);if(h>z[Y*S+X])z[Y*S+X]=h;}}
  for(int i=0;i<nv;i++){const float*m=n+3*i;float c=m[0]*D[0]+m[1]*D[1]+m[2]*D[2];if(c<=.05f)continue;c+=.15f;w[i]+=c;int X=p[3*i]+.5f,Y=p[3*i+1]+.5f;float h=p[3*i+2]+eps;int g=0;for(int q=0;q<4;q++){int a_=(int)p[3*i]+(q&1),b=(int)p[3*i+1]+(q>>1);if(h>=z[b*S+a_])g++;}out[i]+=c*g*.25f;}
 }
 for(int i=0;i<nv;i++)out[i]=w[i]>0?out[i]/w[i]:.5f;free(z);free(p);free(w);
}

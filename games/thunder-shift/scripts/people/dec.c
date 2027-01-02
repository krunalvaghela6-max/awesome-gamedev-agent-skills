#include <math.h>
#include <stdlib.h>
#include <string.h>
/* half-edge collapse with error quadrics; corners on open edges stay. p,n,c: 3 floats a corner. f is changed in place, returns triangles left */
typedef struct{float e;int a,b,s;}H;static H*h;static int hn,hc;
static void push(H x){if(hn==hc){hc=hc?hc*2:1024;h=realloc(h,hc*sizeof(H));}int i=hn++;while(i&&h[(i-1)/2].e>x.e){h[i]=h[(i-1)/2];i=(i-1)/2;}h[i]=x;}
static H pop(void){H r=h[0],x=h[--hn];int i=0;for(;;){int k=2*i+1;if(k>=hn)break;if(k+1<hn&&h[k+1].e<h[k].e)k++;if(h[k].e>=x.e)break;h[i]=h[k];i=k;}h[i]=x;return r;}
typedef struct{int*t,n,c;}L;static void add(L*l,int x){if(l->n==l->c){l->c=l->c?l->c*2:8;l->t=realloc(l->t,l->c*4);}l->t[l->n++]=x;}
static void nor(const float*a,const float*b,const float*c,double*o){double u[3],v[3];for(int k=0;k<3;k++){u[k]=b[k]-a[k];v[k]=c[k]-a[k];}o[0]=u[1]*v[2]-u[2]*v[1];o[1]=u[2]*v[0]-u[0]*v[2];o[2]=u[0]*v[1]-u[1]*v[0];}
static float cost(const double*Q,const float*p,const float*n,const float*c,int a,int b,float kc,float kn){const double*q=Q+10*a,*r=Q+10*b;double x=p[3*b],y=p[3*b+1],z=p[3*b+2],s[10];for(int i=0;i<10;i++)s[i]=q[i]+r[i];
 double e=s[0]*x*x+2*s[1]*x*y+2*s[2]*x*z+2*s[3]*x+s[4]*y*y+2*s[5]*y*z+2*s[6]*y+s[7]*z*z+2*s[8]*z+s[9],d=0,m=0,l=0;for(int k=0;k<3;k++){double g=c[3*a+k]-c[3*b+k],j=n[3*a+k]-n[3*b+k],w=p[3*a+k]-p[3*b+k];d+=g*g;m+=j*j;l+=w*w;}return fabs(e)+kc*d*l+kn*m*l+1e-6*l;}
int dec(int nv,const float*p,const float*n,const float*c,int nt,int*f,int goal,float kc,float kn){
 double*Q=calloc(nv*10,8);char*lock=calloc(nv,1),*dead=calloc(nt,1);int*ver=calloc(nv,4),*to=malloc(nv*4);L*T=calloc(nv,sizeof(L));hn=0;for(int i=0;i<nv;i++)to[i]=i;
 for(int i=0;i<nt;i++){int*t=f+3*i;double o[3];nor(p+3*t[0],p+3*t[1],p+3*t[2],o);double l=sqrt(o[0]*o[0]+o[1]*o[1]+o[2]*o[2]);double w=l;if(l<1e-12)l=1;for(int k=0;k<3;k++)o[k]/=l;double d=-(o[0]*p[3*t[0]]+o[1]*p[3*t[0]+1]+o[2]*p[3*t[0]+2]),q[10]={o[0]*o[0],o[0]*o[1],o[0]*o[2],o[0]*d,o[1]*o[1],o[1]*o[2],o[1]*d,o[2]*o[2],o[2]*d,d*d};for(int k=0;k<3;k++){for(int j=0;j<10;j++)Q[10*t[k]+j]+=q[j]*w;add(T+t[k],i);}}
 for(int i=0;i<nt;i++)for(int k=0;k<3;k++){int a=f[3*i+k],b=f[3*i+(k+1)%3],m=0;for(int j=0;j<T[a].n;j++){int*t=f+3*T[a].t[j];if(t[0]==b||t[1]==b||t[2]==b)m++;}if(m!=2)lock[a]=lock[b]=1;}
 for(int i=0;i<nt;i++)for(int k=0;k<3;k++){int a=f[3*i+k],b=f[3*i+(k+1)%3];if(!lock[a]){H x={cost(Q,p,n,c,a,b,kc,kn),a,b,0};push(x);}if(!lock[b]){H x={cost(Q,p,n,c,b,a,kc,kn),b,a,0};push(x);}}
 int left=nt;while(left>goal&&hn){H x=pop();int a=x.a,b=x.b;if(to[a]!=a||to[b]!=b||x.s!=ver[a]+ver[b])continue;int ok=1,sh=0;
  for(int j=0;j<T[a].n&&ok;j++){int i=T[a].t[j];if(dead[i])continue;int*t=f+3*i,u[3]={t[0],t[1],t[2]};if(t[0]==b||t[1]==b||t[2]==b){sh++;continue;}double o[3],q[3];nor(p+3*t[0],p+3*t[1],p+3*t[2],o);for(int k=0;k<3;k++)if(u[k]==a)u[k]=b;nor(p+3*u[0],p+3*u[1],p+3*u[2],q);double d=o[0]*q[0]+o[1]*q[1]+o[2]*q[2],l=sqrt((o[0]*o[0]+o[1]*o[1]+o[2]*o[2])*(q[0]*q[0]+q[1]*q[1]+q[2]*q[2]));if(d<.5*l||l<1e-14)ok=0;}
  if(!ok||sh!=2)continue;
  /* link condition: common neighbours must be exactly two */
  {int com=0;for(int j=0;j<T[a].n;j++){int i=T[a].t[j];if(dead[i])continue;for(int k=0;k<3;k++){int w=f[3*i+k];if(w==a||w==b)continue;int seen=0;for(int y=0;y<j;y++){int i2=T[a].t[y];if(!dead[i2]&&(f[3*i2]==w||f[3*i2+1]==w||f[3*i2+2]==w))seen=1;}if(seen)continue;for(int y=0;y<T[b].n;y++){int i2=T[b].t[y];if(!dead[i2]&&(f[3*i2]==w||f[3*i2+1]==w||f[3*i2+2]==w)){com++;break;}}}}if(com!=2)continue;}
  for(int j=0;j<T[a].n;j++){int i=T[a].t[j];if(dead[i])continue;int*t=f+3*i;if(t[0]==b||t[1]==b||t[2]==b){dead[i]=1;left--;continue;}for(int k=0;k<3;k++)if(t[k]==a)t[k]=b;add(T+b,i);}
  to[a]=b;ver[b]++;for(int j=0;j<10;j++)Q[10*b+j]+=Q[10*a+j];
  for(int j=0;j<T[b].n;j++){int i=T[b].t[j];if(dead[i])continue;for(int k=0;k<3;k++){int w=f[3*i+k];if(w==b)continue;if(!lock[b]){H y={cost(Q,p,n,c,b,w,kc,kn),b,w,ver[b]+ver[w]};push(y);}if(!lock[w]){H y={cost(Q,p,n,c,w,b,kc,kn),w,b,ver[b]+ver[w]};push(y);}}}
 }
 int k=0;for(int i=0;i<nt;i++)if(!dead[i]){memmove(f+3*k,f+3*i,12);k++;}for(int i=0;i<nv;i++)free(T[i].t);free(T);free(Q);free(lock);free(dead);free(ver);free(to);return k;}

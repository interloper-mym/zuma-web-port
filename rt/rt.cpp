#include "ppc.h"
alignas(16) Ctx C;int budget;
extern const Fn fns[];
#include "conf.h"
u32 tab[TN];
extern "C" __attribute__((export_name("ctx")))void*x_ctx(){return &C;}
extern "C" __attribute__((export_name("tab")))void*x_tab(){return tab;}
extern "C" __attribute__((export_name("bud")))void*x_bud(){return &budget;}
extern "C" __attribute__((export_name("csize")))int x_cs(){return sizeof(Ctx);}
#ifdef PROF
u32 prof[1<<16];extern "C" __attribute__((export_name("prof")))void*x_prof(){return prof;}
#endif
// 0 = slice used up / yielded, 1 = pc not an entry point
extern "C" __attribute__((export_name("run")))int run(int n){budget=n;while(budget>0){u32 i=(C.pc-T0)>>2;if(i>=TN)return 1;u32 e=tab[i];if(e==~0u)return 1;budget--;
#ifdef PROF
prof[e>>16]++;
#endif
fns[e>>16](e&0xffff);}return 0;}
extern "C" void*memcpy(void*d,const void*s,__SIZE_TYPE__ n){u8*a=(u8*)d;const u8*b=(const u8*)s;while(n--)*a++=*b++;return d;}
extern "C" void*memset(void*d,int c,__SIZE_TYPE__ n){u8*a=(u8*)d;while(n--)*a++=(u8)c;return d;}
I u8 GB(V x,int g){union{V v;u8 b[16];}p;p.v=x;return p.b[g^3];}
void STVLX(u32 a,V x){for(int g=0,n=16-(a&15);g<n;g++)S8(a+g,GB(x,g));}
void STVRX(u32 a,V x){int s=a&15;for(int g=16-s;g<16;g++)S8((a&~15u)+g-16+s,GB(x,g));}
void STVEBX(u32 a,V x){S8(a,GB(x,a&15));}
void STVEHX(u32 a,V x){a&=~1u;S8(a,GB(x,a&15));S8(a+1,GB(x,(a&15)+1));}
void STVEWX(u32 a,V x){union{V v;u32 b[4];}p;p.v=x;S32(a&~3u,p.b[a>>2&3]);}
// log2/exp2 estimates (hardware gives ~5 bits log, 4 bits exp accuracy; these are better)
static float lg2(float x){if(!(x>0))return x==0?-__builtin_inff():__builtin_nanf("");u32 u=U3(x);int e=(int)(u>>23)-127;float m=F3((u&0x7fffff)|0x3f800000);if(m>1.41421356f){m*=.5f;e++;}double t=(m-1.0)/(m+1.0),q=t*t;return (float)(e+2.8853900817779268*t*(1+q*(1/3.0+q*(1/5.0+q*(1/7.0+q/9.0)))));}
static float ex2(float x){if(x!=x)return x;if(x>=128)return __builtin_inff();if(x<-126)return 0;float n=__builtin_floorf(x+.5f);double t=(x-n)*0.6931471805599453,r=1+t*(1+t/2*(1+t/3*(1+t/4*(1+t/5*(1+t/6)))));return (float)(r*F3((u32)((int)n+127)<<23));}
V VEXPTEFP(V b){union{V v;float f[4];}p;p.v=b;for(int i=0;i<4;i++)p.f[i]=ex2(p.f[i]);return p.v;}V VLOGEFP(V b){union{V v;float f[4];}p;p.v=b;for(int i=0;i<4;i++)p.f[i]=lg2(p.f[i]);return p.v;}
static float H2F(u32 h){u32 s=(h&0x8000)<<16,e=h>>10&31,m=h&1023;if(!e){return F3(s);}return F3(s|(e+112)<<23|m<<13);}
static u32 F2H(float f){u32 x=U3(f),s=x>>16&0x8000;int e=(int)(x>>23&255)-112;u32 m=x&0x7fffff;if(e<=0)return s;if(e>31)return s|0x7fff;return s|e<<10|m>>13;}
V VUPKD3D(V b,int imm){union{V v;u32 u[4];float f[4];}p,o;p.v=b;u32 w=p.u[3];switch(imm>>2){
case 0:o.u[0]=0x3f800000|(w>>16&255);o.u[1]=0x3f800000|(w>>8&255);o.u[2]=0x3f800000|(w&255);o.u[3]=0x3f800000|(w>>24);break;
case 1:o.u[0]=0x40400000+(s16)(w>>16);o.u[1]=0x40400000+(s16)w;o.f[2]=0;o.f[3]=1;break;
case 3:o.f[0]=H2F(w>>16);o.f[1]=H2F(w&65535);o.f[2]=0;o.f[3]=1;break;
case 5:o.f[0]=H2F(p.u[2]>>16);o.f[1]=H2F(p.u[2]&65535);o.f[2]=H2F(w>>16);o.f[3]=H2F(w&65535);break;
default:TRAP(0xE300|imm);return b;}return o.v;}
V VPKD3D(V d,V b,int type,int mask,int sh){union{V v;u32 u[4];float f[4];}p,o,q;p.v=b;q.v=d;o.u[0]=o.u[1]=o.u[2]=o.u[3]=0;
auto cl=[](u32 x,u32 lo,u32 hi){float f=F3(x);return !(f>F3(lo))?lo:f>F3(hi)?hi:x;};
switch(type){
case 0:{u32 c[4];for(int i=0;i<4;i++)c[i]=cl(p.u[i],0x3f800000,0x3f8000ff)&255;o.u[3]=c[3]<<24|c[0]<<16|c[1]<<8|c[2];break;}
case 1:{u32 c[2];for(int i=0;i<2;i++)c[i]=cl(p.u[i],0x403f8001,0x40407fff)&65535;o.u[3]=c[0]<<16|c[1];break;}
case 3:o.u[3]=F2H(p.f[0])<<16|F2H(p.f[1]);break;
case 5:o.u[2]=F2H(p.f[0])<<16|F2H(p.f[1]);o.u[3]=F2H(p.f[2])<<16|F2H(p.f[3]);break;
default:TRAP(0xE400|type);}
// xenia: mask picks how many words get in, shift picks where
if(mask==1)q.u[3-sh]=o.u[3];
else if(mask==2){if(sh<3){q.u[3-sh]=o.u[3];q.u[2-sh]=o.u[2];}else q.u[0]=o.u[3];}
else if(mask==3){if(sh==0){q.u[2]=o.u[2];q.u[3]=o.u[3];}else if(sh==1){q.u[1]=o.u[2];q.u[2]=o.u[3];}else if(sh==2){q.u[0]=o.u[2];q.u[1]=o.u[3];}else q.u[0]=o.u[3];}
return q.v;}
void HLE(u32 o){u32 a=(u32)r(3),me=L32((u32)r(13)+0x100);switch(o){
case 293:{s32 c=(s32)L32(a+16);if(c<0){S32(a+16,0);S32(a+24,me);S32(a+20,1);return;}if(L32(a+24)==me){S32(a+16,c+1);S32(a+20,L32(a+20)+1);return;}break;}
case 304:{s32 c=(s32)L32(a+16);u32 n=L32(a+20);if(n>1){S32(a+20,n-1);S32(a+16,c-1);return;}if(c==0){S32(a+20,0);S32(a+24,0);S32(a+16,-1);return;}break;}
}HLE_js(o);}

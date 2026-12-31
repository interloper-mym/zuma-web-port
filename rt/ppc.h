#pragma once
#include "simd.h"
typedef unsigned char u8;typedef unsigned short u16;typedef unsigned u32;typedef unsigned long long u64;typedef signed char s8;typedef short s16;typedef int s32;typedef long long s64;
// guest cell types: distinct enums so TBAA splits guest RAM from register file
enum class b8:u8{};enum class b16:u16{};enum class b32:u32{};enum class b64:u64{};
typedef v128_t V;
struct CRF{int lt,gt,eq,so;};
struct Ctx{u64 r[32];double f[32];V v[128];u64 ctr;CRF cr[8];u32 lr,pc,ca,so,fpscr,msr,resv,resvv;u64 pad;};
extern Ctx C;extern int budget;typedef void(*Fn)(u32);
extern "C"{
__attribute__((import_module("e"),import_name("hle")))void HLE_js(u32 ord);
__attribute__((import_module("e"),import_name("trap")))void TRAP(u32 a);
__attribute__((import_module("e"),import_name("tb")))double tb_js();}
void HLE(u32 ord);
#define r(n) C.r[n]
#define f(n) C.f[n]
#define v(n) C.v[n]
#define R1 ((u32)C.r[1])
#define I static inline __attribute__((always_inline))
#define M 0x1fffffffu
#define CB0(n) C.cr[n].lt
#define CB1(n) C.cr[n].gt
#define CB2(n) C.cr[n].eq
#define CB3(n) C.cr[n].so
I u64 L8(u32 a){return (u64)*(b8*)(a&M);}
I u64 L16(u32 a){return __builtin_bswap16((u16)*(b16*)(a&M));}
I u32 L32(u32 a){return __builtin_bswap32((u32)*(b32*)(a&M));}
I u64 L64(u32 a){return __builtin_bswap64((u64)*(b64*)(a&M));}
I void S8(u32 a,u64 x){*(b8*)(a&M)=(b8)(u8)x;}
I void S16(u32 a,u64 x){*(b16*)(a&M)=(b16)__builtin_bswap16((u16)x);}
I void S32(u32 a,u32 x){*(b32*)(a&M)=(b32)__builtin_bswap32(x);}
I void S64(u32 a,u64 x){*(b64*)(a&M)=(b64)__builtin_bswap64(x);}
I double D(u64 x){double d;__builtin_memcpy(&d,&x,8);return d;}
I u64 U(double d){u64 x;__builtin_memcpy(&x,&d,8);return x;}
I float F3(u32 x){float d;__builtin_memcpy(&d,&x,4);return d;}
I u32 U3(float d){u32 x;__builtin_memcpy(&x,&d,4);return x;}
I double LF32(u32 a){return (double)F3(L32(a));}
I double LF64(u32 a){return D(L64(a));}
I void SF32(u32 a,double d){S32(a,U3((float)d));}
I void SF64(u32 a,double d){S64(a,U(d));}
I u32 ROL32(u32 x,u32 n){return n?(x<<n)|(x>>(32-n)):x;}
I u64 ROL64(u64 x,u32 n){return n?(x<<n)|(x>>(64-n)):x;}
#define CMPX(n,T) I void CMP##n(int c,T a,T b){C.cr[c].lt=a<b;C.cr[c].gt=a>b;C.cr[c].eq=a==b;C.cr[c].so=C.so;}
CMPX(S,s64) CMPX(U,u64) CMPX(S,s32) CMPX(U,u32)
I void CMPU(int c,u32 a,u64 b){CMPU(c,a,(u32)b);}
I void CMPS(int c,s64 a,int b){CMPS(c,a,(s64)b);}
I void CR0(u64 x){CMPS(0,(s32)x,0);}
I void CR1(){}
I void FCMP(int c,double a,double b){C.cr[c].lt=a<b;C.cr[c].gt=a>b;C.cr[c].eq=a==b;C.cr[c].so=(a!=a)|(b!=b);}
I u32 CRGET(int k){CRF&c=C.cr[k];return c.lt<<3|c.gt<<2|c.eq<<1|c.so;}
I void CRSET(int k,u32 x){C.cr[k]=CRF{(int)(x>>3&1),(int)(x>>2&1),(int)(x>>1&1),(int)(x&1)};}
I u32 mfcr(){u32 x=0;for(int i=0;i<8;i++)x=x<<4|CRGET(i);return x;}
I u64 mftb(){return (u64)tb_js();}
I void TW_(u32 to,s64 a,s64 b,u32 pc,bool w){bool t=(to&16&&a<b)||(to&8&&a>b)||(to&4&&a==b)||(to&2&&(w?(u32)a<(u32)b:(u64)a<(u64)b))||(to&1&&(w?(u32)a>(u32)b:(u64)a>(u64)b));if(t){C.pc=pc;TRAP(pc|1);}}
I void TW(u32 to,s32 a,s32 b,u32 pc){TW_(to,a,b,pc,1);}
I void TW(u32 to,s64 a,s64 b,u32 pc){TW_(to,a,b,pc,0);}
I void TW(u32 to,s64 a,int b,u32 pc){TW_(to,a,b,pc,0);}
#define SC(a) TRAP(a)
I u64 lwarx(u32 a){C.resv=a;C.resvv=1;return L32(a);}
I u64 ldarx(u32 a){C.resv=a;C.resvv=1;return L64(a);}
I void stwcx(u32 a,u32 x){int k=C.resvv&&C.resv==a;if(k)S32(a,x);C.resvv=0;C.cr[0]=CRF{0,0,k,(int)C.so};}
I void stdcx(u32 a,u64 x){int k=C.resvv&&C.resv==a;if(k)S64(a,x);C.resvv=0;C.cr[0]=CRF{0,0,k,(int)C.so};}
I u64 ADDC(u64 a,u64 b,u32 c){u64 s=(u64)(u32)a+(u32)b+c;C.ca=(u32)(s>>32);return a+b+c;}
I u64 SRAW(u32 x,u32 n){s32 s=(s32)x;if(n>31){C.ca=s<0;return (u64)(s64)(s>>31);}C.ca=s<0&&(x&((1u<<n)-1));return (u64)(s64)(s>>n);}
I u64 SRAD(u64 x,u32 n){s64 s=(s64)x;if(n>63){C.ca=s<0;return (u64)(s>>63);}C.ca=s<0&&(x&((1ull<<n)-1));return (u64)(s>>n);}
I u64 CLZ32(u32 x){return x?__builtin_clz(x):32;}
I u64 CLZ64(u64 x){return x?__builtin_clzll(x):64;}
I u64 MULHDU(u64 a,u64 b){u64 al=(u32)a,ah=a>>32,bl=(u32)b,bh=b>>32,m=ah*bl+(al*bl>>32),n=al*bh+(u32)m;return ah*bh+(m>>32)+(n>>32);}
I u64 MULHD(u64 a,u64 b){return MULHDU(a,b)-((s64)a<0?b:0)-((s64)b<0?a:0);}
I u64 DIVW(s32 a,s32 b){return b==0||(b==-1&&a==(s32)0x80000000)?0:(u32)(a/b);}
I u64 DIVD(s64 a,s64 b){return b==0||(b==-1&&a==(s64)0x8000000000000000ull)?0:(u64)(a/b);}
I u64 FCTIW(double d){return (u64)(s64)__builtin_wasm_trunc_saturate_s_i32_f64(__builtin_rint(d));}
I u64 FCTIWZ(double d){return (u64)(s64)__builtin_wasm_trunc_saturate_s_i32_f64(d);}
I u64 FCTID(double d){return (u64)__builtin_wasm_trunc_saturate_s_i64_f64(__builtin_rint(d));}
I u64 FCTIDZ(double d){return (u64)__builtin_wasm_trunc_saturate_s_i64_f64(d);}
I void ZERO(u32 a,u32 n){a&=~(n-1);__builtin_memset((void*)(a&M),0,n);}
// ---- VMX. lanes: guest word i = lane i (native order); guest byte k = byte k^3; half k = half k^1
#define SH8(a,b,X) (V)__builtin_shufflevector((__i8x16)(a),(__i8x16)(b),X(0),X(1),X(2),X(3),X(4),X(5),X(6),X(7),X(8),X(9),X(10),X(11),X(12),X(13),X(14),X(15))
#define P3(p) ((p)^3)
I V BSW(V a){return SH8(a,a,P3);}
struct __attribute__((packed,aligned(1))) VM{V x;};
I V LVX(u32 a){return BSW(wasm_v128_load((void*)(a&M&~15u)));}
I void SVX(u32 a,V x){wasm_v128_store((void*)(a&M&~15u),BSW(x));}
I V IOTA(int n){return wasm_i8x16_add(wasm_i8x16_const(3,2,1,0,7,6,5,4,11,10,9,8,15,14,13,12),wasm_i8x16_splat((s8)n));}
I V LVSL(u32 a){return IOTA(a&15);}
I V LVSR(u32 a){return IOTA(16-(a&15));}
I V LVLX(u32 a){return wasm_i8x16_swizzle(wasm_v128_load((void*)(a&M&~15u)),IOTA(a&15));}
I V LVRX(u32 a){return wasm_i8x16_swizzle(wasm_v128_load((void*)(a&M&~15u)),IOTA((int)(a&15)-16));}
void STVLX(u32 a,V x);void STVRX(u32 a,V x);void STVEBX(u32 a,V x);void STVEHX(u32 a,V x);void STVEWX(u32 a,V x);
template<int n>I V SLDOI(V a,V b){
#define PS(p) ((((p)^3)+n)^3)
return SH8(a,b,PS);}
I V VPERM(V a,V b,V c){V i=wasm_v128_xor(wasm_v128_and(c,wasm_i8x16_splat(31)),wasm_i8x16_splat(3));return wasm_v128_or(wasm_i8x16_swizzle(a,i),wasm_i8x16_swizzle(b,wasm_i8x16_sub(i,wasm_i8x16_splat(16))));}
I V VSEL(V a,V b,V c){return wasm_v128_bitselect(b,a,c);}
I V VMADD(V a,V b,V c){return wasm_f32x4_add(wasm_f32x4_mul(a,b),c);}
I V VNMSUB(V a,V b,V c){return wasm_f32x4_sub(c,wasm_f32x4_mul(a,b));}
I V VMLADDUHM(V a,V b,V c){return wasm_i16x8_add(wasm_i16x8_mul(a,b),c);}
#define V2(N,E) I V N(V a,V b){return E;}
#define V1(N,E) I V N(V b){return E;}
V2(VCMPEQUB,wasm_i8x16_eq(a,b))V2(VCMPEQUH,wasm_i16x8_eq(a,b))V2(VCMPEQUW,wasm_i32x4_eq(a,b))V2(VCMPEQFP,wasm_f32x4_eq(a,b))V2(VCMPGEFP,wasm_f32x4_ge(a,b))V2(VCMPGTFP,wasm_f32x4_gt(a,b))
V2(VCMPGTUB,wasm_u8x16_gt(a,b))V2(VCMPGTUH,wasm_u16x8_gt(a,b))V2(VCMPGTUW,wasm_u32x4_gt(a,b))V2(VCMPGTSB,wasm_i8x16_gt(a,b))V2(VCMPGTSH,wasm_i16x8_gt(a,b))V2(VCMPGTSW,wasm_i32x4_gt(a,b))
V2(VCMPBFP,wasm_v128_or(wasm_v128_andnot(wasm_i32x4_splat(0x80000000),wasm_f32x4_le(a,b)),wasm_v128_andnot(wasm_i32x4_splat(0x40000000),wasm_f32x4_ge(a,wasm_f32x4_neg(b)))))
V2(VADDUBM,wasm_i8x16_add(a,b))V2(VADDUHM,wasm_i16x8_add(a,b))V2(VADDUWM,wasm_i32x4_add(a,b))V2(VSUBUBM,wasm_i8x16_sub(a,b))V2(VSUBUHM,wasm_i16x8_sub(a,b))V2(VSUBUWM,wasm_i32x4_sub(a,b))
V2(VADDUBS,wasm_u8x16_add_sat(a,b))V2(VADDUHS,wasm_u16x8_add_sat(a,b))V2(VADDSBS,wasm_i8x16_add_sat(a,b))V2(VADDSHS,wasm_i16x8_add_sat(a,b))V2(VSUBUBS,wasm_u8x16_sub_sat(a,b))V2(VSUBUHS,wasm_u16x8_sub_sat(a,b))V2(VSUBSHS,wasm_i16x8_sub_sat(a,b))
I V VADDUWS(V a,V b){V s=wasm_i32x4_add(a,b);return wasm_v128_or(s,wasm_u32x4_lt(s,a));}
I V VSUBUWS(V a,V b){return wasm_v128_and(wasm_i32x4_sub(a,b),wasm_u32x4_ge(a,b));}
I V VADDSWS(V a,V b){V s=wasm_i32x4_add(a,b),o=wasm_i32x4_shr(wasm_v128_and(wasm_v128_xor(a,s),wasm_v128_xor(b,s)),31);return wasm_v128_bitselect(wasm_v128_xor(wasm_i32x4_shr(a,31),wasm_i32x4_splat(0x7fffffff)),s,o);}
I V VSUBSWS(V a,V b){V s=wasm_i32x4_sub(a,b),o=wasm_i32x4_shr(wasm_v128_and(wasm_v128_xor(a,s),wasm_v128_xor(a,b)),31);return wasm_v128_bitselect(wasm_v128_xor(wasm_i32x4_shr(a,31),wasm_i32x4_splat(0x7fffffff)),s,o);}
V2(VADDFP,wasm_f32x4_add(a,b))V2(VSUBFP,wasm_f32x4_sub(a,b))V2(VMULFP,wasm_f32x4_mul(a,b))V2(VMAXFP,wasm_f32x4_max(a,b))V2(VMINFP,wasm_f32x4_min(a,b))
#define BH(p) ((((p)^3)&1?16:0)+((((p)^3)>>1)^3))
#define BL(p) ((((p)^3)&1?16:0)+(((((p)^3)>>1)+8)^3))
V2(VMRGHB,SH8(a,b,BH))V2(VMRGLB,SH8(a,b,BL))
#define SH16(a,b,X) (V)__builtin_shufflevector((__i16x8)(a),(__i16x8)(b),X(0),X(1),X(2),X(3),X(4),X(5),X(6),X(7))
#define HH(p) ((((p)^1)&1?8:0)+((((p)^1)>>1)^1))
#define HL(p) ((((p)^1)&1?8:0)+(((((p)^1)>>1)+4)^1))
V2(VMRGHH,SH16(a,b,HH))V2(VMRGLH,SH16(a,b,HL))V2(VMRGHW,wasm_i32x4_shuffle(a,b,0,4,1,5))V2(VMRGLW,wasm_i32x4_shuffle(a,b,2,6,3,7))
#define P2(p) ((p)^2)
#define P1(p) ((p)^1)
I V FXB(V a){return SH8(a,a,P2);} I V FXH(V a){return SH16(a,a,P1);}
#define LO8 wasm_i16x8_splat(255)
#define LO16 wasm_i32x4_splat(65535)
V2(VPKUHUM,FXB(wasm_u8x16_narrow_i16x8(wasm_v128_and(a,LO8),wasm_v128_and(b,LO8))))V2(VPKUWUM,FXH(wasm_u16x8_narrow_i32x4(wasm_v128_and(a,LO16),wasm_v128_and(b,LO16))))
V2(VPKUHUS,FXB(wasm_u8x16_narrow_i16x8(wasm_u16x8_min(a,LO8),wasm_u16x8_min(b,LO8))))V2(VPKUWUS,FXH(wasm_u16x8_narrow_i32x4(wasm_u32x4_min(a,LO16),wasm_u32x4_min(b,LO16))))
V2(VPKSHUS,FXB(wasm_u8x16_narrow_i16x8(a,b)))V2(VPKSWUS,FXH(wasm_u16x8_narrow_i32x4(a,b)))V2(VPKSHSS,FXB(wasm_i8x16_narrow_i16x8(a,b)))V2(VPKSWSS,FXH(wasm_i16x8_narrow_i32x4(a,b)))
V2(VAND,wasm_v128_and(a,b))V2(VANDC,wasm_v128_andnot(a,b))V2(VOR,wasm_v128_or(a,b))V2(VXOR,wasm_v128_xor(a,b))V2(VNOR,wasm_v128_not(wasm_v128_or(a,b)))
V2(VMAXUB,wasm_u8x16_max(a,b))V2(VMAXUH,wasm_u16x8_max(a,b))V2(VMAXUW,wasm_u32x4_max(a,b))V2(VMAXSB,wasm_i8x16_max(a,b))V2(VMAXSH,wasm_i16x8_max(a,b))V2(VMAXSW,wasm_i32x4_max(a,b))
V2(VMINUB,wasm_u8x16_min(a,b))V2(VMINUH,wasm_u16x8_min(a,b))V2(VMINUW,wasm_u32x4_min(a,b))V2(VMINSB,wasm_i8x16_min(a,b))V2(VMINSH,wasm_i16x8_min(a,b))V2(VMINSW,wasm_i32x4_min(a,b))
V2(VAVGUB,wasm_u8x16_avgr(a,b))V2(VAVGUH,wasm_u16x8_avgr(a,b))
#define LANE(N,T,K,E) I V N(V a,V b){union U_{V v;T x[16/sizeof(T)];}p,q;p.v=a;q.v=b;for(unsigned i=0;i<16/sizeof(T);i++){T x=p.x[i];u32 n=(u32)q.x[i]&K;p.x[i]=(T)(E);}return p.v;}
LANE(VSLB,u8,7,x<<n)LANE(VSLH,u16,15,x<<n)LANE(VSLW,u32,31,x<<n)LANE(VSRB,u8,7,x>>n)LANE(VSRH,u16,15,x>>n)LANE(VSRW,u32,31,x>>n)LANE(VSRAB,s8,7,x>>n)LANE(VSRAH,s16,15,x>>n)LANE(VSRAW,s32,31,x>>n)LANE(VRLW,u32,31,ROL32(x,n))
V2(VSLO,wasm_i8x16_swizzle(BSW(a),IOTA(wasm_i32x4_extract_lane(b,3)>>3&15)))V2(VSRO,wasm_i8x16_swizzle(BSW(a),IOTA(-(wasm_i32x4_extract_lane(b,3)>>3&15))))
I V VSL(V a,V b){int n=wasm_i32x4_extract_lane(b,3)&7;return n?wasm_v128_or(wasm_i32x4_shl(a,n),wasm_u32x4_shr(wasm_i32x4_shuffle(a,wasm_i32x4_splat(0),1,2,3,4),32-n)):a;}
I V VSR(V a,V b){int n=wasm_i32x4_extract_lane(b,3)&7;return n?wasm_v128_or(wasm_u32x4_shr(a,n),wasm_i32x4_shl(wasm_i32x4_shuffle(a,wasm_i32x4_splat(0),4,0,1,2),32-n)):a;}
V1(VREFP,wasm_f32x4_div(wasm_f32x4_splat(1),b))V1(VRSQRTEFP,wasm_f32x4_div(wasm_f32x4_splat(1),wasm_f32x4_sqrt(b)))V1(VRFIN,wasm_f32x4_nearest(b))V1(VRFIZ,wasm_f32x4_trunc(b))V1(VRFIP,wasm_f32x4_ceil(b))V1(VRFIM,wasm_f32x4_floor(b))
#define UH(p) (((p)&7)^2)
#define UL(p) (8+(((p)&7)^2))
V1(VUPKHSB,wasm_i16x8_extend_low_i8x16(SH8(b,b,UH)))V1(VUPKLSB,wasm_i16x8_extend_low_i8x16(SH8(b,b,UL)))
V1(VUPKHSH,wasm_i32x4_extend_low_i16x8(FXH(b)))V1(VUPKLSH,wasm_i32x4_extend_high_i16x8(FXH(b)))
V VEXPTEFP(V b);V VLOGEFP(V b);V VUPKD3D(V b,int imm);V VPKD3D(V d,V b,int type,int mask,int shift);
I V VSPLTB(V b,int k){union{V v;u8 x[16];}p;p.v=b;return wasm_i8x16_splat(p.x[k^3]);}
I V VSPLTH(V b,int k){union{V v;u16 x[8];}p;p.v=b;return wasm_i16x8_splat(p.x[k^1]);}
template<int k>I V VSPLTW(V b){return wasm_i32x4_shuffle(b,b,k,k,k,k);}
template<int p>I V VPERMWI(V b){return wasm_i32x4_shuffle(b,b,(p>>6&3),(p>>4&3),(p>>2&3),(p&3));}
template<int m,int z>I V VRLIMI(V d,V b){V s=wasm_i32x4_shuffle(b,b,(z&3),((z+1)&3),((z+2)&3),((z+3)&3));return wasm_i32x4_shuffle(d,s,(m&8?4:0),(m&4?5:1),(m&2?6:2),(m&1?7:3));}
I V VCFUX(V b,int n){return wasm_f32x4_mul(wasm_f32x4_convert_u32x4(b),wasm_f32x4_splat(1.0f/(float)(1u<<n)));}
I V VCFSX(V b,int n){return wasm_f32x4_mul(wasm_f32x4_convert_i32x4(b),wasm_f32x4_splat(1.0f/(float)(1u<<n)));}
I V VCTUXS(V b,int n){return wasm_u32x4_trunc_sat_f32x4(wasm_f32x4_mul(b,wasm_f32x4_splat((float)(1u<<n))));}
I V VCTSXS(V b,int n){return wasm_i32x4_trunc_sat_f32x4(wasm_f32x4_mul(b,wasm_f32x4_splat((float)(1u<<n))));}
I V VMSUM3(V a,V b){V m=wasm_f32x4_mul(a,b);return wasm_f32x4_splat(wasm_f32x4_extract_lane(m,0)+wasm_f32x4_extract_lane(m,1)+wasm_f32x4_extract_lane(m,2));}
I V VMSUM4(V a,V b){V m=wasm_f32x4_mul(a,b);return wasm_f32x4_splat(wasm_f32x4_extract_lane(m,0)+wasm_f32x4_extract_lane(m,1)+wasm_f32x4_extract_lane(m,2)+wasm_f32x4_extract_lane(m,3));}
I void CR6(V x){C.cr[6]=CRF{(int)wasm_i32x4_all_true(wasm_i32x4_eq(x,wasm_i32x4_splat(-1))),0,!wasm_v128_any_true(x),0};}

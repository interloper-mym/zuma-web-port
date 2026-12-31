// small stand-in for clang's wasm_simd128.h (vector extensions + few builtins)
#pragma once
typedef int v128_t __attribute__((__vector_size__(16),__aligned__(16)));
typedef signed char __i8x16 __attribute__((__vector_size__(16)));typedef unsigned char __u8x16 __attribute__((__vector_size__(16)));
typedef short __i16x8 __attribute__((__vector_size__(16)));typedef unsigned short __u16x8 __attribute__((__vector_size__(16)));
typedef int __i32x4 __attribute__((__vector_size__(16)));typedef unsigned __u32x4 __attribute__((__vector_size__(16)));
typedef float __f32x4 __attribute__((__vector_size__(16)));
typedef signed char __i8x8_ __attribute__((__vector_size__(8)));typedef short __i16x4_ __attribute__((__vector_size__(8)));
#define SI static inline __attribute__((always_inline))
struct __attribute__((packed)) __vm{int __attribute__((__vector_size__(16),__aligned__(1))) x;};
SI v128_t wasm_v128_load(const void*p){return ((const __vm*)p)->x;}
SI void wasm_v128_store(void*p,v128_t x){((__vm*)p)->x=x;}
#define wasm_i8x16_const(...) ((v128_t)(__i8x16){__VA_ARGS__})
SI v128_t wasm_i8x16_splat(int x){signed char c=x;return (v128_t)(__i8x16){c,c,c,c,c,c,c,c,c,c,c,c,c,c,c,c};}
SI v128_t wasm_i16x8_splat(int x){short c=x;return (v128_t)(__i16x8){c,c,c,c,c,c,c,c};}
SI v128_t wasm_i32x4_splat(int x){return (v128_t){x,x,x,x};}
SI v128_t wasm_f32x4_splat(float x){return (v128_t)(__f32x4){x,x,x,x};}
#define wasm_i32x4_extract_lane(a,i) ((int)((__i32x4)(a))[i])
#define wasm_f32x4_extract_lane(a,i) (((__f32x4)(a))[i])
#define wasm_i32x4_shuffle(a,b,c,d,e,f) ((v128_t)__builtin_shufflevector((__i32x4)(a),(__i32x4)(b),c,d,e,f))
#define OP2(N,T,O) SI v128_t wasm_##N(v128_t a,v128_t b){return (v128_t)((T)a O (T)b);}
OP2(i8x16_add,__u8x16,+)OP2(i16x8_add,__u16x8,+)OP2(i32x4_add,__u32x4,+)OP2(i8x16_sub,__u8x16,-)OP2(i16x8_sub,__u16x8,-)OP2(i32x4_sub,__u32x4,-)OP2(i16x8_mul,__u16x8,*)
OP2(f32x4_add,__f32x4,+)OP2(f32x4_sub,__f32x4,-)OP2(f32x4_mul,__f32x4,*)OP2(f32x4_div,__f32x4,/)
OP2(i8x16_eq,__i8x16,==)OP2(i16x8_eq,__i16x8,==)OP2(i32x4_eq,__i32x4,==)OP2(f32x4_eq,__f32x4,==)OP2(f32x4_ge,__f32x4,>=)OP2(f32x4_gt,__f32x4,>)OP2(f32x4_le,__f32x4,<=)
OP2(u8x16_gt,__u8x16,>)OP2(u16x8_gt,__u16x8,>)OP2(u32x4_gt,__u32x4,>)OP2(i8x16_gt,__i8x16,>)OP2(i16x8_gt,__i16x8,>)OP2(i32x4_gt,__i32x4,>)OP2(u32x4_lt,__u32x4,<)OP2(u32x4_ge,__u32x4,>=)
SI v128_t wasm_v128_and(v128_t a,v128_t b){return a&b;}SI v128_t wasm_v128_or(v128_t a,v128_t b){return a|b;}SI v128_t wasm_v128_xor(v128_t a,v128_t b){return a^b;}SI v128_t wasm_v128_not(v128_t a){return ~a;}SI v128_t wasm_v128_andnot(v128_t a,v128_t b){return a&~b;}
SI v128_t wasm_v128_bitselect(v128_t a,v128_t b,v128_t m){return (a&m)|(b&~m);}
SI v128_t wasm_i32x4_shl(v128_t a,int n){return a<<(n&31);}SI v128_t wasm_i32x4_shr(v128_t a,int n){return a>>(n&31);}SI v128_t wasm_u32x4_shr(v128_t a,int n){return (v128_t)((__u32x4)a>>(unsigned)(n&31));}
#define SEL(N,T,O) SI v128_t wasm_##N(v128_t a,v128_t b){v128_t m=(v128_t)((T)a O (T)b);return (a&m)|(b&~m);}
SEL(u8x16_max,__u8x16,>)SEL(u16x8_max,__u16x8,>)SEL(u32x4_max,__u32x4,>)SEL(i8x16_max,__i8x16,>)SEL(i16x8_max,__i16x8,>)SEL(i32x4_max,__i32x4,>)
SEL(u8x16_min,__u8x16,<)SEL(u16x8_min,__u16x8,<)SEL(u32x4_min,__u32x4,<)SEL(i8x16_min,__i8x16,<)SEL(i16x8_min,__i16x8,<)SEL(i32x4_min,__i32x4,<)SEL(f32x4_max,__f32x4,>)SEL(f32x4_min,__f32x4,<)
SI v128_t wasm_f32x4_neg(v128_t a){return a^wasm_i32x4_splat(0x80000000);}
SI v128_t wasm_i8x16_swizzle(v128_t a,v128_t b){return (v128_t)__builtin_wasm_swizzle_i8x16((__i8x16)a,(__i8x16)b);}
#define FL(N,F) SI v128_t wasm_f32x4_##N(v128_t x){__f32x4 a=(__f32x4)x;return (v128_t)(__f32x4){F(a[0]),F(a[1]),F(a[2]),F(a[3])};}
FL(sqrt,__builtin_sqrtf)FL(nearest,__builtin_rintf)FL(trunc,__builtin_truncf)FL(ceil,__builtin_ceilf)FL(floor,__builtin_floorf)
SI v128_t wasm_f32x4_convert_i32x4(v128_t a){return (v128_t)__builtin_convertvector((__i32x4)a,__f32x4);}SI v128_t wasm_f32x4_convert_u32x4(v128_t a){return (v128_t)__builtin_convertvector((__u32x4)a,__f32x4);}
SI v128_t wasm_i32x4_trunc_sat_f32x4(v128_t x){__f32x4 a=(__f32x4)x;return (v128_t){__builtin_wasm_trunc_saturate_s_i32_f32(a[0]),__builtin_wasm_trunc_saturate_s_i32_f32(a[1]),__builtin_wasm_trunc_saturate_s_i32_f32(a[2]),__builtin_wasm_trunc_saturate_s_i32_f32(a[3])};}
SI v128_t wasm_u32x4_trunc_sat_f32x4(v128_t x){__f32x4 a=(__f32x4)x;return (v128_t){__builtin_wasm_trunc_saturate_u_i32_f32(a[0]),__builtin_wasm_trunc_saturate_u_i32_f32(a[1]),__builtin_wasm_trunc_saturate_u_i32_f32(a[2]),__builtin_wasm_trunc_saturate_u_i32_f32(a[3])};}
// lane loops; compiler may turn to SIMD
#define LL(N,TI,TO,n,E) SI v128_t wasm_##N(v128_t a,v128_t b){TI x=(TI)a,y=(TI)b;TO o;for(int i=0;i<n;i++){E;}return (v128_t)o;}
static inline int clmp_(int v,int l,int h){return v<l?l:v>h?h:v;}
LL(u8x16_add_sat,__u8x16,__u8x16,16,o[i]=clmp_(x[i]+y[i],0,255))LL(u16x8_add_sat,__u16x8,__u16x8,8,o[i]=clmp_(x[i]+y[i],0,65535))LL(i8x16_add_sat,__i8x16,__i8x16,16,o[i]=clmp_(x[i]+y[i],-128,127))LL(i16x8_add_sat,__i16x8,__i16x8,8,o[i]=clmp_(x[i]+y[i],-32768,32767))
LL(u8x16_sub_sat,__u8x16,__u8x16,16,o[i]=clmp_(x[i]-y[i],0,255))LL(u16x8_sub_sat,__u16x8,__u16x8,8,o[i]=clmp_(x[i]-y[i],0,65535))LL(i16x8_sub_sat,__i16x8,__i16x8,8,o[i]=clmp_(x[i]-y[i],-32768,32767))
LL(u8x16_avgr,__u8x16,__u8x16,16,o[i]=(x[i]+y[i]+1)>>1)LL(u16x8_avgr,__u16x8,__u16x8,8,o[i]=(x[i]+y[i]+1)>>1)
LL(u8x16_narrow_i16x8,__i16x8,__u8x16,8,o[i]=clmp_(x[i],0,255);o[i+8]=clmp_(y[i],0,255))LL(i8x16_narrow_i16x8,__i16x8,__i8x16,8,o[i]=clmp_(x[i],-128,127);o[i+8]=clmp_(y[i],-128,127))
LL(u16x8_narrow_i32x4,__i32x4,__u16x8,4,o[i]=clmp_(x[i],0,65535);o[i+4]=clmp_(y[i],0,65535))LL(i16x8_narrow_i32x4,__i32x4,__i16x8,4,o[i]=clmp_(x[i],-32768,32767);o[i+4]=clmp_(y[i],-32768,32767))
SI v128_t wasm_i16x8_extend_low_i8x16(v128_t a){__i8x16 x=(__i8x16)a;return (v128_t)__builtin_convertvector(__builtin_shufflevector(x,x,0,1,2,3,4,5,6,7),__i16x8);}
SI v128_t wasm_i32x4_extend_low_i16x8(v128_t a){__i16x8 x=(__i16x8)a;return (v128_t)__builtin_convertvector(__builtin_shufflevector(x,x,0,1,2,3),__i32x4);}
SI v128_t wasm_i32x4_extend_high_i16x8(v128_t a){__i16x8 x=(__i16x8)a;return (v128_t)__builtin_convertvector(__builtin_shufflevector(x,x,4,5,6,7),__i32x4);}
SI bool wasm_i32x4_all_true(v128_t a){return __builtin_wasm_all_true_i32x4(a);}
SI bool wasm_v128_any_true(v128_t a){return __builtin_wasm_any_true_v128((__i8x16)a);}

'use strict';
// Xenos state -> WebGL2. EDRAM = one 1280x720 FBO; resolves copy it to guest textures.
class Renderer{constructor(cv){this.cv=cv;const g=this.g=cv.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});if(!g)throw Error('Need WebGL2');
 this.W=1280;this.H=720;this.tex=new Map;this.rts=new Map;this.epoch=1;
 const vs='#version 300 es\nlayout(location=0)in vec2 p;layout(location=1)in vec4 c;layout(location=2)in vec2 a;layout(location=3)in vec2 b;out vec4 vC;out vec2 vA,vB;uniform vec4 uS;void main(){gl_Position=vec4(p*uS.xy+uS.zw,0.,1.);vC=c;vA=a;vB=b;}';
 const ps=b=>'#version 300 es\nprecision highp float;in vec4 vC;in vec2 vA,vB;uniform sampler2D s0,s1;uniform vec2 uA;out vec4 o;void main(){vec4 r;'+b+'if(uA.x>0.5){float a=r.a,z=uA.y;int f=int(uA.x)-1;bool k=f==0?false:f==1?a<z:f==2?a==z:f==3?a<=z:f==4?a>z:f==5?a!=z:f==6?a>=z:true;if(!k)discard;}o=r;}';
 const T='vec4 x=texture(s0,vA),y=texture(s1,vB);';
 this.P={maskR2:ps(T+'r=x*vC;r.a=y.r*vC.a;'),mul:ps(T+'r=x*y*vC;r.a=y.r*vC.a;'),maskR1:ps(T+'r=y*vC;r.a=x.r*vC.a;'),color:ps('r=vC;'),tex:ps('r=texture(s0,vA)*vC;')};
 const sh=(t,s)=>{const x=g.createShader(t);g.shaderSource(x,s);g.compileShader(x);if(!g.getShaderParameter(x,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(x));return x};
 for(const k in this.P){const p=g.createProgram();g.attachShader(p,sh(g.VERTEX_SHADER,vs));g.attachShader(p,sh(g.FRAGMENT_SHADER,this.P[k]));g.linkProgram(p);g.useProgram(p);g.uniform1i(g.getUniformLocation(p,'s0'),0);g.uniform1i(g.getUniformLocation(p,'s1'),1);g.uniform4f(g.getUniformLocation(p,'uS'),2/1280,2/720,-1,-1);this.P[k]={p,a:g.getUniformLocation(p,'uA')}}
 this.vb=new ArrayBuffer(1<<21);this.vf=new Float32Array(this.vb);this.vu=new Uint32Array(this.vb);this.n=0;this.buf=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,this.buf);g.bufferData(g.ARRAY_BUFFER,this.vb.byteLength,g.STREAM_DRAW);
 g.enableVertexAttribArray(0);g.vertexAttribPointer(0,2,g.FLOAT,false,28,0);g.enableVertexAttribArray(1);g.vertexAttribPointer(1,4,g.UNSIGNED_BYTE,true,28,8);g.enableVertexAttribArray(2);g.vertexAttribPointer(2,2,g.FLOAT,false,28,12);g.enableVertexAttribArray(3);g.vertexAttribPointer(3,2,g.FLOAT,false,28,20);
 this.ed=this.mkrt();g.bindFramebuffer(g.FRAMEBUFFER,this.ed.f);g.clearColor(0,0,0,1);g.clear(g.COLOR_BUFFER_BIT);g.disable(g.DEPTH_TEST);this.key='';this.white=this.solid();g.pixelStorei(g.UNPACK_ALIGNMENT,1)}
 mkrt(){const g=this.g,t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.texStorage2D(g.TEXTURE_2D,1,g.RGBA8,this.W,this.H);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);const f=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,f);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,t,0);return{t,f,w:this.W,h:this.H}}
 solid(){const g=this.g,t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,1,1,0,g.RGBA,g.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]));return{t}}
 // guest flushed GPU cache for a range: recheck textures there
 dirty(b,n){for(const t of this.tex.values())if(t.a<b+n&&t.e>b)t.ep=-1e9}
 two(s){const m=s.t.find(x=>(x.dsw&0x1ff)===0x1ff);return m?(m.k?'maskR2':'maskR1'):'mul'}
 texture(G,i){const r=G.regs,b=0x4800+i*6,d0=r[b],d1=r[b+1],d2=r[b+2],d3=r[b+3],a=(d1&0xfffff000)&0x1fffffff,w=(d2&0x1fff)+1,h=(d2>>>13&0x1fff)+1,fmt=d1&63;
  if((d0&3)!==2)return this.white;
  const rt=this.rts.get(a);if(rt&&rt.live){return rt}
  const pitch=(d0>>>22&0x1ff)<<5,tiled=d0>>>31,en=d1>>>6&3,sw=d3>>>1&0xfff,key=a+','+d1%4096+','+d2+','+pitch+','+tiled+','+sw+','+(r[b+5]>>>11&1);let t=this.tex.get(key);
  if(t&&G.k.frames-t.ep<45)return t;const g=this.g,k=G.k,bpp={2:1,3:2,4:2,5:2,6:4,15:2,18:8,19:16,20:16,50:4}[fmt],bc=fmt>=18&&fmt<=20;if(!bpp){if(!this['w'+fmt]){this['w'+fmt]=1;k.log('TEXFMT?',fmt,w,h)}return this.white}
  const bw=bc?w+3>>2:w,bh=bc?h+3>>2:h,bpt=bc?pitch>>2:pitch,ap=Math.max(bpt+31&~31,32),n=ap*(bh+31&~31)*bpp>>2,U=k.U32,o=a>>2;
  // small textures live inside the packed mip tail: 16 px down (wide) or 16 px right (tall)
  let ox=0,oy=0;if(r[b+5]>>>11&1&&Math.min(w,h)<=16){const q=bc?4:16;if(Math.clz32(w-1)<Math.clz32(h-1))oy=q;else ox=q}
  let H=n;for(let j=0;j<n;j++){H=Math.imul(H^U[o+j],0x9E3779B1);H^=H>>>15}
  if(t&&t.hash===H){t.ep=G.k.frames;return t}
  if(!t){t={t:g.createTexture(),w,h};this.tex.set(key,t)}t.ep=G.k.frames;t.hash=H;t.a=a;t.e=a+n*4;
  const lb={1:0,2:1,4:2,8:3,16:4}[bpp],src=new Uint8Array(bw*bh*bpp),B=k.U8;
  for(let Y=0;Y<bh;Y++)for(let X=0;X<bw;X++){const x=X+ox,y=Y+oy;let s;if(tiled){const ma=((x>>5)+(y>>5)*(ap>>5))<<(lb+7),mi=((x&7)+((y&14)<<2))<<lb,of=ma+((mi&~15)<<1)+(mi&15)+((y&1)<<4);s=((of&~511)<<3)+((y&16)<<7)+((of&448)<<2)+((((y&8)>>2)+(x>>3)&3)<<6)+(of&63)}else s=(y*ap+x)*bpp;s+=a;const d=(Y*bw+X)*bpp;
   if(en===2&&bpp===4){src[d]=B[s+3];src[d+1]=B[s+2];src[d+2]=B[s+1];src[d+3]=B[s]}else if(en===1&&bpp>=2)for(let q=0;q<bpp;q++)src[d+q]=B[s+(q^1)];else for(let q=0;q<bpp;q++)src[d+q]=B[s+q]}
  let px=new Uint8Array(w*h*4);const P=(j,c0,c1,c2,c3)=>{px[j]=c0;px[j+1]=c1;px[j+2]=c2;px[j+3]=c3};
  if(bc)bcdec(src,bw,bh,w,h,fmt,px);else for(let j=0,m=w*h;j<m;j++){if(fmt===6){px.set(src.subarray(j*4,j*4+4),j*4)}else if(fmt===2){const v=src[j];P(j*4,v,v,v,v)}else{const v=src[j*2]|src[j*2+1]<<8;if(fmt===4)P(j*4,(v&31)*255/31,(v>>5&63)*255/63,(v>>11)*255/31,255);else if(fmt===3)P(j*4,(v&31)*255/31,(v>>5&31)*255/31,(v>>10&31)*255/31,v>>15?255:0);else P(j*4,(v&15)*17,(v>>4&15)*17,(v>>8&15)*17,(v>>12)*17)}}
  if(sw!==0x688){const q=new Uint8Array(px.length);for(let j=0;j<px.length;j+=4)for(let c=0;c<4;c++){const z=sw>>>(c*3)&7;q[j+c]=z<4?px[j+z]:z===5?255:0}px=q}
  this.last=t;t.fmt=fmt;g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,t.t);g.texImage2D(g.TEXTURE_2D,0,g.RGBA8,w,h,0,g.RGBA,g.UNSIGNED_BYTE,px);this.b0=null;this.ups=(this.ups||0)+1;return t}
 kind(s){if(s.kind)return s.kind;const L=ucode(s.u);s.t=L.filter(x=>x.t==='t');const al=L.filter(x=>x.t==='a').map(x=>x.w).join('|');
  if(s.t.length===0)s.kind='color';else if(s.t.length===1)s.kind='tex';else s.kind=this.two(s);s.al=al;return s.kind}
 vdecl(s){if(s.vd)return s.vd;const L=ucode(s.u).filter(x=>x.t==='v');let st=0,of=0,k=0;for(const x of L){if(x.mini){x.stride=st;x.k=k}else{st=x.stride;k=x.k}}
  const uv=L.filter(x=>x.fmt===37).sort((a,b)=>a.off-b.off);return s.vd={pos:L.find(x=>x.fmt===57||x.fmt===38)||uv.shift(),col:L.find(x=>x.fmt===6),uv0:uv[0],uv1:uv[1]}}
 draw(G,prim,src,n,i32,a,b){const r=G.regs,g=this.g,mode=r[0x2208]&7;if(prim===1||!n)return;if(mode===6){this.flush();this.resolve(G);return}if(mode!==4&&mode!==5)return;
  const vs=G.vs,ps=G.ps;if(!vs||!ps)return;const D=this.vdecl(vs);if(!D.pos)return;const kind=this.kind(ps);
  let key,t0=this.white,t1=this.white;if(kind!=='color'){t0=this.texture(G,0);if(kind!=='tex')t1=this.texture(G,1)}
  const fl=i=>{const d0=r[0x4800+i*6],d3=r[0x4800+i*6+3];return(d3>>>19&3)+','+(d3>>>21&3)+','+(d0>>>10&7)+','+(d0>>>13&7)};
  key=kind+'|'+r[0x2201]+'|'+(r[0x2202]&15)+'|'+r[0x210E]+'|'+r[0x2104]+'|'+r[0x2081]+'|'+r[0x2082]+'|'+r[0x2080]+'|'+(t0.id??=Renderer.id=(Renderer.id|0)+1)+'|'+(t1.id??=Renderer.id=(Renderer.id|0)+1)+(kind==='color'?'':fl(0)+(kind==='tex'?'':fl(1)));
  if(key!==this.key){this.flush();this.key=key;this.st={kind,bl:r[0x2201],cc:r[0x2202],ar:G.rf[0x210E],cm:r[0x2104]&15,tl:r[0x2081],br:r[0x2082],t0,t1,f0:fl(0).split(',').map(Number),f1:fl(1).split(',').map(Number)}}
  const k=G.k,DV=k.DV,fc=x=>{const c=0x4800+x.k*2;return(r[c]&0x1ffffffc)},ia=a&0x1ffffffc,ie=b>>>30;
  const ix=j=>src===2?j:i32?DV.getUint32(ia+j*4&0x1fffffff):DV.getUint16(ia+j*2&0x1fffffff);const pc=r[0x2302]&1?-0.5:0;
  const vte=r[0x2206],sx=vte&1?G.rf[0x210F]:1,ox=vte&2?G.rf[0x2110]:0,sy=vte&4?G.rf[0x2111]:1,oy=vte&8?G.rf[0x2112]:0,xy=vte>>>8&1;
  const base=r[0x2102]|0,bp=fc(D.pos),F=this.vf,V=this.vu;
  const put=j=>{const v=ix(j)+base;let q=this.n*7;const p=bp+(v*D.pos.stride+D.pos.off)*4;F[q]=DV.getFloat32(p)*sx+ox+pc;F[q+1]=DV.getFloat32(p+4)*sy+oy+pc;
   if(D.col){const c=DV.getUint32(fc(D.col)+(v*D.col.stride+D.col.off)*4);V[q+2]=(c&0xff00ff00)|(c>>>16&255)|(c&255)<<16}else V[q+2]=0xffffffff;
   for(const [u,o] of [[D.uv0,3],[D.uv1,5]])if(u){const e=fc(u)+(v*u.stride+u.off)*4;F[q+o]=DV.getFloat32(e);F[q+o+1]=DV.getFloat32(e+4)}else F[q+o]=F[q+o+1]=0;this.n++};
  if(this.n+n*3+6>74000)this.flush();
  if(prim===4)for(let j=0;j+2<n;j+=3){put(j);put(j+1);put(j+2)}else if(prim===6)for(let j=0;j+2<n;j++){put(j);put(j+1);put(j+2)}else if(prim===5)for(let j=1;j+1<n;j++){put(0);put(j);put(j+1)}else if(prim===13)for(let j=0;j+3<n;j+=4){put(j);put(j+1);put(j+2);put(j);put(j+2);put(j+3)}
  else if(prim===8)for(let j=0;j+2<n;j+=3){put(j);put(j+1);put(j+2);put(j+2);put(j+1);put(j);const q=(this.n-1)*7;for(const o of[0,1,3,4,5,6])F[q+o]=F[q-7+o]+F[q-14+o]-F[q+o];V[q+2]=V[q-5]}
  else if(prim===2||prim===3){for(let j=0;j+1<n;j+=prim===2?2:1){const s=this.n;put(j);put(j+1);const q=s*7,dx=F[q+7]-F[q],dy=F[q+8]-F[q+1],l=Math.hypot(dx,dy)||1,nx=-dy/l*.5,ny=dx/l*.5;for(let z=2;z<6;z++)F.copyWithin((s+z)*7,(s+[0,1,0,1,1,0][z])*7,(s+[0,1,0,1,1,0][z])*7+7);this.n+=4;const O=[1,1,-1,-1,1,-1];const A=[0,1,0,1,1,0];O.forEach((m,z)=>{F[(s+z)*7]+=nx*m;F[(s+z)*7+1]+=ny*m})}}
  else if(!this['p'+prim]){this['p'+prim]=1;k.log('prim?',prim)}}
 samp(u,t,f){const g=this.g;g.activeTexture(g.TEXTURE0+u);g.bindTexture(g.TEXTURE_2D,t.t);const s=f.join();if(t.sp!==s){t.sp=s;const W=[g.REPEAT,g.MIRRORED_REPEAT,g.CLAMP_TO_EDGE,g.CLAMP_TO_EDGE,g.CLAMP_TO_EDGE,g.CLAMP_TO_EDGE,g.CLAMP_TO_EDGE,g.CLAMP_TO_EDGE];g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,f[0]?g.LINEAR:g.NEAREST);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,f[1]?g.LINEAR:g.NEAREST);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,W[f[2]]);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,W[f[3]])}}
 flush(){if(!this.n)return;const g=this.g,s=this.st,P=this.P[s.kind];g.bindFramebuffer(g.FRAMEBUFFER,this.ed.f);g.viewport(0,0,this.W,this.H);
  g.useProgram(P.p);g.uniform2f(P.a,s.cc&8?(s.cc&7)+1:0,s.ar);if(s.kind!=='color'){this.samp(0,s.t0,s.f0);if(s.kind!=='tex')this.samp(1,s.t1,s.f1)}
  const x0=s.tl&0x7fff,y0=s.tl>>>16&0x7fff,x1=Math.min(s.br&0x7fff,1280),y1=Math.min(s.br>>>16&0x7fff,720);g.enable(g.SCISSOR_TEST);g.scissor(x0,y0,Math.max(0,x1-x0),Math.max(0,y1-y0));
  const B=[g.ZERO,g.ONE,g.ZERO,g.ZERO,g.SRC_COLOR,g.ONE_MINUS_SRC_COLOR,g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA,g.DST_COLOR,g.ONE_MINUS_DST_COLOR,g.DST_ALPHA,g.ONE_MINUS_DST_ALPHA,g.CONSTANT_COLOR,g.ONE_MINUS_CONSTANT_COLOR,g.CONSTANT_ALPHA,g.ONE_MINUS_CONSTANT_ALPHA,g.SRC_ALPHA_SATURATE],E=[g.FUNC_ADD,g.FUNC_SUBTRACT,g.MIN,g.MAX,g.FUNC_REVERSE_SUBTRACT],b=s.bl;
  g.enable(g.BLEND);g.blendFuncSeparate(B[b&31],B[b>>>8&31],B[b>>>16&31],B[b>>>24&31]);g.blendEquationSeparate(E[b>>>5&7],E[b>>>21&7]);g.colorMask(!!(s.cm&1),!!(s.cm&2),!!(s.cm&4),!!(s.cm&8));
  g.bufferSubData(g.ARRAY_BUFFER,0,this.vf,0,this.n*7);g.drawArrays(g.TRIANGLES,0,this.n);this.n=0;this.key='';this.calls=(this.calls||0)+1}
 resolve(G){const r=G.regs,g=this.g,cc=r[0x2318],src=cc&7,db=r[0x2319]&0x1fffffff;if(src<4&&(cc>>>20&3)!==3){let t=this.rts.get(db);if(!t){t=this.mkrt();t.live=1;this.rts.set(db,t);G.k.log('resolve ->',db.toString(16),r[0x231A].toString(16),r[0x231B].toString(16),cc.toString(16))}
   g.disable(g.SCISSOR_TEST);g.bindFramebuffer(g.READ_FRAMEBUFFER,this.ed.f);g.bindFramebuffer(g.DRAW_FRAMEBUFFER,t.f);g.blitFramebuffer(0,0,this.W,this.H,0,0,this.W,this.H,g.COLOR_BUFFER_BIT,g.NEAREST);this.lastRT=t}
  if(cc>>>8&1){const c=r[0x231E];g.bindFramebuffer(g.FRAMEBUFFER,this.ed.f);g.disable(g.SCISSOR_TEST);g.colorMask(true,true,true,true);g.clearColor((c>>>16&255)/255,(c>>>8&255)/255,(c&255)/255,(c>>>24)/255);g.clear(g.COLOR_BUFFER_BIT)}}
 swap(G,fb){this.flush();const g=this.g,t=this.rts.get(fb&0x1fffffff)||this.lastRT||this.ed,c=this.cv;g.disable(g.SCISSOR_TEST);g.bindFramebuffer(g.READ_FRAMEBUFFER,t.f);g.bindFramebuffer(g.DRAW_FRAMEBUFFER,null);g.colorMask(true,true,true,true);g.blitFramebuffer(0,0,this.W,this.H,0,c.height,c.width,0,g.COLOR_BUFFER_BIT,g.LINEAR);this.shown=t}
}
function bcdec(s,bw,bh,w,h,fmt,px){const c=new Uint8Array(16),sz=fmt===18?8:16;for(let by=0;by<bh;by++)for(let bx=0;bx<bw;bx++){let o=(by*bw+bx)*sz;const co=fmt===18?o:o+8,c0=s[co]|s[co+1]<<8,c1=s[co+2]|s[co+3]<<8;const e=(v,i)=>{c[i]=(v>>11)*255/31;c[i+1]=(v>>5&63)*255/63;c[i+2]=(v&31)*255/31;c[i+3]=255};e(c0,0);e(c1,4);for(let q=0;q<3;q++){if(c0>c1||fmt!==18){c[8+q]=(2*c[q]+c[4+q])/3;c[12+q]=(c[q]+2*c[4+q])/3}else{c[8+q]=(c[q]+c[4+q])/2;c[12+q]=0}}c[11]=255;c[15]=c0>c1||fmt!==18?255:0;
 const A=[];if(fmt===20){const a0=s[o],a1=s[o+1];A.push(a0,a1);if(a0>a1)for(let i=1;i<7;i++)A.push(((7-i)*a0+i*a1)/7);else{for(let i=1;i<5;i++)A.push(((5-i)*a0+i*a1)/5);A.push(0,255)}}
 for(let y=0;y<4;y++)for(let x=0;x<4;x++){const X=bx*4+x,Y=by*4+y;if(X>=w||Y>=h)continue;const i=s[co+4+y]>>(x*2)&3,p=(Y*w+X)*4,t=y*4+x;px[p]=c[i*4+2];px[p+1]=c[i*4+1];px[p+2]=c[i*4];let al=c[i*4+3];if(fmt===19)al=(s[o+(t>>1)]>>((t&1)*4)&15)*17;else if(fmt===20){const bt=t*3,by_=o+2+(bt>>3);al=A[((s[by_]|(s[by_+1]||0)<<8)>>(bt&7))&7]}px[p+3]=al}}}
if(typeof module!=='undefined')module.exports={Renderer};

'use strict';
// Fake Xbox 360 kernel for recompiled guest code. opt:{wasm,image,table,entry,imps,files:Map(lower path->Uint8Array),now():ms,log,gpu,audio,input,save:{load,store},lang}
class Kernel{
constructor(o){Object.assign(this,o);this.frames=0;this.handles=new Map;this.nh=0xF8000004;this.objs=new Map;this.threads=[];this.cur=null;this.cb=0;this.unk={};this.trace=null;this.listeners=[];this.epoch=Date.now()}
async init(){Object.assign(this.K,Audio360_K());
 const e={hle:n=>this.hle(n),trap:a=>this.trap(a),tb:()=>Math.floor(this.now()*49875)};
 const r=await WebAssembly.instantiate(this.wasm,{e});this.x=(r.instance||r).exports;const m=this.x.memory.buffer;
 this.U8=new Uint8Array(m);this.DV=new DataView(m);this.U32=new Uint32Array(m);this.F64=new Float64Array(m);
 this.c=this.x.ctx();this.CS=this.x.csize();this.bud=this.x.bud()>>2;const c=this.c;this.R=c>>2;this.FR=(c+256)>>3;this.OCR=c+2568;this.OLR=(this.OCR+128)>>2;this.OPC=this.OLR+1;this.ORES=this.OLR+7;
 this.U32.set(this.table,this.x.tab()>>2);this.U8.set(this.image,0x02000000);
 this.heapV=new Heap(0x43000000,0x47000000);this.heapP=new Heap(0xB2000000,0xBF000000);this.heapP.free.unshift([0xA8000000,0xB1000000]);this.heapK=new Heap(0x71000000,0x72000000,4096);
 for(const i of this.imps)if(i.type===0)this.w32(i.addr,this.dataExport(i.ord,i.lib));
 this.main=this.mkThread(this.entry,0,this.stack||0x40000,0,'main');this.irq=this.mkThread(0,0,0x20000,0,'irq');this.threads.pop();
}
r8(a){return this.U8[a&0x1fffffff]}r16(a){return this.DV.getUint16(a&0x1fffffff)}r32(a){return this.DV.getUint32(a&0x1fffffff)}
w8(a,v){this.U8[a&0x1fffffff]=v}w16(a,v){this.DV.setUint16(a&0x1fffffff,v)}w32(a,v){this.DV.setUint32(a&0x1fffffff,v>>>0)}wf(a,v){this.DV.setFloat32(a&0x1fffffff,v)}
w64(a,v){this.w32(a,Math.floor(v/4294967296));this.w32(a+4,v%4294967296)}
g(n){return this.U32[this.R+n*2]}s(n,v){this.U32[this.R+n*2]=v;this.U32[this.R+n*2+1]=0}ret(v){this.s(3,v)}
arg(i){return i<8?this.g(3+i):this.r32(this.g(1)+0x54+(i-8)*8)}
str(a,n=1e6){let s='';for(let i=0;i<n;i++){const c=this.r8(a+i);if(!c)break;s+=String.fromCharCode(c)}return s}
wstr(a,n=1e5){let s='';for(let i=0;i<n;i++){const c=this.r16(a+i*2);if(!c)break;s+=String.fromCharCode(c)}return s}
puts(a,s){for(let i=0;i<s.length;i++)this.w8(a+i,s.charCodeAt(i));this.w8(a+s.length,0)}
putw(a,s,max=1e6){s=s.slice(0,max-1);for(let i=0;i<s.length;i++)this.w16(a+i*2,s.charCodeAt(i));this.w16(a+s.length*2,0)}
kalloc(n){const a=this.heapK.alloc(n);if(!a)throw Error('kernel heap empty');this.U8.fill(0,a&0x1fffffff,(a&0x1fffffff)+n);return a}
dataExport(o,lib){const a=this.kalloc(64);switch(o){
 case 0x1C0:this.w32(a,500);break;case 0x193:this.w32(a,0);{const m=this.kalloc(0x100);this.w32(a,m);this.xexmod=m}break;
 case 0x1AE:this.puts(a,'default.xex');break;case 0x1B:this.w32(a,0xD01BBEEF);break;
 case 0xAD:this.tsb=a;break;case 0x266:break}return a}
mkThread(pc,arg,stk,flags,name){
 stk=Math.max(stk,0x20000)+0xffff&~0xffff;const st=this.heapK.alloc(stk+4096),pcr=this.kalloc(0x400),k=this.kalloc(0xB00),tls=this.kalloc(0x800);
 this.w32(pcr,tls);this.w32(pcr+0x30,pcr);this.w32(pcr+0x70,st+stk);this.w32(pcr+0x74,st);this.w32(pcr+0x100,k);this.w8(pcr+0x10C,0);
 const t={id:this.nid=(this.nid||0)+1,k,pcr,st,stk,name:name||'t',wait:null,susp:flags&1?1:0,dead:false,ctx:new Uint8Array(this.CS),ran:0,apc:[]};
 this.w8(k,6);this.w32(k+0x5C,st+stk);this.w32(k+0x60,st);this.w32(k+0x68,tls);this.w32(k+0x14C,t.id);
 const d=new DataView(t.ctx.buffer);const sg=(n,v)=>d.setUint32(n*8,v>>>0,true);sg(1,st+stk-0x100);sg(13,pcr);sg(3,arg);
 const b=this.OCR-this.c+128;d.setUint32(b,0xFFFFFFF0,true);d.setUint32(b+4,pc,true);d.setUint32(b+20,0x9030,true);
 t.set=sg;t.setpc=v=>d.setUint32(b+4,v,true);t.getpc=()=>d.getUint32(b+4,true);t.getr=n=>d.getUint32(n*8,true);t.setlr=v=>d.setUint32(b,v,true);
 this.threads.push(t);this.objs.set(k,t);return t}
handle(o){const h=this.nh;this.nh+=4;this.handles.set(h,o);return h}
yield_(){this.U32[this.bud]=0xffffffff}
load(t){this.U8.set(t.ctx,this.c);this.U32[this.ORES]=0;this.cur=t}save_(t){t.ctx.set(this.U8.subarray(this.c,this.c+this.CS))}
pc(){return this.U32[this.OPC]}
lr(){return this.U32[this.OLR]}
// run threads till time is out or all sleep. returns true if still work left
step(ms){const end=performance.now()+ms;let idle=0,n=this.threads.length;
 for(;;){n=this.threads.length;if(idle>=n)return false;this.ti=(this.ti|0)%n;const t=this.threads[this.ti++];
  if(t.dead){this.threads.splice(--this.ti,1);idle=0;continue}
  if(t.susp||(t.wait&&!this.poll(t))){idle++;continue}idle=0;
  this.runT(t,30000);this.pump&&this.pump();if(performance.now()>end)return true}}
poll(t){const w=t.wait,r=w.f();if(r!==false){t.wait=null;t.set(3,r);return true}if(w.end!==undefined&&this.now()>=w.end){t.wait=null;t.set(3,w.to??0x102);return true}return false}
runT(t,b){const m=this.now(),q=this.tsb;this.w64(q,m*1e4);this.w64(q+8,(this.epoch+m+11644473600000)*1e4);this.w32(q+16,m);this.load(t);const r=this.x.run(b);t.ran++;this.save_(t);if(r===1){const pc=this.pc();if(pc===0xFFFFFFF0)this.exitT(t,this.g(3));else{t.dead=true;this.fault('bad pc '+pc.toString(16)+' lr '+this.lr().toString(16)+' thread '+t.name+this.bt())}}this.cur=null}
bt(){let s=' bt',sp=this.g(1);for(let i=0;i<14&&sp>0x70000000;i++){sp=this.r32(sp);s+=' '+this.r32(sp-8).toString(16)}return s}
exitT(t,c){t.dead=true;if(t.onexit)return t.onexit();t.code=c;this.w32(t.k+4,1);this.heapK.rel(t.st);this.heapK.rel(t.pcr);this.log('thread end',t.name,c)}
interrupt(src){if(!this.cb)return;const t=this.irq,p=this.cur;if(p)this.save_(p);const sb=this.U32[this.bud];t.setpc(this.cb);t.setlr(0xFFFFFFF0);t.set(3,src);t.set(4,this.cbu);t.set(1,t.st+t.stk-0x100);t.set(13,t.pcr);
 this.load(t);let r;for(let i=0;i<50;i++){r=this.x.run(200000);if(r===1)break}if(this.pc()!==0xFFFFFFF0)this.fault('irq stuck '+this.pc().toString(16)+this.bt());this.cur=null;if(p)this.load(p);this.U32[this.bud]=sb}
fault(s){if(this.cur){this.cur.dead=true;this.yield_()}this.log('FAULT',s);this.faults=(this.faults||0)+1;this.onfault&&this.onfault(s)}
trap(a){const pc=a&~3;if((a&1)){const w=pc>=0x82000000?this.r32(pc):0;if((w&0xffff)===20||(w&0xffff)===26){this.log('DbgPrint:',this.str(this.g(3),Math.min(this.g(4)||512,512)));return}if((w&0xffff)===25){return}}
 this.fault('trap '+a.toString(16)+' r3='+this.g(3).toString(16)+' lr='+this.lr().toString(16)+this.bt());}
wait(f,to){ // to: guest ptr to s64 100ns (neg = relative) or 0
 const t=this.cur;const w={f};if(to){const hi=this.r32(to)|0,lo=this.r32(to+4),v=hi*4294967296+lo;w.end=v<=0?this.now()-v/1e4:v===0?this.now():this.now();}
 const r=f();if(r!==false){this.ret(r);return}if(w.end!==undefined&&w.end<=this.now()){this.ret(0x102);this.yield_();return}t.wait=w;this.yield_()}
sig(p){return ()=>{const ty=this.r8(p),s=this.r32(p+4)|0;if(s<=0)return false;if(ty===1)this.w32(p+4,0);else if(ty===5)this.w32(p+4,s-1);return 0}}
peek(p){return (this.r32(p+4)|0)>0}
obj(h){if(h===0xFFFFFFFE)return this.cur;if(h===0xFFFFFFFF)return null;return this.handles.get(h)}
hsig(h){const o=this.obj(h);if(!o)return null;return o.k||o.p}
event(type,state){const p=this.kalloc(0x20);this.w8(p,type);this.w32(p+4,state);return {p,kind:'event'}}
fmt(f,next){return f.replace(/%([-+ 0#]*)(\*|\d+)?(?:\.(\*|\d+))?(I64|I32|ll|l|h|w)?([a-zA-Z%])/g,(m,fl,w,p,sz,c)=>{if(c==='%')return '%';if(w==='*')w=next()[1]|0;if(p==='*')p=next()[1]|0;let v=next(),s;const big=sz==='I64'||sz==='ll';
 switch(c){case 'd':case 'i':s=big?(BigInt.asIntN(64,BigInt(v[0])<<32n|BigInt(v[1]))).toString():(sz==='h'?v[1]<<16>>16:v[1]|0)+'';break;case 'u':s=big?((BigInt(v[0])<<32n|BigInt(v[1]))).toString():(v[1]>>>0)+'';break;
 case 'x':case 'X':case 'p':s=big&&v[0]?(BigInt(v[0])<<32n|BigInt(v[1])).toString(16):(v[1]>>>0).toString(16);if(c==='p')s=s.padStart(8,'0');if(c!=='x')s=s.toUpperCase();if(p)s=s.padStart(+p,'0');break;
 case 's':s=sz==='l'||sz==='w'?this.wstr(v[1]):v[1]?this.str(v[1]):'(null)';if(p!==undefined)s=s.slice(0,+p);break;case 'S':s=this.wstr(v[1]);break;case 'c':case 'C':s=String.fromCharCode(v[1]&255);break;
 case 'f':case 'g':case 'e':case 'G':case 'E':{const b=new DataView(new ArrayBuffer(8));b.setUint32(0,v[0]);b.setUint32(4,v[1]);const d=b.getFloat64(0);s=c==='f'?d.toFixed(p===undefined?6:+p):c==='e'?d.toExponential(p===undefined?6:+p):String(+d.toPrecision(p===undefined?6:+p||1));break}default:s=m}
 if(/[+]/.test(fl)&&'dif'.includes(c)&&s[0]!=='-')s='+'+s;if(w){w=+w;if(fl.includes('-'))s=s.padEnd(w);else if(fl.includes('0')&&c!=='s'){const n=s[0]==='-';s=(n?'-':'')+(n?s.slice(1):s).padStart(w-(n?1:0),'0')}else s=s.padStart(w)}return s})}
va(i){return ()=>{const n=i++;return n<8?[this.U32[this.R+(3+n)*2+1],this.g(3+n)]:[this.r32(this.g(1)+0x50+(n-8)*8),this.r32(this.g(1)+0x54+(n-8)*8)]}}
val(p){return ()=>{const r=[this.r32(p),this.r32(p+4)];p+=8;return r}}
// ---- files
path(oa){const root=this.r32(oa),ns=this.r32(oa+4);const n=this.r16(ns);let s=this.str(this.r32(ns+4),n);const o=root&&root<0xFFFFFF00?this.handles.get(root):null;if(o&&o.path)s=o.path+'\\'+s;return this.norm(s)}
norm(s){s=s.toLowerCase().replace(/\//g,'\\').replace(/^\\\?\?\\/,'').replace(/\\+/g,'\\');for(const [a,b] of this.links||[])if(s.startsWith(a)){s=b+s.slice(a.length);break}return s.replace(/^(d:|game:|\\device\\cdrom0|\\device\\harddisk0\\partition1)\\?/,'game:\\').replace(/\\$/,'')}
find(p){if(this.files.has(p))return {data:this.files.get(p)};if(this.sv[p])return this.sv[p];const d=p===''||p==='game:'||[...this.files.keys(),...Object.keys(this.sv)].some(k=>k.startsWith(p+'\\'))||this.dirs.has(p);return d?{dir:true}:null}
get sv(){return this._sv||(this._sv=this.save.load())}get dirs(){return this._d||(this._d=new Set(['cache:','save:']))}
flush(){this.dirty=false;this.save.store(this.sv)}
create(hp,oa,iosb,disp,access,opts){const p=this.path(oa);let f=this.find(p);this.log('open',p,'disp',disp,f?(f.dir?'dir':f.data.length):'MISSING');let info=1;const mount=p.split('\\')[0];
 const wr=p.startsWith('content:')||p.startsWith('cache:');
 if(!f){if(disp===1||disp===4||!wr){this.w32(hp,0);if(iosb){this.w32(iosb,0xC0000034);this.w32(iosb+4,0)}return this.ret(0xC0000034)}
  if(opts&1){this.dirs.add(p);f={dir:true}}else{f=this.sv[p]={data:new Uint8Array(0)};this.dirty=true}info=2}
 else if(!f.dir&&(disp===5||disp===0||disp===4)&&wr){f.data=new Uint8Array(0);this.dirty=true;info=3}
 else if(disp===2){this.w32(hp,0);return this.ret(0xC0000035)}
 const h=this.handle({kind:'file',path:p,f,pos:0,...this.event(0,1)});this.w32(hp,h);if(iosb){this.w32(iosb,0);this.w32(iosb+4,info)}this.ret(0)}
done(iosb,ev,st,n,apc,actx){if(iosb){this.w32(iosb,st);this.w32(iosb+4,n)}if(ev){const p=this.hsig(ev);if(p)this.w32(p+4,1)}if(apc&&(apc&~3))this.cur.apc.push([apc&~3,actx,iosb]);this.ret(st)}
hle(o){const f=this.H[o]||(this.H[o]=(this.K[o]||(k=>{if(!this.unk[o]){this.unk[o]=1;this.log('UNKNOWN',o>=0x10000?'xam':'krnl',(o&0xffff).toString(16),'lr',this.lr().toString(16),[3,4,5,6,7,8,9,10].map(n=>this.g(n).toString(16)).join(' '))}k.ret(0)})));
 if(this.trace)this.trace(o);f(this)}
}
Kernel.prototype.H={};
const Audio360_K=()=>typeof Audio360!=='undefined'?Audio360.K:require('./audio.js').Audio360.K;
class Heap{constructor(a,b,g=65536){this.a=a;this.b=b;this.g=g;this.m=new Map;this.free=[[a,b]]}
alloc(n,al=0){n=Math.ceil(n/this.g)*this.g;al=Math.max(al,this.g);for(let i=0;i<this.free.length;i++){const[s,e]=this.free[i],p=Math.ceil(s/al)*al;if(p+n<=e){const x=[];if(p>s)x.push([s,p]);if(p+n<e)x.push([p+n,e]);this.free.splice(i,1,...x);this.m.set(p,n);return p}}return 0}
at(p,n){n=Math.ceil(n/this.g)*this.g;const i=this.free.findIndex(([s,e])=>p>=s&&p+n<=e);if(i<0)return 0;const[s,e]=this.free[i],x=[];if(p>s)x.push([s,p]);if(p+n<e)x.push([p+n,e]);this.free.splice(i,1,...x);this.m.set(p,n);return p}
rel(p){const n=this.m.get(p);if(!n)return 0;this.m.delete(p);this.free.push([p,p+n]);this.free.sort((a,b)=>a[0]-b[0]);const f=[];for(const r of this.free){const l=f[f.length-1];if(l&&l[1]===r[0])l[1]=r[1];else f.push(r)}this.free=f;return n}
base(a){for(const[p,n]of this.m)if(a>=p&&a<p+n)return[p,n];return null}}
const ok=k=>k.ret(0),K=Kernel.prototype.K={
0x1:k=>k.fault('DbgBreakPoint lr '+k.lr().toString(16)+k.bt()),
0x3:k=>{k.log('DbgPrint',k.fmt(k.str(k.g(3)),k.va(1)).trim());k.ret(0)},
0x4D:k=>{},0x89:k=>{},0xB1:k=>k.ret(0),0xB4:ok,0x85:k=>k.ret(0),0xB3:ok,0x6B:ok,0x6C:ok,0x5D:ok,0x5F:ok,0x7D:ok,
0xD:k=>{const[h,st,id,xs,start,ctx,fl]=[0,1,2,3,4,5,6].map(i=>k.arg(i));const t=k.mkThread(xs||start,xs?start:ctx,st,fl,'t'+start.toString(16));if(xs)t.set(4,ctx);if(h)k.w32(h,k.handle(t));if(id)k.w32(id,t.id);k.log('thread',t.name,'stack',st.toString(16),'flags',fl.toString(16));k.ret(0)},
0x19:k=>{k.exitT(k.cur,k.g(3));k.yield_()},
0x28:k=>{k.log('HalReturnToFirmware');k.quit&&k.quit();k.cur.dead=true;k.yield_()},
0x10:k=>{const[c,s,b,n,q]=[0,1,2,3,4].map(i=>k.g(3+i));let v=0,sz=4;if(c===3){v={1:0x1E0,2:0x1E0,3:0,4:0,5:0,6:0,7:0,8:0,9:k.lang||1,0xA:0x00001000|0x40000,0xB:0,0xC:0x40,0xE:103,0xF:0}[s]??0;if(s===0xE||s===0xB)sz=s===0xE?1:2}else if(c===2){v=0;if(s===2)v=0x00001000}k.log('xconfig',c,s,'->',v);if(b){if(sz===1)k.w8(b,v);else if(sz===2)k.w16(b,v);else k.w32(b,v)}if(q)k.w16(q,sz);k.ret(0)},
0x52:k=>k.fault('KeBugCheck '+k.g(3).toString(16)+k.bt()),0x53:k=>k.fault('KeBugCheckEx '+k.g(3).toString(16)+k.bt()),
0x5A:k=>{const p=k.g(5);const hi=k.r32(p)|0,lo=k.r32(p+4),v=hi*4294967296+lo;const t=k.cur;k.ret(0);if(v<0||v>0){t.wait={f:()=>false,end:k.now()+Math.max(-v,0)/1e4,to:0}}k.yield_()},
0x66:k=>k.ret(1),0x83:k=>k.ret(49875000),0x84:k=>{const p=k.g(3);k.w64(p,(k.epoch+k.now()+11644473600000)*1e4)},
0x8F:k=>{const p=k.g(3),o=k.r32(p+4);k.w32(p+4,0);k.ret(o)},0x9D:k=>{const p=k.g(3),o=k.r32(p+4);k.w32(p+4,1);k.ret(o)},
0x97:k=>{const p=k.g(5);if(p)k.w32(p,1);k.ret(0)},0x99:k=>{k.ret(0)},
0xB0:k=>k.wait(k.sig(k.g(3)),k.g(7)),
0xAF:k=>k.fault('KeWaitForMultipleObjects'),
0xFD:k=>{const p=k.hsig(k.g(3));if(!p){k.log('wait bad handle',k.g(3).toString(16));return k.ret(0xC0000008)}k.wait(k.sig(p),k.g(6))},
0xBA:k=>{const[fl,sz,prot,lo,hi,al]=[0,1,2,3,4,5].map(i=>k.arg(i));const a=k.heapP.alloc(sz,al);if(!a)k.log('PHYS OOM',sz);k.U8.fill(0,a&0x1fffffff,(a&0x1fffffff)+sz);k.ret(a)},
0xBD:k=>{k.heapP.rel(k.g(4));k.ret(0)},0xBE:k=>k.ret(k.g(3)&0x1fffffff),0xC4:k=>k.ret(4),0xC5:k=>k.ret(k.heapP.m.get(k.g(3))||k.heapV.m.get(k.g(3))||0),
0xCC:k=>{const pa=k.g(3),ps=k.g(4),ty=k.g(5);let a=k.r32(pa),n=k.r32(ps);if(!a){a=k.heapV.alloc(n);if(!a){k.log('VIRT OOM',n);return k.ret(0xC0000017)}k.U8.fill(0,a&0x1fffffff,(a&0x1fffffff)+n)}else{const b=k.heapV.base(a);if(!b){a=a&~0xffff;if(!k.heapV.at(a>>>0,n)){k.log('valloc at',a.toString(16),n);return k.ret(0xC0000018)}}a=(a&~0xfff)>>>0}k.w32(pa,a);k.w32(ps,Math.ceil(n/65536)*65536);k.ret(0)},
0xDC:k=>{const pa=k.g(3),ps=k.g(4),ty=k.g(5),a=k.r32(pa);if(ty&0x8000){const n=k.heapV.rel(a);k.w32(ps,n);k.ret(n?0:0xC00000A0)}else k.ret(0)},
0xEE:k=>{const a=k.g(3),p=k.g(4),b=k.heapV.base(a)||k.heapP.base(a);const v=b?[b[0],4,b[1],b[1],0x1000,4,0x20000]:[a&~0xffff,1,0,65536,0x10000,1,0];v.forEach((x,i)=>k.w32(p+i*4,x));k.ret(0)},
0xCE:k=>{const p=k.hsig(k.g(3));if(p)k.w32(p+4,0);k.ret(p?0:0xC0000008)},0xF6:k=>{const p=k.hsig(k.g(3));if(p){if(k.g(4))k.w32(k.g(4),k.r32(p+4));k.w32(p+4,1)}k.ret(p?0:0xC0000008)},
0xD1:k=>{k.w32(k.g(3),k.handle(k.event(k.g(5)?1:0,k.g(6)?1:0)));k.ret(0)},
0xCF:k=>{const h=k.g(3),o=k.handles.get(h);k.handles.delete(h);if(o&&o.p&&!o.k&&o.kind!=='listener')k.heapK.rel(o.p);if(o&&o.kind==='file'&&k.dirty)k.flush();k.ret(0)},
0xF5:k=>{const t=k.obj(k.g(3));if(t){if(k.g(4))k.w32(k.g(4),t.susp);if(t.susp)t.susp--}k.ret(0)},
0x105:ok,0x110:k=>{const o=k.obj(k.g(3));if(o&&k.g(5))k.w32(k.g(5),o.k||o.p);k.ret(o?0:0xC0000008)},
0xD2:k=>{const[h,ac,oa,io,sz,at,sh,disp]=[0,1,2,3,4,5,6,7].map(i=>k.arg(i));k.create(h,oa,io,disp,ac,k.arg(8))},
0xDF:k=>k.create(k.g(3),k.g(5),k.g(6),1,k.g(4),k.g(8)),
0xF0:k=>{const[h,ev,apc,ac,io,buf,len,off]=[0,1,2,3,4,5,6,7].map(i=>k.arg(i));const o=k.obj(h);if(!o||!o.f)return k.ret(0xC0000008);if(off){const v=k.r32(off+4);if(k.r32(off)<0x7fffffff)o.pos=v}const n=Math.min(len,o.f.data.length-o.pos);if(n<=0)return k.done(io,ev,0xC0000011,0,apc,ac);k.U8.set(o.f.data.subarray(o.pos,o.pos+n),buf&0x1fffffff);o.pos+=n;k.done(io,ev,0,n,apc,ac)},
0xFF:k=>{const[h,ev,apc,ac,io,buf,len,off]=[0,1,2,3,4,5,6,7].map(i=>k.arg(i));const o=k.obj(h);if(!o||!o.f)return k.ret(0xC0000008);if(off&&k.r32(off)<0x7fffffff)o.pos=k.r32(off+4);const e=o.pos+len;if(e>o.f.data.length){const d=new Uint8Array(e);d.set(o.f.data);o.f.data=d}o.f.data.set(k.U8.subarray(buf&0x1fffffff,(buf&0x1fffffff)+len),o.pos);o.pos=e;k.dirty=true;k.done(io,ev,0,len,apc,ac)},
0xDB:k=>{if(k.dirty)k.flush();k.ret(0)},
0xE7:k=>{const p=k.path(k.g(3)),f=k.find(p),i=k.g(4);k.log('attr',p,!!f);if(!f)return k.ret(0xC0000034);for(let j=0;j<8;j++)k.w32(i+j*4,j&1?0:0x01C80000);const n=f.dir?0:f.data.length;k.w32(i+32,0);k.w32(i+36,n);k.w32(i+40,0);k.w32(i+44,n);k.w32(i+48,f.dir?0x10:0x80);k.ret(0)},
0xE8:k=>{const[h,io,p,len,c]=[0,1,2,3,4].map(i=>k.arg(i)),o=k.obj(h);if(!o||!o.f)return k.ret(0xC0000008);const n=o.f.dir?0:o.f.data.length;let w=0;if(c===5){k.w32(p,0);k.w32(p+4,n);k.w32(p+8,0);k.w32(p+12,n);k.w32(p+16,1);k.w8(p+20,0);k.w8(p+21,o.f.dir?1:0);w=24}else if(c===14){k.w32(p,0);k.w32(p+4,o.pos);w=8}else if(c===34){for(let j=0;j<8;j++)k.w32(p+j*4,j&1?0:0x01C80000);k.w32(p+32,0);k.w32(p+36,n);k.w32(p+40,0);k.w32(p+44,n);k.w32(p+48,o.f.dir?0x10:0x80);w=56}else k.log('qinfo',c);k.w32(io,0);k.w32(io+4,w);k.ret(0)},
0xF7:k=>{const[h,io,p,len,c]=[0,1,2,3,4].map(i=>k.arg(i)),o=k.obj(h);if(!o||!o.f)return k.ret(0xC0000008);if(c===14)o.pos=k.r32(p+4);else if(c===20||c===19){const n=k.r32(p+4);if(c===20&&!o.f.dir){const d=new Uint8Array(n);d.set(o.f.data.subarray(0,n));o.f.data=d;k.dirty=true}}else if(c===13){if(k.r8(p)){delete k.sv[o.path];k.dirty=true}}else k.log('sinfo',c);k.w32(io,0);k.ret(0)},
0x11B:k=>{const p=k.g(3),n=k.g(4)&~3,v=k.g(5);let i=0;while(i<n&&k.r32(p+i)===v)i+=4;k.ret(i)},0x126:k=>{const p=k.g(3),n=k.g(4)&~3,v=k.g(5);for(let i=0;i<n;i+=4)k.w32(p+i,v)},
0x119:k=>{},0x125:k=>{const p=k.g(3),me=k.cur.k;k.w32(p+16,(k.r32(p+16)|0)+1);k.cur.wait={f:()=>{if(k.r32(p+24)!==0)return false;k.w32(p+24,me);k.w32(p+20,1);return p}};k.yield_()},
0x130:k=>{const p=k.g(3);k.w32(p+16,(k.r32(p+16)|0)-1);k.w32(p+20,0);k.w32(p+24,0)},
0x12E:k=>{const p=k.g(3);for(let i=0;i<28;i+=4)k.w32(p+i,0);k.w8(p,1);k.w32(p+16,0xffffffff);k.ret(0)},0x12F:k=>{K[0x12E](k)},
0x12B:k=>{const f=k.g(4);k.log('xexfield',f.toString(16));k.ret(f===0x20200?0x40000:f===0x40006?k.execid():0)},
0x12C:k=>{const p=k.g(3),s=k.g(4),n=s?k.str(s).length:0;k.w16(p,n);k.w16(p+2,n?n+1:0);k.w32(p+4,s)},
0x133:k=>{const[d,mx,pn,s,n]=[0,1,2,3,4].map(i=>k.g(3+i)),c=Math.min(mx>>1,n);for(let i=0;i<c;i++)k.w16(d+i*2,k.r8(s+i));if(pn)k.w32(pn,c*2);k.ret(0)},0x143:k=>{const[d,mx,pn,s,n]=[0,1,2,3,4].map(i=>k.g(3+i)),c=Math.min(mx,n>>1);for(let i=0;i<c;i++){const x=k.r16(s+i*2);k.w8(d+i,x<256?x:63)}if(pn)k.w32(pn,c);k.ret(0)},
0x135:k=>{const s=k.g(3);k.ret({0:0,0xC0000034:2,0xC000003A:3,0xC0000035:183,0xC0000008:6,0xC0000011:38,0x102:258,0xC0000017:8,0x103:997}[s]??317)},
0x136:k=>{const p=k.g(3),c=k.r32(p);if(c===0x406D1388){const t=k.cur;t.name=k.str(k.r32(p+24));k.log('name',t.name);return}k.fault('exception '+c.toString(16)+k.bt())},
0x13B:k=>{const s=k.fmt(k.str(k.g(4)),k.va(2));k.puts(k.g(3),s);k.ret(s.length)},0x14D:k=>{const s=k.fmt(k.str(k.g(4)),k.val(k.g(5)));k.puts(k.g(3),s);k.ret(s.length)},
0x147:k=>k.fault('RtlUnwind'),0x1A5:k=>k.fault('C_specific_handler'),
0x152:k=>{k.tlsn=(k.tlsn??63)+1;k.ret(k.tlsn)},0x153:k=>k.ret(1),0x154:k=>k.ret(k.r32(k.r32(k.g(13))+k.g(3)*4)),0x155:k=>{k.w32(k.r32(k.g(13))+k.g(3)*4,k.g(4));k.ret(1)},
0x194:ok,0x1B4:ok,
// video
0x1BA:k=>{const p=k.g(3);for(let i=0;i<0x58;i+=4)k.w32(p+i,0);k.w16(p,1280);k.w16(p+2,720);k.w8(p+4,0);k.w8(p+5,0);k.w16(p+0x10,1280);k.w16(p+0x12,720);k.w16(p+0x18,1280);k.w16(p+0x1A,720);k.wf(p+0x24,60);k.w32(p+0x28,1);k.w32(p+0x38,1);k.wf(p+0x3C,60);k.ret(0)},
0x1CA:k=>{const p=k.g(3);k.w32(p,1280);k.w32(p+4,720);k.w32(p+8,0);k.w32(p+12,1);k.w32(p+16,1);k.wf(p+20,60);k.w32(p+24,1);k.w32(p+28,0x4A);k.w32(p+32,1)},
0x1C9:k=>k.ret(3),0x1C6:k=>k.ret(1),0x1B9:k=>{k.w32(k.g(3),2);if(k.g(4))k.wf(k.g(4),2.2222223);k.ret(0)},0x1BC:ok,0x1BD:k=>{if(k.g(3))k.w32(k.g(3),0xBEEF0000);if(k.g(4))k.w32(k.g(4),0xBEEF0001);k.ret(0)},
0x1C2:k=>k.ret(1),0x1D3:ok,0x1D5:k=>{k.cb=k.g(3);k.cbu=k.g(4);k.log('gfx cb',k.cb.toString(16))},0x1C3:k=>k.gpu.ring(k.g(3)&0x1fffffff,1<<(k.g(4)+3)),0x1B6:k=>{k.gpu.rptrWB=k.g(3)&0x1fffffff},0x1D9:ok,
0x1C5:k=>{const a=[...Array(12).keys()].map(i=>k.arg(i));k.log('scaler',a.map(x=>x.toString(16)).join(' '));k.ret(0)},0x268:ok,0x269:ok,0x26A:ok,0x1DC:ok,0x1DF:ok,0x1C7:k=>{if(k.g(4))k.w32(k.g(4),0);k.ret(1)},0x1B1:k=>k.ret(1),0x5F:ok,
0x25B:k=>{const a=[...Array(10).keys()].map(i=>k.arg(i)),b=a[0];for(let i=0;i<64;i++)k.w32(b+i*4,0x80000000);const fb=k.r32(a[5]);k.w32(b,0xC0036400);k.w32(b+4,0x53574150);k.w32(b+8,fb&0x1fffffff);k.w32(b+12,1280);k.w32(b+16,720)},
// audio
0x1F3:k=>k.audio.reg(k),0x1F4:k=>{k.audio.cb=0;k.ret(0)},0x1F5:k=>k.audio.submit(k),0x1F7:ok,0x1F8:k=>{k.wf(k.g(4),1);k.ret(0)},
// xam
0x1028B:k=>{const q=k.notes||(k.notes=[]),id=k.g(4);const l=k.handles.get(k.g(3));if(!l||!l.q)return k.ret(0);const i=id?l.q.findIndex(x=>x[0]===id):0;if(i<0||!l.q.length)return k.ret(0);const[a,b]=l.q.splice(i,1)[0];k.w32(k.g(5),a);k.w32(k.g(6),b);k.ret(1)},0x1028A:k=>{const mask=k.g(3),q=[];for(const n of [[0xA,1],[9,0],[0x12,1],[0x02000001,0x001510F0]])if(n[0]<0x100||k.live)q.push(n);k.log('listener',mask.toString(16));const h=k.handle({kind:'listener',q,...k.event(0,1)});k.listeners.push(k.handles.get(h));k.ret(h)},0x10191:k=>k.input.state(k),0x10190:k=>{const p=k.g(5);if(k.g(3)!==0&&(k.g(3)&255)!==255)return k.ret(0x48F);k.w8(p,1);k.w8(p+1,1);k.w16(p+2,0);k.w16(p+4,0xffff);k.w8(p+6,255);k.w8(p+7,255);for(let i=8;i<16;i+=2)k.w16(p+i,0xffff);k.w16(p+16,0xffff);k.w16(p+18,0xffff);k.ret(0)},
0x10316:k=>{if(!k.live)return k.ret(0x57);k.w32(k.g(3),k.handle(k.event(0,1)));k.ret(0)},0x10317:k=>{const h=k.live&&k.handles.get(k.g(3));if(!h)return k.ret(0x57);k.w32(k.g(4),h.p);k.ret(0)},0x10210:k=>k.ret(k.g(3)===0?(k.live?2:1):0),0x1020A:k=>{const p=k.g(5);if(k.g(3)!==0){if(p)k.w64(p,0);return k.ret(0x525)}if(k.live&&k.g(4)!==1)k.live.xuid(p);else{k.w32(p,0xE0000000);k.w32(p+4,0x5A554D41)}k.ret(0)},0x1020E:k=>{if(k.g(3)!==0)return k.ret(0x525);k.puts(k.g(4),(k.live?k.live.me.name:'Player').slice(0,k.g(5)-1));k.ret(0)},
0x10198:ok,0x101EA:k=>{const n=k.g(4),a=k.heapV.alloc(n);k.U8.fill(0,a&0x1fffffff,(a&0x1fffffff)+n);k.w32(k.g(5),a);k.ret(0)},0x101EC:k=>{k.heapV.rel(k.g(3));k.ret(0)},
0x101A4:k=>{k.log('launch dashboard');k.quit&&k.quit();k.cur.dead=true;k.yield_()},
0x101A9:k=>{k.log('terminate title');k.quit&&k.quit();k.cur.dead=true;k.yield_()},
0x10001:ok,0x103CD:k=>k.ret(k.lang||1),0x103CC:k=>k.ret(0xFF),0x103D1:k=>K[0x1CA](k),
};
// ---- saves, profile, achievements. All kept in k.sv, stored by the page.
// finish an XOVERLAPPED at once; caller sees "pending" and then polls it
Kernel.prototype.ov=function(p,code,len=0){if(!p)return this.ret(code);this.w32(p,code);this.w32(p+4,len);this.w32(p+24,code?(0x80070000|code)>>>0:0);const ev=this.r32(p+12),e=ev&&this.hsig(ev);if(e)this.w32(e+4,1);this.ret(997)};
Kernel.prototype.put=function(key,u8){this.sv[key]={data:u8};this.flush()};
Kernel.prototype.gb=function(p,n){return this.U8.slice(p&0x1fffffff,(p&0x1fffffff)+n)};
// achievement list from the XDBF block inside the exe
Kernel.prototype.ach=function(){if(this._a)return this._a;const b=0x024a0000,D=this.DV,n=D.getUint32(b+8+4),base=b+24+D.getUint32(b+8)*18+D.getUint32(b+16)*8,E=[];for(let i=0;i<n;i++){const e=b+24+i*18;E.push([D.getUint16(e),D.getUint32(e+6),base+D.getUint32(e+10)])}
 const S=l=>{const x=E.find(e=>e[0]===3&&e[1]===l);if(!x)return null;const T={};let q=x[2]+14;for(let c=D.getUint16(x[2]+12);c--;){const i=D.getUint16(q),z=D.getUint16(q+2);T[i]=new TextDecoder().decode(this.U8.slice(q+4,q+4+z));q+=4+z}return T},T=S(this.lang||1)||S(1);
 const x=E.find(e=>e[0]===1&&e[1]===0x58414348)[2],A=[];for(let i=0,c=D.getUint16(x+12);i<c;i++){const e=x+14+i*36;A.push({id:D.getUint16(e),name:T[D.getUint16(e+2)],desc:T[D.getUint16(e+4)],un:T[D.getUint16(e+6)],img:D.getUint32(e+8),cred:D.getUint16(e+12)})}return this._a=A};
Object.assign(K,{
// license mask: package header says ffffffffffffffff / 1 = full for every console
0x10266:k=>{k.w32(k.g(3),1);k.ov(k.g(4),0)},
0x102CB:k=>{k.w32(k.g(7),1);k.ov(k.g(8),0)},
0x10265:k=>k.ov(k.g(4),0),
0x1025C:k=>{const q=Object.keys(k.sv).filter(x=>x.startsWith('contenthdr:')).map(x=>k.sv[x].data);const n=k.g(7);if(k.g(8))k.w32(k.g(8),n*308);k.w32(k.g(9),k.handle({kind:'enum',q,sz:308,n,...k.event(0,1)}));k.ret(0)},
0x10250:k=>{const h=k.handles.get(k.g(3)),buf=k.g(5),sz=k.g(6),pc=k.g(7),o=k.g(8);if(h&&h.live)return k.live.next(h,buf,pc,o);if(!h||h.kind!=='enum'||!h.q.length)return k.ov(o,18);const n=Math.min(h.q.length,h.n,Math.floor(sz/h.sz));if(h.fill)h.fill(k,buf,h.q.splice(0,n));else h.q.splice(0,n).forEach((d,i)=>k.U8.set(d.subarray(0,h.sz),(buf&0x1fffffff)+i*h.sz));if(pc)k.w32(pc,n);k.ov(o,0,n)},
0x10258:k=>{const root=k.str(k.g(4)).toLowerCase(),d=k.g(5),f=k.str(d+264,42).toLowerCase(),m=k.g(6)&15,hd='contenthdr:\\'+f,dir='content:\\'+f,ex=!!k.sv[hd],o=k.g(9);k.log('content',root,f,'mode',k.g(6).toString(16),ex);
 if(m===1&&ex)return k.ov(o,80);if((m===3||m===5)&&!ex)return k.ov(o,2);if(m===2||m===5)for(const x in k.sv)if(x.startsWith(dir+'\\'))delete k.sv[x];
 const cr=!ex||m===2;if(cr)k.put(hd,k.gb(d,308));k.dirs.add(dir);(k.links||(k.links=[])).unshift([root+':',dir]);if(k.g(7))k.w32(k.g(7),cr?1:2);if(k.g(8))k.w32(k.g(8),1);k.ov(o,0,cr?1:2)},
0x1025A:k=>{const r=k.str(k.g(3)).toLowerCase()+':';k.links=(k.links||[]).filter(x=>x[0]!==r);k.flush();k.ov(k.g(4),0)},
0x10260:k=>k.ov(k.g(7),0),
0x10219:k=>{const n=k.g(7),ids=k.g(8),ps=k.g(9),buf=k.g(10),o=k.r32(k.g(1)+0x54),need=8+n*(40+1000);if(!buf||k.r32(ps)<need){k.w32(ps,need);return k.ret(122)}
 k.w32(buf,n);k.w32(buf+4,buf+8);let x=buf+8+n*40;for(let i=0;i<n;i++){const id=k.r32(ids+i*4),e=buf+8+i*40;for(let j=0;j<40;j+=4)k.w32(e+j,0);k.w32(e+16,id);const v=k.sv['profile:\\'+id.toString(16)]?.data;if(!v){k.w8(e+24,id>>>28===6?6:1);continue}k.w32(e,2);k.U8.set(v.subarray(0,16),(e+24)&0x1fffffff);if(v[0]===6||v[0]===4){k.U8.set(v.subarray(16),x&0x1fffffff);k.w32(e+36,x);x+=1000}}k.ov(o,0,n)},
0x1021A:k=>{const n=k.g(5),p=k.g(6);for(let i=0;i<n;i++){const e=p+i*40,id=k.r32(e+16),t=id>>>28;const c=t===6||t===4?Math.min(k.r32(e+32),1000):0,v=new Uint8Array(16+c);v.set(k.gb(e+24,16));v[0]=t;if(c)v.set(k.gb(k.r32(e+36),c),16);k.sv['profile:\\'+id.toString(16)]={data:v}}k.log('profile write',n);k.flush();k.ov(k.g(7),0)},
0x102C5:k=>{k.onachs?.();k.ret(0)},
// shop screen: the menu sign that asks for it now says Extras
0x102C7:k=>{k.onshop?.();k.ret(0)},
0x102EE:k=>{const st=k.g(7),n=k.g(8);if(k.g(9))k.w32(k.g(9),n*500);const q=k.ach().slice(st);k.w32(k.g(10),k.handle({kind:'enum',q,sz:500,n,...k.event(0,1),fill:(k,b,L)=>{let x=b+L.length*36;const enc=t=>{t=t||'';const r=x;for(let i=0;i<t.length;i++)k.w16(x+i*2,t.charCodeAt(i));k.w16(x+t.length*2,0);x+=t.length*2+2;return r};L.forEach((a,i)=>{const e=b+i*36,g=k.sv['ach:\\'+a.id]?.data;[a.id,enc(a.name),enc(a.desc),enc(a.un),a.img,a.cred].forEach((v,j)=>k.w32(e+j*4,v));k.w32(e+24,0);k.w32(e+28,0);if(g)k.U8.set(g.subarray(0,8),(e+24)&0x1fffffff);k.w32(e+32,(g?0x20000:0)|9)})}}));k.ret(0)},
0x102F0:k=>k.ret(0x57),0x102F7:k=>k.live?k.live.enum():k.ret(0x57),
0x101F7:k=>{const a=k.g(3),m=k.g(4),o=k.g(5),b=k.g(6);if(a===0xFB){if(m===0xB0008){const n=k.r32(b),p=k.r32(b+4);for(let i=0;i<n;i++){const id=k.r32(p+i*8+4);if(!k.sv['ach:\\'+id]){const d=new Uint8Array(8);new DataView(d.buffer).setBigUint64(0,BigInt(Math.floor(k.epoch+k.now()+11644473600000))*10000n);k.put('ach:\\'+id,d);const t=k.ach().find(x=>x.id===id);k.log('achievement',id,t?.name);t&&k.onach?.(t)}}}
  else if(k.live&&m>=0xB0010)return k.ret(k.live.msg(m,o,b));
  else if(m>=0xB0010){if(!k.unk[m]){k.unk[m]=1;k.log('live msg refused',m.toString(16))}return k.ret(0x80004005)}}
 if(o)k.w32(o,0),k.w32(o+4,0),k.w32(o+24,0);k.ret(0)}
});
Kernel.prototype.execid=function(){if(!this.eid){this.eid=this.kalloc(32);[0,0x101,0x101,0x584107EF,0x00000000].forEach((v,i)=>this.w32(this.eid+i*4,v))}return this.eid};
if(typeof module!=='undefined')module.exports={Kernel,Heap,K};
Kernel.prototype.dumpT=function(t){const c=this.cur;this.load(t);const s=t.name+' pc '+this.pc().toString(16)+' lr '+this.lr().toString(16)+this.bt()+' | '+[...Array(32).keys()].map(i=>'r'+i+'='+this.g(i).toString(16)).join(' ');this.cur=c;return s};

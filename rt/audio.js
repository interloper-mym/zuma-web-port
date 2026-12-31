'use strict';
// XAudio render driver + XMA contexts. Guest mixer runs for real; XMA packets come pre-decoded.
class Audio360{
constructor(o){this.snd=o.snd||{};this.log=o.log;this.cb=0;this.q=[];this.frames=0;this.map=new Map;this.cx=new Map}
// render driver: guest hands over 256 samples x 6 channel float frames, 48 kHz, planar big-endian
reg(k){const p=k.g(3);this.cb=k.r32(p);this.arg=k.r32(p+4);this.argp=k.kalloc(16);k.w32(this.argp,this.arg);k.w32(k.g(4),0x41550000);this.th=k.mkThread(0,0,0x20000,0,'xaudio');k.threads.pop();k.log('audio driver',this.cb.toString(16));k.ret(0)}
submit(k){const p=k.g(4)&0x1fffffff,D=k.DV,L=new Float32Array(256),R=new Float32Array(256);if(p)for(let i=0;i<256;i++){const c=D.getFloat32(p+2048+i*4)*.7071,f=ch=>D.getFloat32(p+ch*1024+i*4);const s=(f(2))*.7071;L[i]=f(0)+s+f(4)*.7071;R[i]=f(1)+s+f(5)*.7071}this.frames++;this.out&&this.out(L,R);k.ret(0)}
// ask guest mixer for one frame: runs client callback on its own thread context
tick(k){if(!this.cb||this.busy)return;const t=this.th;this.busy=true;t.dead=false;t.wait=null;t.setpc(this.cb);t.setlr(0xFFFFFFF0);t.set(3,this.argp);t.set(1,t.st+t.stk-0x100);t.set(13,t.pcr);t.onexit=()=>{this.busy=false};if(!k.threads.includes(t))k.threads.push(t)}
// ---- XMA. index: Map(hash of packet 0 -> {ch,rate,pcm:Int16Array,packets})
static hash(U,o){let h=2166136261;for(let i=0;i<256;i++)h=Math.imul(h^U[o+i],16777619);return h>>>0}
list(){return[...this.map.values()]}
add(first,ch,rate,packets,pcm,name){this.map.set(Audio360.hash(first,0),{ch,rate,packets,pcm,name})}
ctx(k){const c=this.cx.get(k.g(3));if(!c&&!this.cw){this.cw=1;k.log('xma ctx?',k.g(3).toString(16),k.g(4).toString(16),k.lr().toString(16),k.bt(),[...this.cx.keys()].map(x=>x.toString(16)).join())}return c||(this.nul=this.nul||{b:[{p:0,n:0,v:0},{p:0,n:0,v:0}],cur:0,rd:32,out:0,blocks:30,r:0,w:0,ov:0,on:0,loop:0})}
buf(k,c,i){const b=c.b[i];b.s=this.map.get(Audio360.hash(k.U8,b.p&0x1fffffff))||null;b.pos=0;if(!b.s){k.log('XMA unknown data',b.p.toString(16),b.n)}else if(!b.s.u){b.s.u=1;k.log('XMA play',b.s.name,'pk',b.n,b.s.packets,'ring',c.blocks)}}
run(k,c){if(!c.on||!c.ov)return;let gd=0;for(;;){if(gd++>600){k.log('GUARD audio',c.r,c.w,c.blocks,c.loop,c.full,c.b[c.cur].pos,c.b[c.cur].s?.name);c.ov=0;break}const b=c.b[c.cur];if(!b.v)break;if(b.pos===undefined)this.buf(k,c,c.cur);const s=b.s;const total=s?s.pcm.length:0;
  let free=(c.r-c.w+c.blocks)%c.blocks;if(!free)free=c.full?0:c.blocks;if(!free){c.ov=0;break}
  if(b.pos<total){let n=Math.min(free,c.blocks-c.w),o=(c.out&0x1fffffff)+c.w*256;for(let j=0;j<n*128;j++){const v=b.pos<total?s.pcm[b.pos++]:0;k.DV.setInt16(o+j*2,v)}c.w=(c.w+n)%c.blocks;c.full=c.w===c.r;if(c.full){c.ov=0}}
  if(b.pos>=total){if(c.loop&&s){if(c.loop<255)c.loop--;b.pos=0}else{b.v=0;b.pos=undefined;c.cur^=1;c.rd=32;continue}}
  c.rd=32+Math.floor((b.n*16384-64)*b.pos/Math.max(total,1));if(c.full)break}}
}
Audio360.K={
0x224:k=>{const a=k.kalloc(64);k.audio.cx.set(a,{b:[{p:0,n:0,v:0},{p:0,n:0,v:0}],cur:0,rd:32,out:0,blocks:0,r:0,w:0,full:false,ov:0,on:0,loop:0});k.w32(k.g(3),a);k.ret(0)},
0x226:k=>{if(k.audio.cx.delete(k.g(3)))k.heapK.rel(k.g(3));k.ret(0)},
0x225:k=>{const c=k.audio.ctx(k),i=k.g(4);c.b=[{p:k.r32(i),n:k.r32(i+4),v:0},{p:k.r32(i+8),n:k.r32(i+12),v:0}];c.cur=0;c.rd=k.r32(i+16);c.out=k.r32(i+20);c.blocks=k.r32(i+24)||32;c.r=c.w=0;c.full=false;c.ov=0;c.on=0;c.loop=k.r8(i+0x34);k.ret(0)},
0x236:k=>{const c=k.audio.ctx(k),i=k.g(4);c.loop=k.r8(i+8);k.ret(0)},
0x238:k=>{const c=k.audio.ctx(k);k.audio.run(k,c);k.ret(c.rd)},0x237:k=>{const c=k.audio.ctx(k);c.rd=k.g(4);c.b[c.cur].pos=undefined;k.ret(0)},
0x232:k=>{const c=k.audio.ctx(k);c.b[0].p=k.g(4);c.b[0].n=k.g(5);c.b[0].pos=undefined;k.ret(0)},0x233:k=>{const c=k.audio.ctx(k);c.b[1].p=k.g(4);c.b[1].n=k.g(5);c.b[1].pos=undefined;k.ret(0)},
0x22F:k=>{const c=k.audio.ctx(k);k.audio.run(k,c);k.ret(c.b[0].v)},0x231:k=>{const c=k.audio.ctx(k);k.audio.run(k,c);k.ret(c.b[1].v)},0x22E:k=>{k.audio.ctx(k).b[0].v=1;k.ret(0)},0x230:k=>{k.audio.ctx(k).b[1].v=1;k.ret(0)},
0x22D:k=>{const c=k.audio.ctx(k);k.audio.run(k,c);k.ret(c.ov)},0x22C:k=>{k.audio.ctx(k).ov=1;k.ret(0)},
0x22B:k=>k.ret(k.audio.ctx(k).r),0x22A:k=>{const c=k.audio.ctx(k),v=k.g(4);if(v>=c.blocks&&!c.rl){c.rl=1;k.log('xma read off',v,'of',c.blocks,'w',c.w)}if(v%c.blocks!==c.r)c.full=false;c.r=v%c.blocks;k.ret(0)},0x229:k=>{const c=k.audio.ctx(k);k.audio.run(k,c);k.ret(c.w)},
0x234:k=>k.ret(1),0x227:k=>{const c=k.audio.ctx(k);c.on=1;k.audio.run(k,c);k.ret(0)},0x228:k=>{const c=k.audio.ctx(k);c.on=0;k.ret(0)},0x235:k=>k.ret(0)};
if(typeof module!=='undefined')module.exports={Audio360};

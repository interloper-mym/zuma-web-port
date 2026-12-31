'use strict';
// PM4 command processor
class GPU{constructor(r){this.r=r;this.regs=new Uint32Array(0x8000);this.rf=new Float32Array(this.regs.buffer);this.stat={};this.rp=0;this.shaders={};this.unk={}}
ring(p,n){this.rb=p&0x1fffffff;this.rn=n>>2;this.rp=0;this.k.log('ring',p.toString(16),n)}
pump(){if(!this.rb)return;const k=this.k,raw=k.r32(0x7FC80714);const w=raw<this.rn?raw:((raw>>>24)|(raw>>>8&0xff00)|(raw<<8&0xff0000)|(raw<<24))>>>0;if(w===this.rp||w>=this.rn)return;
 let gd=0;while(this.rp!==w){if(gd++>300000){k.log('GUARD ring',this.rp,w,this.rn,raw.toString(16));this.rp=w;break}const n=this.pkt(this.rb,this.rp,this.rn);if(n<0)break;this.rp=(this.rp+n)%this.rn}if(this.rptrWB)k.w32(this.rptrWB,this.rp);k.w32(0x7FC80710,this.rp)}
ib(a,n){let i=0;while(i<n){const m=this.pkt(a,i,1e9);if(m<0)break;i+=m}}
w(r,v){this.regs[r]=v;if(r===0xA31&&this.r)this.r.dirty(this.regs[0xA30]&0x1fffffff,this.regs[0xA2F]);
 if(r>=0x578&&r<0x580){const i=r-0x578,mask=this.regs[0x1DC],ad=this.regs[0x1DD];if(mask>>i&1)this.k.w32((ad&~3)+i*4,v)}}
wm(a,v,e){this.k.w32(a,this.sw(this.sw(v,e),2))}rm(a){return this.sw(this.sw(this.k.r32(a&~3),2),a&3)}
sw(v,e){return e===1?((v&0xff00ff)<<8|v>>>8&0xff00ff)>>>0:e===2?((v>>>24)|(v>>>8&0xff00)|(v<<8&0xff0000)|(v<<24))>>>0:e===3?((v<<16)|(v>>>16))>>>0:v}
pkt(b,i,wr){const k=this.k,rd=j=>k.r32(b+((i+j)%wr)*4),h=rd(0),ty=h>>>30;if(this.dbg&&this.dbg-->0)k.log('pkt',b.toString(16),i,h.toString(16),[1,2,3,4,5,6].map(j=>rd(j).toString(16)).join(' '));
 if(ty===2)return 1;if(ty===0){const n=(h>>>16&0x3fff)+1,r=h&0x7fff,one=h>>>15&1;for(let j=0;j<n;j++)this.w(one?r:r+j,rd(1+j));return n+1}
 if(ty===1){this.w(h&0x7ff,rd(1));this.w(h>>>11&0x7ff,rd(2));return 3}
 const op=h>>>8&0x7f,n=(h>>>16&0x3fff)+1;this.stat[op.toString(16)]=(this.stat[op.toString(16)]||0)+1;
 if(h===0)return 1;
 if(h&1&&!((this.binS??0xffffffff)&(this.binM??0xffffffff)))return n+1;
 switch(op){case 0x10:break;
 case 0x3F:case 0x37:this.ib(rd(1)&0x1fffffff,rd(2)&0xfffff);break;
 case 0x3C:{const info=rd(1),a=rd(2),ref=rd(3),m=rd(4);const v=((info&0x10)?this.rm(a):this.regReadW(a))&m;const f=info&7;const hit=[1,v<ref,v<=ref,v===ref,v!==ref,v>=ref,v>ref,1][f];if(!hit){if(this.stall===undefined)this.stall=0;if(this.stall++<3)k.log('WAIT_REG_MEM unmet',info.toString(16),a.toString(16),ref.toString(16),v.toString(16))}break}
 case 0x21:{const r=rd(1);const am=rd(2),om=rd(3);let v=this.regs[r&0x1fff];v&=r>>>31?this.regs[am&0x1fff]:am;v|=r>>>30&1?this.regs[om&0x1fff]:om;this.w(r&0x1fff,v);break}
 case 0x3E:{const r=rd(1),a=rd(2);this.wm(a&~3,this.regs[r&0x7fff],a&3);break}
 case 0x3D:{const a=rd(1);for(let j=0;j<n-1;j++)this.wm((a&~3)+j*4,rd(2+j),a&3);break}
 case 0x45:{const info=rd(1),a=rd(2),ref=rd(3),m=rd(4),v=((info&0x10)?this.rm(a):this.regs[a&0x7fff])&m;if([0,v<ref,v<=ref,v===ref,v!==ref,v>=ref,v>ref,1][info&7]){const wa=rd(5),wd=rd(6);if(info&0x100)this.wm(wa&~3,wd,wa&3);else this.w(wa&0x7fff,wd)}break}
 case 0x46:this.w(0x21F9,rd(1)&0x3f);break;
 case 0x58:{const e=rd(1),a=rd(2),v=rd(3);this.w(0x21F9,e&0x3f);this.wm(a&~3,e>>>31?k.frames:v,a&3);break}
 case 0x5A:{const a=rd(2);const x=[0,1280>>3,0,720>>3,0,1];x.forEach((v,j)=>k.w16((a&~3)+j*2,v));break}
 case 0x5B:break;
 case 0x22:this.draw(rd(2),n>2?rd(3):0,n>3?rd(4):0);break;case 0x36:this.draw(rd(1),0,0);break;
 case 0x2D:{const o=rd(1),ty=o>>>16&255,ix=(o&0x7ff)+[0x4000,0x4800,0x4900,0x4908,0x2000][ty];for(let j=0;j<n-1;j++)this.w(ix+j,rd(2+j));break}
 case 0x2F:{const a=rd(1)&0x1fffffff,o=rd(2),c=rd(3)&0xfff,ix=(o&0x7ff)+[0x4000,0x4800,0x4900,0x4908,0x2000][o>>>16&255];for(let j=0;j<c;j++)this.w(ix+j,k.r32(a+j*4));break}
 case 0x55:{const o=rd(1)&0xffff;for(let j=0;j<n-1;j++)this.w(o+j,rd(2+j));break}
 case 0x27:{const a=rd(1),ty=a&3,sz=rd(2)&0xffff;this.im(ty,(a&~3)&0x1fffffff,sz);break}
 case 0x2B:{const ty=rd(1)&3,sz=rd(2)&0xffff;const u=new Uint32Array(sz);for(let j=0;j<sz;j++)u[j]=rd(3+j);this.imw(ty,u);break}
 case 0x3B:break;case 0x54:{const m=rd(1);for(let c=0;c<6;c++)if(m>>c&1){k.interrupt(1);break}break}
 case 0x64:k.frames++;this.r?.swap(this,rd(2));this.stat.swap=(this.stat.swap||0)+1;break;
 case 0x50:this.binM=rd(1);break;case 0x51:this.binS=rd(1);break;case 0x60:this.binM=0xffffffff;break;case 0x61:break;case 0x62:break;case 0x63:break;case 0x48:break;case 0x26:case 0x4B:case 0x4C:case 0x5E:break;
 default:if(!this.unk[op]){this.unk[op]=1;k.log('PM4 op?',op.toString(16),n)}}
 return n+1}
regReadW(a){return this.regs[a&0x7fff]}
im(ty,a,sz){const u=new Uint32Array(sz);for(let j=0;j<sz;j++)u[j]=this.k.r32(a+j*4);this.imw(ty,u)}
imw(ty,u){let h=2166136261;for(const x of u){h=Math.imul(h^x,16777619);h^=h>>>13}h=(h>>>0).toString(16);const s=this.shaders[h]||(this.shaders[h]={h,ty,u,n:0});if(!s.n++)this.onsh?.(s),this.k.log('shader',ty?'PS':'VS',h,u.length);if(ty===0)this.vs=s;else this.ps=s}
draw(init,a,b){this.stat.draw=(this.stat.draw||0)+1;const prim=init&63,src=init>>>6&3,n=init>>>16;const kk='p'+prim+'s'+src+'e'+(this.regs[0x2208]&7);this.stat[kk]=(this.stat[kk]||0)+1;this.r?.draw(this,prim,src,n,init>>>11&1,a,b)}
}
if(typeof module!=='undefined')module.exports={GPU};

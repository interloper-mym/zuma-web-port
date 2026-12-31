'use strict';
// Mouse, touch and smooth key turning, done through the game's own code:
//  board+612/616 = aim point (640x480 space), 820730f8 = turn frog to aim point, 820ddfd0 = WidgetManager::SetFocus
const APP=0x823d13b8,BOARD_VT=0x820011e0,MGR_VT=0x82011dec;
Kernel.prototype.call=function(pc,...a){const t=this.irq,p=this.cur;if(p)this.save_(p);const sb=this.U32[this.bud];t.setpc(pc);t.setlr(0xFFFFFFF0);a.forEach((v,i)=>t.set(3+i,v));t.set(1,t.st+t.stk-0x100);t.set(13,t.pcr);this.load(t);let r;for(let i=0;i<50;i++){r=this.x.run(200000);if(r===1)break}const v=this.g(3),bad=this.pc()!==0xFFFFFFF0;this.cur=null;if(p)this.load(p);this.U32[this.bud]=sb;if(bad)this.log('call stuck',pc.toString(16));return v};
const heapPtr=p=>p>=0x43000000&&p<0x47000000&&!(p&3);
window.mouseMap=function(k,m){const K=this.k,r={};let mg=m.mgr;if(!mg){for(let i=0;i<460;i++){const p=k.r32(APP+i*4);if(heapPtr(p)&&k.r32(p)===MGR_VT){mg=m.mgr=p;break}}if(!mg)return r}
 const fc=k.r32(mg+56),b=k.r32(APP+1620),x=(m.x-240)/1.25,y=(m.y-60)/1.25,now=performance.now();
 if(heapPtr(b)&&k.r32(b)===BOARD_VT&&fc===b){const gun=k.r32(b+600);if(!heapPtr(gun))return r;const gx=k.r32(gun+8),gy=k.r32(gun+12);let ax,ay;r.play=1;
  // keys turn the frog: slow at first, then fast
  const L=this.keys.down('left',K),R=this.keys.down('right',K);if(L!==R&&(L||R)){if(!m.t0){m.t0=now;m.tl=now}const v=Math.min(4.5,.7+(now-m.t0)/110),a=k.DV.getFloat32((gun+4)&0x1fffffff),n=a+(R?-1:1)*-v*Math.min(.1,Math.max(.012,(now-m.tl)/1000));m.tl=now;m.used=0;const z=m.ang!==undefined&&Math.abs(Math.sin((m.ang-a)/2))<.02?m.ang+(n-a):n;m.ang=z;ax=gx+Math.round(Math.sin(z)*2000);ay=gy+Math.round(Math.cos(z)*2000)}else{m.t0=0;m.ang=undefined;if(m.used){ax=Math.round(x);ay=Math.round(y)}}
  r.strip=12;if(ax!==undefined&&(ax!==m.ax||ay!==m.ay||m.b!==b)&&!(ax===gx&&ay===gy)){m.ax=ax;m.ay=ay;m.b=b;k.w32(b+612,ax);k.w32(b+616,ay);k.call(0x820730f8,b,99)}return r}
 m.ax=undefined;
 // menus: walk the button ring of the focused item, focus the one under the pointer
 if(m.used&&heapPtr(fc)){const S=new Set([fc]);for(const p of S){if(S.size>24)break;for(const o of[64,68]){const q=k.r32(p+o);if(heapPtr(q)&&(k.r32(q)>>>17)===0x4100&&k.r32(q+8)<640&&k.r32(q+12)<480&&k.r32(q+16)<=640&&k.r32(q+20)<=480)S.add(q)}}
  let hit=0,loose=0;for(const p of S){const X=k.r32(p+8)|0,Y=k.r32(p+12)|0,W=(k.r32(p+16)|0)||(loose=1,110),H=k.r32(p+20)|0;if(x>=X&&x<X+W&&y>=Y&&y<Y+H&&!k.r8(p+31)){if(!hit){hit=p;continue}
   // main menu signs slant, so their boxes overlap: the lower one starts at a slanted line
   const Z=k.r32(hit+12)|0,lo=Y>Z?p:hit,hi=Y>Z?hit:p;hit=y-(x-(k.r32(lo+8)|0))*.14>=(k.r32(lo+12)|0)?lo:hi}}
  if(S.size>1){if(hit){if(hit!==fc&&(m.hx!==m.x||m.hy!==m.y||K.MouseL))k.call(0x820ddfd0,mg,hit)}else if(!loose)r.noClick=1}m.hx=m.x;m.hy=m.y;
  // slider: press left/right till knob is under the pointer
  if(hit&&k.r32(hit)===0x820131d8){r.noClick=1;const v=k.DV.getFloat64((hit+80)&0x1fffffff),t=(x-k.r32(hit+8)-12)/(k.r32(hit+16)-24);if(K.MouseL&&Math.abs(v-t)>.06&&now%120<60)r.b=t<v?4:8}}
 return r};

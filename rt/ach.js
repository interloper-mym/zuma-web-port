// stands in for the console's own achievement list and pop-up (system UI, not part of the game)
window.achUI=function(k){const box=document.getElementById('ach'),toast=document.getElementById('toast'),pics={};let up=null,tt;
const pic=id=>{if(pics[id])return pics[id];const b=0x024a0000,D=k.DV,n=D.getUint32(b+12),base=b+24+D.getUint32(b+8)*18+D.getUint32(b+16)*8;for(let i=0;i<n;i++){const e=b+24+i*18;if(D.getUint16(e)===2&&D.getUint32(e+6)===id){const o=base+D.getUint32(e+10);return pics[id]=URL.createObjectURL(new Blob([k.U8.slice(o,o+D.getUint32(e+14))],{type:'image/png'}))}}return ''};
const el=(t,p,x)=>{const e=document.createElement(t);if(x!=null)e.textContent=x;p.append(e);return e};
const close=()=>{box.hidden=true;k.ui=0;removeEventListener('keydown',up,true);up=null};
k.onachs=()=>{if(up)return;box.textContent='';const A=k.ach(),got=a=>!!k.sv['ach:\\'+a.id];el('h2',box,'Achievements  '+A.filter(got).length+' / '+A.length);const l=el('div',box);
for(const a of A){const d=el('div',l);d.className=got(a)?'got':'';const m=el('img',d);m.src=pic(a.img);m.alt='';const t=el('div',d);el('b',t,a.name);el('span',t,got(a)?a.desc:a.un||a.desc);el('i',d,a.cred+' G')}
const b=el('button',box,'Back');b.onclick=close;box.hidden=false;k.ui=1;
up=e=>{e.stopImmediatePropagation();if(/^F\d/.test(e.code))return;e.preventDefault();if(e.code==='ArrowDown')l.scrollTop+=70;else if(e.code==='ArrowUp')l.scrollTop-=70;else if(!e.repeat)close()};addEventListener('keydown',up,true);
let was=1;const gp=()=>{if(!up)return;let n=0,y=0;for(const g of navigator.getGamepads?.()||[])if(g){n|=g.buttons[0]?.pressed||g.buttons[1]?.pressed;y+=Math.abs(g.axes[1])>.3?g.axes[1]:0;y+=(g.buttons[13]?.pressed?1:0)-(g.buttons[12]?.pressed?1:0)}l.scrollTop+=y*8;if(n&&!was)return close();was=n;requestAnimationFrame(gp)};gp()};
k.onach=a=>{toast.textContent='';const m=el('img',toast);m.src=pic(a.img);m.alt='';const t=el('div',toast);el('span',t,'Achievement unlocked');el('b',t,a.cred+' G  '+a.name);toast.hidden=false;clearTimeout(tt);tt=setTimeout(()=>toast.hidden=true,5000)};
for(const n of['mousedown','mouseup','mousemove','pointerdown','pointerup','pointermove','touchstart','touchmove','touchend','wheel','contextmenu'])box.addEventListener(n,e=>e.stopPropagation())};

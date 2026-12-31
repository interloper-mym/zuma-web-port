// guest call on main thread while it sleeps; state restored after
window.gcall=(pc,...a)=>new Promise((ok,no)=>{const k=window.K,t=k.main;let n=0;const go=()=>{if(!t.wait||k.cur){if(n++>2000)return no('no sleep');return setTimeout(go,1)}
 const ctx=t.ctx.slice(),wt=t.wait;t.wait=null;const o=k.cur;k.load(t);const sp=k.g(1)-0x400;k.U32[k.OPC]=pc;k.U32[k.OLR]=0xFFFFFFF0;t.set?0:0;k.save_(t);k.cur=o||null;t.set(1,sp);a.forEach((v,i)=>t.set(3+i,v));k.w32(sp,0);
 t.onexit=()=>{const r=k.g(3);t.dead=false;t.onexit=null;setTimeout(()=>ok(r));t.ctx.set(ctx);t.wait={f:()=>false,end:k.now()+1};t.ret0=1};};go()});
window.B=()=>window.K.r32(0x823d13b8+1620);
window.gs=(p)=>{const k=window.K,c=k.r32(p+24),n=k.r32(p+20);return k.str(c>=16?k.r32(p+4):p+4,Math.min(n+1,80))};
window.lv=()=>{const k=window.K,b=B(),d=k.r32(b+232);return{i:k.r32(b+604),st:k.r32(d+164)+1,lv:k.r32(d+168)+1,id:gs(d+4),score:k.r32(b+180),need:k.r32(b+416)}};1

// online leaderboards: stands in for Xbox Live stats. talks to Supabase (see supabase.sql). off when no url/key is set.
window.live360=function(k,cfg){if(!cfg||!cfg.url||!cfg.key)return;const rnd=n=>{const b=crypto.getRandomValues(new Uint8Array(n));return[...b].map(x=>x.toString(16).padStart(2,'0')).join('')};
let me;try{me=JSON.parse(localStorage.getItem('zuma360-player'))}catch{}
const okName=s=>String(s||'').replace(/[^A-Za-z0-9 _-]/g,'').replace(/ +/g,' ').trim().slice(0,15);
if(!me||!/^[0-9a-f]{12}$/.test(me.id)||!/^[0-9a-f]{32}$/.test(me.secret))me={id:rnd(6),secret:rnd(16),name:'Player'+(1000+crypto.getRandomValues(new Uint16Array(1))[0]%9000)};me.name=okName(me.name)||'Player';
const keep=()=>{try{localStorage.setItem('zuma360-player',JSON.stringify(me))}catch{}};keep();
const rpc=async(fn,body)=>{const h={apikey:cfg.key,'Content-Type':'application/json'};if(cfg.key.startsWith('eyJ'))h.Authorization='Bearer '+cfg.key;
 const r=await fetch(cfg.url.replace(/\/+$/,'')+'/rest/v1/rpc/'+fn,{method:'POST',headers:h,body:JSON.stringify(body),signal:AbortSignal.timeout(8000)});if(!r.ok)throw Error(fn+' '+r.status+' '+(await r.text()).slice(0,200));const t=await r.text();return t?JSON.parse(t):null};
const L=k.live={me,setName(s){const n=okName(s);if(!n)return me.name;me.name=n;keep();rpc('zuma_rename',{p_id:me.id,p_secret:me.secret,p_name:n}).catch(e=>k.log('live',e.message));return n},xuid(p){k.w32(p,(0x00090000|parseInt(me.id.slice(0,4),16))>>>0);k.w32(p+4,parseInt(me.id.slice(4),16))},pend:0};
const hexId=p=>(k.r32(p)&0xffff).toString(16).padStart(4,'0')+k.r32(p+4).toString(16).padStart(8,'0');
// finish an overlapped call later, once the answer is here
const done=(o,code,len)=>{k.w32(o,code);k.w32(o+4,len);k.w32(o+24,code?(0x80070000|code)>>>0:0);const ev=k.r32(o+12),e=ev&&k.hsig(ev);if(e)k.w32(e+4,1)};
const later=(o,p,ok)=>{k.w32(o,997);L.pend++;p.then(ok,e=>{k.log('live fail',e.message);return[1627,0]}).then(([c,n])=>{L.pend--;if(k.r32(o)===997)done(o,c,n)})};
const spec=p=>{const n=k.r32(p+4);return{view:k.r32(p),cols:[...Array(Math.min(n,64)).keys()].map(i=>k.r16(p+8+i*2))}};
const size=(rows,sp)=>8+16+rows*(48+sp.cols.length*24)+16;
// XUSER_STATS_READ_RESULTS with one view
const fill=(buf,sp,res)=>{const R=res.rows,V=buf+8,W=V+16,C=W+R.length*48;k.w32(buf,1);k.w32(buf+4,V);k.w32(V,sp.view);k.w32(V+4,res.total);k.w32(V+8,R.length);k.w32(V+12,R.length?W:0);
 R.forEach((r,i)=>{const p=W+i*48,c=C+i*sp.cols.length*24;k.w32(p,(0x00090000|parseInt(r.id.slice(0,4),16))>>>0);k.w32(p+4,parseInt(r.id.slice(4),16));k.w32(p+8,r.rank);k.w32(p+12,0);k.w64(p+16,r.a);k.puts(p+24,okName(r.name)||'Player');k.w32(p+40,sp.cols.length);k.w32(p+44,c);
  sp.cols.forEach((id,j)=>{const q=c+j*24,v=id===1?[2,r.b]:null;k.w16(q,id);for(let z=2;z<24;z+=2)k.w16(q+z,0);if(v==null)k.w8(q+8,0xFF);else{k.w8(q+8,v[0]);if(v[0]===2)k.w64(q+16,v[1]);else k.w32(q+16,v[1]>>>0)}})})};
L.msg=(m,o,b)=>{
 if(m===0xB0021){const n=k.r32(b+4),xs=k.r32(b+8),sp=spec(k.r32(b+16)),out=k.r32(b+24),ids=[...Array(Math.min(n,101)).keys()].map(i=>hexId(xs+i*8));k.log('live read',sp.view,'cols',sp.cols.join(),'ids',ids.join());later(o,rpc('zuma_players_on',{p_board:sp.view,p_ids:ids}).catch(e=>{k.log('live fail',e.message);return{total:0,rows:[]}}),r=>{
  // Live answers for every asked player; one with no score yet has rank 0. the game will not post without that row
  for(const id of ids)if(!r.rows.some(x=>x.id===id))r.rows.push({rank:0,id,name:id===me.id?me.name:'Player',a:0,b:0});fill(out,sp,r);return[0,0]});return 997}
 if(m===0xB0025){if(k.cheat){k.log('live write skipped: debug round');k.cheatPost();done(o,0,0);return 997}const nv=k.r32(b+16),pv=k.r32(b+20),jobs=[];for(let i=0;i<nv;i++){const v=pv+i*12,view=k.r32(v),np=k.r32(v+4),pp=k.r32(v+8),props={};for(let j=0;j<Math.min(np,64);j++){const q=pp+j*24,t=k.r8(q+8);props[k.r32(q).toString(16)]=[t,t===2||t===7?(k.r32(q+16)|0)*4294967296+k.r32(q+20):k.r32(q+16)|0]}k.log('live write',view,JSON.stringify(props));jobs.push(L.post(view,props))}later(o,Promise.all(jobs),()=>[0,0]);return 997}
 if(m>=0xB0010&&m<=0xB0020){k.log('live session',m.toString(16));if(!o)return 0;done(o,0,0);return 997}
 k.log('live msg',m.toString(16));if(!o)return 0;done(o,0,0);return 997};
// board 1: score + level (stage*2^32+level). board 2: total rank + total score. kept on disk till the server has it, so a lost net loses nothing
let Q={};try{Q=JSON.parse(localStorage.getItem('zuma360-unsent'))||{}}catch{}const keepQ=()=>{try{localStorage.setItem('zuma360-unsent',JSON.stringify(Q))}catch{}};
const send=async v=>{const q=Q[v];if(!q)return;await rpc('zuma_submit',{p_id:me.id,p_secret:me.secret,p_name:me.name,p_board:+v,p_a:q[0],p_b:q[1]});if(Q[v]===q){delete Q[v];keepQ()}};
L.post=(view,props)=>{const g=i=>Math.max(0,Math.min(99999999999,props[i]?.[1]||0)),n=view===1?[g('20000002'),g('20000004')]:[g('20000006'),g('20000007')],q=Q[view];if(view!==1&&view!==2)return;
 Q[view]=!q?n:view===2?[Math.max(q[0],n[0]),Math.max(q[1],n[1])]:n[0]>=q[0]?n:q;keepQ();return send(view)};
const flush=()=>{for(const v in Q)send(v).catch(e=>k.log('live unsent',e.message))};flush();addEventListener('online',flush);
L.enum=()=>{const type=k.g(4),lo=k.g(5),hi=k.U32[k.R+11]&0xffff,n=Math.min(k.g(6),100),sp=spec(k.g(8)),pcb=k.g(9),ph=k.g(10);
 const a={p_board:sp.view,p_count:n,p_start:type===1?Math.max(1,lo):null,p_around:type===0?hi.toString(16).padStart(4,'0')+lo.toString(16).padStart(8,'0'):null};k.log('live enum',type,JSON.stringify(a),'cols',sp.cols.join());if(pcb)k.w32(pcb,size(n,sp));
 k.w32(ph,k.handle({kind:'enum',live:1,sp,a,used:0,...k.event(0,1)}));k.ret(0)};
L.next=(h,buf,pc,o)=>{if(h.used)return k.ov(o,18);h.used=1;later(o,rpc('zuma_board',h.a),r=>{if(!r.rows.length)return[18,0];fill(buf,h.sp,r);if(pc)k.w32(pc,r.rows.length);return[0,r.rows.length]});k.ret(997)};
};

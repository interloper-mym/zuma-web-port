'use strict';
const $=i=>document.getElementById(i);
const unb=s=>{if(Uint8Array.fromBase64)return Uint8Array.fromBase64(s);const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u};
const part=async(id)=>{const e=$('d-'+id),raw=unb(e.textContent.trim());const gz=e.dataset.gz;e.remove();if(!gz)return raw;return new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())};
// ---- input: gamepad + keyboard + mouse + touch -> Xbox pad state
class Input{constructor(cv){this.keys=new Keys;this.k={};this.d={};this.see={};this.up={};this.pk=0;this.last='';this.m={x:640,y:360,used:0};
 addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey)return;if(!e.repeat)this.press(e.code);if(this.keys.used(e.code)||/Arrow|Space|Tab|Backspace/.test(e.code))e.preventDefault();if(this.keys.is('full',e.code)&&!e.repeat)full()});addEventListener('keyup',e=>this.release(e.code));addEventListener('blur',()=>{this.k={}});
 const mv=e=>{const r=cv.getBoundingClientRect();this.m.x=(e.clientX-r.left)*1280/r.width;this.m.y=(e.clientY-r.top)*720/r.height;this.m.used=1};
 // mouse: left fires, right swaps. touch: drag aims, lift fires, second finger swaps
 let id=null;const B=['MouseL','MouseL','MouseR'];
 cv.addEventListener('pointermove',e=>{if(e.pointerType!=='touch'||e.pointerId===id)mv(e)});
 cv.addEventListener('pointerdown',e=>{e.preventDefault();if(e.pointerType==='touch'){$('pad').hidden=false;if(id!==null){this.tap('MouseR');return}id=e.pointerId;mv(e)}else{mv(e);this.press(B[e.button]||'MouseL')}cv.setPointerCapture(e.pointerId)});
 cv.addEventListener('pointerup',e=>{if(e.pointerType==='touch'){if(e.pointerId===id){id=null;mv(e);this.tap('MouseL')}}else this.release(B[e.button]||'MouseL')});
 cv.addEventListener('pointercancel',e=>{if(e.pointerId===id)id=null;this.release('MouseL');this.release('MouseR')});cv.addEventListener('contextmenu',e=>e.preventDefault());
 cv.addEventListener('wheel',e=>{e.preventDefault();const n=performance.now();if(n-(this.wh||0)>160){this.wh=n;this.tap(e.deltaY>0?'WheelD':'WheelU')}},{passive:false});
 for(const b of $('pad').children)b.addEventListener('pointerdown',e=>{e.preventDefault();this.tap('Pad'+b.dataset.k)})}
 press(c){this.k[c]=1;this.d[c]=performance.now();this.see[c]=0;delete this.up[c];if(!/^(Mouse|Wheel|Pad)/.test(c))this.m.used=0}
 release(c){if(this.k[c])this.up[c]=Math.max(performance.now(),(this.d[c]||0)+70)}
 tap(c){const u=this.m.used;this.press(c);this.m.used=u;this.release(c)}
 state(k){const p=k.g(5),u=k.g(3)&255;if(u!==0&&u!==255)return k.ret(0x48F);const K=this.k;for(const c in this.up)if(performance.now()>=this.up[c]&&this.see[c]){delete this.up[c];K[c]=0}for(const c in K)if(K[c])this.see[c]=1;let b=0,lt=0,rt=0,lx=0,ly=0,rx=0,ry=0;const on=(c,v)=>{for(const x of c)if(K[x]){b|=v;break}};
  const M=this.keys.map;on([...M.up,'WheelU'],1);on([...M.down,'WheelD'],2);on(M.left,4);on(M.right,8);on([...M.start,'PadStart'],0x10);on(M.back,0x20);on([...M.fire,'MouseL'],0x1000);on([...M.swap,'MouseR','PadB'],0x2000);on(M.x,0x4000);on(M.y,0x8000);on(M.lb,0x100);on(M.rb,0x200);let pad=0;
  for(const g of navigator.getGamepads?.()||[]){if(!g||!g.connected)continue;const B=i=>g.buttons[i]?.pressed,M=[0x1000,0x2000,0x4000,0x8000,0x100,0x200,0,0,0x20,0x10,0x40,0x80,1,2,4,8];M.forEach((v,i)=>{if(v&&B(i))b|=v});lt=Math.max(lt,(g.buttons[6]?.value||0)*255|0);rt=Math.max(rt,(g.buttons[7]?.value||0)*255|0);const A=i=>Math.max(-32767,Math.min(32767,(g.axes[i]||0)*32767|0));if(Math.hypot(g.axes[0]||0,g.axes[1]||0)>.15){lx=A(0);ly=-A(1);pad=1;this.m.used=0}if(Math.hypot(g.axes[2]||0,g.axes[3]||0)>.15){rx=A(2);ry=-A(3)}}
  const z=!k.ui&&this.mouse&&this.mouse(k,this.m);if(z){if(z.play){b&=~z.strip;lx=pad?lx:0;ly=pad?ly:0}if(z.noClick&&K.MouseL)b&=~0x1000;b|=z.b||0}
  // console screen on top: game sees idle pad till buttons are let go
  if(k.ui)this.held=1;else if(!b)this.held=0;if(this.held)b=lt=rt=lx=ly=rx=ry=0;
  const s=[b,lt,rt,lx,ly,rx,ry].join();if(s!==this.last){this.last=s;this.pk++}k.w32(p,this.pk);k.w16(p+4,b);k.w8(p+6,lt);k.w8(p+7,rt);k.w16(p+8,lx);k.w16(p+10,ly);k.w16(p+12,rx);k.w16(p+14,ry);k.ret(0)}
}
function full(){if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen?.().catch(()=>{})}
// ---- sound out: ring in an AudioWorklet (ScriptProcessor when worklet blocked)
class Out{constructor(){this.fill=0;this.buf=[]}
 async start(){if(this.ac){this.ac.resume();return}const ac=this.ac=new(window.AudioContext||webkitAudioContext)({sampleRate:48000,latencyHint:'interactive'});ac.resume();
  try{const src='class P extends AudioWorkletProcessor{constructor(){super();this.q=[];this.o=0;this.n=0;this.port.onmessage=e=>{this.q.push(e.data);this.n+=256}}process(i,o){const[L,R]=o[0];for(let j=0;j<L.length;j++){const f=this.q[0];if(!f){L[j]=R[j]=0;continue}L[j]=f[this.o];R[j]=f[256+this.o];if(++this.o===256){this.o=0;this.q.shift()}this.n--}this.port.postMessage(this.n);return true}}registerProcessor("p",P)';
   await ac.audioWorklet.addModule('data:text/javascript;base64,'+btoa(src));const n=new AudioWorkletNode(ac,'p',{outputChannelCount:[2]});n.connect(ac.destination);n.port.onmessage=e=>{this.fill=e.data+this.sent;this.sent=0};this.sent=0;this.push=(l,r)=>{const f=new Float32Array(512);f.set(l);f.set(r,256);n.port.postMessage(f,[f.buffer]);this.sent+=256;this.fill+=256}}
  catch(e){const n=ac.createScriptProcessor(512,0,2);let q=[],o=0;n.onaudioprocess=e=>{const L=e.outputBuffer.getChannelData(0),R=e.outputBuffer.getChannelData(1);for(let j=0;j<512;j++){const f=q[0];if(!f){L[j]=R[j]=0;continue}L[j]=f[0][o];R[j]=f[1][o];if(++o===256){o=0;q.shift()}this.fill--}};n.connect(ac.destination);this.push=(l,r)=>{q.push([l,r]);this.fill+=256}}}
 push(){}}
const Save={load(){try{const o=JSON.parse(localStorage.getItem('zuma360-save')||'{}'),r={};for(const k in o)r[k]={data:unb(o[k])};return r}catch{return{}}},store(sv){try{const o={};for(const k in sv)if(!sv[k].dir&&!k.startsWith('cache:')){let s='';const d=sv[k].data;for(let i=0;i<d.length;i++)s+=String.fromCharCode(d[i]);o[k]=btoa(s)}localStorage.setItem('zuma360-save',JSON.stringify(o))}catch(e){console.warn('save fail',e)}}};
const LANG={en:1,ja:2,de:3,fr:4,es:5,it:6,ko:7,zh:8}[(new URLSearchParams(location.search).get('lang')||navigator.language||'en').slice(0,2)]||1;
async function boot(){
 const say=t=>{$('msg').textContent=t};const LOG=window.LOG=[];const log=(...a)=>{LOG.push(a.join(' '));if(LOG.length>800)LOG.shift();if(DEBUG)console.log(...a)};const DEBUG=/debug/.test(location.hash);
 try{const meta=JSON.parse($('d-meta').textContent);say('Unpacking…');const[wasm,image,tb,xpr,pcm,img]=await Promise.all(['wasm','image','table','xpr','pcm','img'].map(part));
 const files=new Map;files.set('game:\\resources\\resources.xpr',xpr);for(const[n,o,l]of meta.files)files.set(n,img.subarray(o,o+l));
 const cv=$('c'),gpu=new GPU(new Renderer(cv)),audio=new Audio360({}),out=new Out,input=new Input(cv);window.ucode=ucode;
 for(const s of meta.snd)audio.add(unb(s.h),s.ch,s.rate,s.pk,new Int16Array(pcm.buffer,pcm.byteOffset+s.o,s.n),s.name);audio.out=(l,r)=>out.push(l,r);
 const t0=performance.now();let lost=0;const k=window.K=new Kernel({wasm,image,table:new Uint32Array(tb.buffer,tb.byteOffset,tb.byteLength>>2),entry:meta.entry,imps:meta.imps,files,now:()=>performance.now()-t0-lost,log,gpu,audio,input,save:Save,lang:LANG,quit(){location.reload()}});gpu.k=k;k.pump=()=>gpu.pump();input.mouse=window.mouseMap;window.achUI(k);window.live360(k,window.ZUMA_LIVE);window.keysUI(k,input);window.bonusUI(k,input);
 k.onfault=s=>{say('Crash: '+s);$('load').hidden=false;console.error(s)};
 say('Starting…');await k.init();$('load').hidden=true;
 const go=()=>{out.start()};addEventListener('pointerdown',go);addEventListener('keydown',go);
 let vb=0,at=0,prev=performance.now();const st=window.ST={cpu:0,n:0};
 const slice=()=>{const n=performance.now();if(k.ui&&k.playing()){input.held=1;lost+=n-prev;prev=n;return}if(n-prev>400){lost+=n-prev-50}prev=n;const now=k.now();
  // vblank at 60 Hz of guest time
  let i=0;while(now>=vb&&i++<3){vb+=1000/60;k.interrupt(0)}if(now>vb+100)vb=now;
  if(out.ac&&out.ac.state==='running'){for(let j=0;j<8&&out.fill<256*9;j++){audio.tick(k);k.step(3);if(audio.busy)break}}else if(now>=at){at=Math.max(at+5.333,now-20);audio.tick(k)}
  k.step(out.ac?9:11);gpu.pump();st.cpu+=performance.now()-n;st.n++};
 const loop=()=>{slice();requestAnimationFrame(loop)};requestAnimationFrame(loop);
 // finer timer so guest sleeps/fences do not wait a full frame
 const ch=new MessageChannel;let nx=0;ch.port1.onmessage=()=>{const n=performance.now();if(!document.hidden&&n>nx&&!(k.ui&&k.playing())){nx=n+4;if(k.now()<vb||1){k.step(3);gpu.pump()}}setTimeout(()=>ch.port2.postMessage(0),2)};ch.port2.postMessage(0);
 }catch(e){console.error(e);say('Failed: '+(e.message||e))}}
boot();

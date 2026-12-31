module.exports=async({arg,ev,shot,c,w,S})=>{const J=async(n,x)=>console.log(n,await ev(x));
const key=async(code,ms=60)=>{await ev(`dispatchEvent(new KeyboardEvent('keydown',{code:'${code}',bubbles:true,cancelable:true}))`);await w(ms);await ev(`dispatchEvent(new KeyboardEvent('keyup',{code:'${code}',bubbles:true}))`);await w(150)};
await w(3000);await key('F2');await J('open',"[document.getElementById('keys').hidden,window.K.ui]+''");await shot('K0');
const pick=(a,i)=>ev(`document.querySelector('[data-a="${a}${i}"]').click()`);
await pick('left',0);await shot('K1');await key('KeyJ');await pick('right',0);await key('KeyL');await pick('fire',0);await key('KeyK');await pick('swap',0);await key('KeyX');await shot('K2');
await J('note',"document.querySelector('#keys p').textContent");await J('saved',"localStorage.getItem('zuma360-keys')");await key('Escape');await J('closed',"[document.getElementById('keys').hidden,window.K.ui]+''");
for(const d of [2500,2800,3200,3500]){await key('KeyK');await w(d)}
const ang="(()=>{const k=window.K,b=k.r32(0x823d13b8+1620);if(!b)return 'noboard';return +k.DV.getFloat32((k.r32(b+600)+4)&0x1fffffff).toFixed(2)})()";
await ev("window.sw=()=>{const k=window.K,g=k.r32(k.r32(0x823d13b8+1620)+600);return [44,48].map(o=>k.r32(k.r32(g+o)+8)).join()};1");
for(let i=0;i<12&&!(await ev('window.K.playing()'));i++){await key('KeyK');await w(1800)}await w(5000);
await J('a0',ang);await key('KeyJ',400);await J('J left',ang);await key('KeyL',800);await J('L right',ang);await key('KeyA',400);await J('old A (no move)',ang);await key('ArrowLeft',400);await J('ArrowLeft still',ang);
await J('balls',"sw()");await key('KeyX');await w(400);await J('X swap',"sw()");await key('KeyB');await w(400);await J('old B none',"sw()");
await J('shots0',"LOG.filter(x=>/fireball1/.test(x)).length");await key('KeyK');await w(500);await J('K shot',"LOG.filter(x=>/fireball1/.test(x)).length");await key('Space');await w(500);await J('old Space none',"LOG.filter(x=>/fireball1/.test(x)).length");
await key('F2');await J('open in play',"window.K.ui");const s=await ev("window.K.r32(window.K.r32(0x823d13b8+1620)+200)");await shot('K3');await ev("document.querySelector('#keys footer button').click()");await J('reset',"localStorage.getItem('zuma360-keys')");await key('Escape');
await J('errs',"JSON.stringify([window.K.faults||0,LOG.filter(x=>/error|fault|stuck/i.test(x)).slice(0,5)])")}

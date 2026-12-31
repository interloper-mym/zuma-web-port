// key remap: action -> keys. saved in localStorage, apart from the game save
const ACTS=[['left','Turn left',['KeyA','ArrowLeft']],['right','Turn right',['KeyD','ArrowRight']],['fire','Shoot / OK',['Space','Enter']],['swap','Swap ball / Back',['KeyB','Backspace']],['up','Menu up',['ArrowUp','KeyW']],['down','Menu down',['ArrowDown','KeyS']],['x','X button',['KeyX','ShiftLeft']],['y','Y button',['KeyC','']],['lb','Page left',['KeyQ','']],['rb','Page right',['KeyE','']],['start','Pause menu',['Escape','KeyP']],['back','Back button',['Tab','']],['full','Full screen',['KeyF','']],['keys','This key screen',['F2','']],['extras','Extras menu',['F1','']]];
class Keys{constructor(){this.reset();try{const o=JSON.parse(localStorage.getItem('zuma360-keys'));if(o)for(const[a]of ACTS)if(Array.isArray(o[a]))this.map[a]=[0,1].map(i=>typeof o[a][i]==='string'?o[a][i]:'')}catch{}}
reset(){this.map={};for(const[a,,k]of ACTS)this.map[a]=[...k]}
save(){try{localStorage.setItem('zuma360-keys',JSON.stringify(this.map))}catch{}}
is(a,c){return!!c&&this.map[a].includes(c)}
used(c){return ACTS.some(([a])=>this.is(a,c))}
down(a,K){const m=this.map[a];return!!(K[m[0]]||K[m[1]])}
// one key does one thing: taking it for a new action frees it from the old
set(a,i,c){for(const[b]of ACTS)for(const j of[0,1])if(this.map[b][j]===c)this.map[b][j]='';this.map[a][i]=c;this.save()}}
const keyName=c=>!c?'–':({ArrowLeft:'←',ArrowRight:'→',ArrowUp:'↑',ArrowDown:'↓',Escape:'Esc',ShiftLeft:'Left Shift',ShiftRight:'Right Shift',ControlLeft:'Left Ctrl',ControlRight:'Right Ctrl',AltLeft:'Left Alt',AltRight:'Right Alt'})[c]||c.replace(/^Key|^Digit/,'').replace(/^Numpad/,'Num ');
window.keysUI=function(k,input){const box=$('keys'),map=input.keys;let on=0,wait=null,note='',after=null;const el=(t,p,x)=>{const e=document.createElement(t);if(x!=null)e.textContent=x;p.append(e);return e};
 const close=()=>{document.activeElement?.blur?.();on=0;wait=null;box.hidden=true;k.ui=0;input.k={};input.up={};if(!map.map.keys.some(Boolean))map.set('keys',0,'F2');if(!map.map.extras.some(Boolean))map.set('extras',0,'F1');input.held=1;if(after){const f=after;after=null;f()}};
 const draw=()=>{const sc=box.querySelector('div')?.scrollTop||0;box.textContent='';el('h2',box,'Keys');el('p',box,wait?'Press a key. Delete leaves it empty.':note||'Click a key to change it. Mouse, touch and gamepad always work too.');if(k.live){const n=el('label',box,'Name on leaderboards ');n.className='name';const f=el('input',n);f.maxLength=15;f.value=k.live.me.name;f.spellcheck=false;f.onchange=()=>{f.value=k.live.setName(f.value)}}
  const l=el('div',box);
  for(const[a,n]of ACTS){const d=el('div',l);el('span',d,n);for(const i of[0,1]){const w=wait&&wait[0]===a&&wait[1]===i,b=el('button',d,w?'…':keyName(map.map[a][i]));b.dataset.a=a+i;b.setAttribute('aria-label',n+', key '+(i+1)+': '+keyName(map.map[a][i]));if(w)b.className='wait';b.onclick=()=>{note='';wait=[a,i];draw()}}}
  const f=el('footer',box),r=el('button',f,'Reset all'),c=el('button',f,'Done');r.onclick=()=>{map.reset();map.save();wait=null;note='All keys back to normal.';draw()};c.onclick=close;l.scrollTop=sc};
 addEventListener('keydown',e=>{if(!on){if(!k.ui&&!e.repeat&&map.is('keys',e.code)){e.preventDefault();e.stopImmediatePropagation();open_keys()}return}
  e.stopImmediatePropagation();if(e.target.tagName==='INPUT'){if(e.code==='Enter'||e.code==='Escape'){e.preventDefault();e.target.blur()}return}if(!wait){if(e.code==='Escape'||map.is('keys',e.code)&&!e.repeat){e.preventDefault();close()}return}
  e.preventDefault();if(e.repeat)return;const[a,i]=wait;wait=null;if(e.code==='Delete'){map.map[a][i]='';map.save();note=''}else if(e.code){const o=ACTS.find(([b])=>b!==a&&map.is(b,e.code));map.set(a,i,e.code);note=o?keyName(e.code)+' was taken from “'+o[1]+'”.':''}draw();box.querySelector('[data-a="'+a+i+'"]').focus()},true);
 addEventListener('keyup',e=>{if(on)e.stopImmediatePropagation()},true);
 window.open_keys=f=>{if(on||k.ui)return;after=typeof f==='function'?f:null;on=1;k.ui=1;note='';wait=null;box.hidden=false;draw();box.querySelector('button').focus()};};

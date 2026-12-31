// Extras menu, and two hidden ones: type mym (debug) or money (song). not part of the original game
(()=>{const APPP=0x823d13b8,LS={get(k,d){try{return JSON.parse(localStorage.getItem('zuma360-'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('zuma360-'+k,JSON.stringify(v))}catch{}},del(k){try{localStorage.removeItem('zuma360-'+k)}catch{}}};
const MAPS={"spiral": "Spiral of Doom", "claw": "Osprey Talon", "riverbed": "Riverbed Mosaic", "targetglyph": "Breath of Ehecatl", "blackswirley": "Dark Vortex", "tiltspiral": "When Spirals Attack", "underover": "Mud Slide", "warshak": "Rorschach", "loopy": "Mouth of Centeotl", "snakepit": "Snake Pit", "triangle": "Landing Pad", "coaster": "Altar of Tlaloc", "squaresville": "Codex of Mixtec", "tunnellevel": "Shrine of Quetzalcoatl", "serpents": "Mirror Serpent", "turnaround": "Switchback", "groovefest": "Sand Garden", "overunder": "Sun Stone", "longrange": "Long Range", "spaceinvaders": "Lair of the Mud Snake", "inversespiral": "Zumaic Exodus", "space": "Space"};
const A=['spiral','claw','riverbed','targetglyph','blackswirley'],B2=['tiltspiral','underover','warshak','loopy','snakepit'],C2=['triangle','coaster','squaresville','tunnellevel','serpents'];
const STAGES=[A,B2,C2,[...A,'turnaround'],[...B2,'groovefest'],[...C2,'overunder']];const L1=[...A,'turnaround','longrange'],L2=[...B2,'groovefest','spaceinvaders'],L3=[...C2,'overunder','inversespiral'];STAGES.push(L1,L2,L3,L1,L2,L3,['space']);
window.bonusUI=function(k,input){const box=$('xtra'),real=k.now;let speed=1,base=real(),virt=base,stack=[],typed='',song=null,ac=null,src=null;
 k.now=()=>{const n=real();virt+=(n-base)*speed;base=n;return virt};
 const board=()=>{const b=k.r32(APPP+1620);return b>=0x43000000&&b<0x47000000&&k.r32(b)===0x820011e0?b:0};
 // the board has the pad: a round is on and no box is open over it
 k.playing=()=>{const b=board(),m=input.m.mgr;return b&&m&&k.r32(m+56)===b?b:0};
 const mode=()=>k.r32(APPP+1752),lvl=b=>k.r32(b+604);
 // ---- cheat rounds are kept off the online boards, also after save and continue
 const saved=()=>!!k.sv['content:\\zuma.sav\\adventure.sav'];if(LS.get('cheat',0)){if(saved())k.cheat=1;else LS.del('cheat')}
 const cheat=()=>{k.cheat=1;LS.set('cheat',1)};// round over = its score was offered, or no board for 6 s; a kept save stays marked
 const clean=()=>{if(k.cheat&&!saved()){k.cheat=0;LS.del('cheat');k.log('cheat mark off')}};k.cheatPost=()=>setTimeout(clean,1500);let gone=0;
 const setSpeed=v=>{k.now();speed=v};
 setInterval(()=>{if(speed!==1&&(!board()||mode()!==1))setSpeed(1);if(k.ui)return;if(board())gone=0;else if(++gone===20)clean()},300);
 // run one game function on the main thread while it sleeps
 const guest=(pc,...a)=>new Promise((ok,no)=>{const t=k.main;let n=0;const go=()=>{if(!t.wait||k.cur||t.onexit){if(n++>1500)return no(Error('the game is busy. Try again.'));return setTimeout(go,1)}
  const ctx=t.ctx.slice();t.wait=null;k.load(t);const sp=k.g(1)-0x400;k.U32[k.OPC]=pc;k.U32[k.OLR]=0xFFFFFFF0;k.save_(t);k.cur=null;t.set(1,sp);a.forEach((v,i)=>t.set(3+i,v));k.w32(sp,0);
  t.onexit=()=>{t.dead=false;t.onexit=null;t.ctx.set(ctx);t.wait={f:()=>false,end:k.now()+1};setTimeout(ok)}};go()});
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 const el=(t,p={},...c)=>{const e=document.createElement(t);for(const q in p)q in e?e[q]=p[q]:e.setAttribute(q,p[q]);e.append(...c.filter(x=>x!=null&&x!==false));return e};
 let tt;const toast=s=>{const t=$('note');t.textContent=s;t.hidden=false;clearTimeout(tt);tt=setTimeout(()=>{t.hidden=true},3500)};
 const btn=(t,f,o={})=>el('button',{type:'button',onclick:f,...o},t);
 const show=()=>{const p=stack[stack.length-1];if(!p){box.hidden=true;k.ui=0;input.k={};input.up={};input.held=1;document.activeElement?.blur?.();return}k.ui=1;box.hidden=false;const[t,body]=PAGES[p]();box.setAttribute('aria-label',t);box.replaceChildren(el('h2',{},t),el('div',{},...body),el('footer',{},btn(stack.length>1?'Back':'Back to game',back)));box.querySelector('button').focus({preventScroll:true})};
 const go=p=>{if(!stack.length&&(k.ui||!$('load').hidden))return;stack.push(p);show()};const back=()=>{const p=stack.pop();if(p==='money')song?.pause();if(p==='sounds')stopSnd();show()};const shut=()=>{song?.pause();stopSnd();stack=[];show()};
 const again=()=>{const i=[...box.querySelectorAll('div button')].indexOf(document.activeElement),d=box.querySelector('div').scrollTop;show();box.querySelector('div').scrollTop=d;box.querySelectorAll('div button')[i]?.focus({preventScroll:true})};
 // ---- picture
 const LOOK=[['bright','Brightness',.5,1.5],['contrast','Contrast',.5,1.5],['sat','Colour',0,2],['hue','Hue',-180,180]],DEF={bright:1,contrast:1,sat:1,hue:0,sharp:0};let look={...DEF};{const o=LS.get('look',{});for(const q in DEF)if(typeof o?.[q]==='number')look[q]=o[q]}
 const paint=()=>{const s=$('c').style,l=look;s.filter=l.bright===1&&l.contrast===1&&l.sat===1&&!l.hue?'':`brightness(${l.bright}) contrast(${l.contrast}) saturate(${l.sat}) hue-rotate(${l.hue}deg)`;s.imageRendering=l.sharp?'pixelated':''};paint();
 // ---- save file
 const KEYS=['save','keys','look','player','unsent','cheat'];
 const download=()=>{const o={zuma360:1};for(const q of KEYS){const v=localStorage.getItem('zuma360-'+q);if(v!=null)o[q]=v}const a=el('a',{href:URL.createObjectURL(new Blob([JSON.stringify(o)],{type:'application/json'})),download:'Zuma save.zuma'});a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);toast('Saved to your downloads. Keep it private: it holds your leaderboard identity.')};
 const restore=async f=>{try{const o=JSON.parse(await f.text());if(o.zuma360!==1||!KEYS.some(q=>typeof o[q]==='string'))throw 0;for(const q of KEYS)if(typeof o[q]==='string')JSON.parse(o[q]);if(!confirm('Replace the Zuma save, keys and name in this browser with the ones in this file?'))return;k.save={store(){}};for(const q of KEYS)if(typeof o[q]==='string')localStorage.setItem('zuma360-'+q,o[q]);else localStorage.removeItem('zuma360-'+q);location.reload()}catch{toast('That is not a Zuma save file.')}};
 // ---- sounds
 const stopSnd=()=>{try{src?.stop()}catch{}src=null};
 const play=s=>{stopSnd();ac=ac||new(window.AudioContext||webkitAudioContext);ac.resume();const n=s.pcm.length/s.ch|0,b=ac.createBuffer(s.ch,n,s.rate);for(let c=0;c<s.ch;c++){const d=b.getChannelData(c);for(let i=0;i<n;i++)d[i]=s.pcm[i*s.ch+c]/32768}src=ac.createBufferSource();src.buffer=b;src.connect(ac.destination);src.start()};
 const nice=s=>{s=s.replace(/(\d+)$/,' $1');return s[0].toUpperCase()+s.slice(1)};
 // ---- debug actions. adventure only: gauntlet totals add up for ever and go online
 const act=(t,f)=>btn(t,async()=>{const b=k.playing();shut();if(!b)return;cheat();await wait(80);try{const m=await f(k.playing()||b);if(m)toast(m)}catch(e){toast('That did not work: '+e.message)}},{disabled:!k.playing()||mode()!==1});
 const balls=b=>{const o=[];for(let c=0;c<k.r32(b+124);c++){const h=k.r32(k.r32(b+76+c*4)+48);let q=k.r32(h),z=0;while(q!==h&&z++<500){const y=k.r32(q+8);if(k.r32(y)===0x8200079c)o.push(y);q=k.r32(q)}}return o};
 const power=(n,t)=>b=>{const v=balls(b).filter(y=>k.r32(y+100)===4&&k.r32(y+104)===4);if(v.length<3)throw Error('wait for more balls first.');for(let i=0;i<4&&v.length;i++)k.call(0x82070468,v.splice(Math.random()*Math.min(v.length,40)|0,1)[0],n,0);return t+' added to the line.'};
 const load=i=>act_level(i);const act_level=async i=>{const b=k.playing();shut();if(!b)return;cheat();await wait(80);try{k.w32(b+300,i);await guest(0x82079dc8,b,1,0)}catch(e){toast('That did not work: '+e.message)}};
 const PAGES={
 extras:()=>['Extras',[btn('Achievements',()=>{shut();k.onachs()}),btn(k.live?'Keys and player name':'Keys',()=>{shut();open_keys(()=>go('extras'))}),btn('Picture',()=>go('look')),btn('Sounds',()=>go('sounds')),btn('Save to file',download),btn('Load from file',()=>{const f=el('input',{type:'file',accept:'.zuma,application/json',onchange:()=>f.files[0]&&restore(f.files[0])});f.click()}),btn('Credits',()=>go('credits'))]],
 look:()=>['Picture',[...LOOK.map(([q,t,a,b])=>el('label',{},t,el('input',{type:'range',min:a,max:b,step:q==='hue'?5:.05,value:look[q],oninput:e=>{look[q]=+e.target.value;paint();LS.set('look',look)}}))),btn('Sharp pixels: '+(look.sharp?'on':'off'),()=>{look.sharp=look.sharp?0:1;paint();LS.set('look',look);again()}),btn('Full screen',full),btn('Reset picture',()=>{look={...DEF};paint();LS.del('look');again()})]],
 sounds:()=>['Sounds',[btn('Stop',stopSnd),el('section',{},...k.audio.list().map(s=>btn(nice(s.name),()=>play(s))))]],
 credits:()=>['Credits',[el('img',{src:$('logo').src,alt:'Phaaze Games, port by mym'}),el('p',{},'Zuma by PopCap Games and Oberon Media, 2005 Xbox Live Arcade version.'),el('p',{},'Game ported to web by mym, 31 December 2026, Phaaze Games.'),el('p',{},el('a',{href:'https://discord.gg/gnndNWXZtC',target:'_blank',rel:'noopener'},'discord.gg/gnndNWXZtC'))]],
 money:()=>{if(!song){song=new Audio(URL.createObjectURL(new Blob([unb($('d-song').textContent.trim())],{type:'audio/mpeg'})));song.loop=true}const b=btn('Pause the song',()=>{song.paused?song.play().catch(()=>toast('The song could not play.')):song.pause()});song.onplay=song.onpause=()=>{b.textContent=song.paused?'Play the song':'Pause the song'};song.play().catch(()=>{b.textContent='Play the song'});return['I will become back my money.',[b,el('p',{},'Song: Edmund You Little, from The Binding of Isaac: Antibirth.')]]},
 debug:()=>{const b=k.playing(),ok=b&&mode()===1;return['Debug',[el('p',{},!b?'Start an Adventure round, then open this again to use the game tools.':ok?'Adventure, level '+(k.r32(k.r32(b+232)+164)+1)+'-'+(k.r32(k.r32(b+232)+168)+1)+'. '+(k.cheat?'This round will not go on the leaderboards.':'Using these keeps the round off the leaderboards.'):'Game tools only work in Adventure.'),
  el('h3',{},'Round'),btn('Go to a level',()=>go('levels'),{disabled:!ok}),act('Next level',b=>{const i=lvl(b)+1;if(i>75)throw Error('this is the last level.');k.w32(b+300,i);return guest(0x82079dc8,b,1,0).then(()=>'')}),act('Extra life',b=>{const n=Math.min(k.r32(b+176)+1,9);k.w32(b+176,n);return 'One more frog.'}),act('Score +10,000',b=>{k.w32(b+168,k.r32(b+168)+10000);return'The score counter will catch up.'}),
  el('h3',{},'Add powers'),act('Bombs',power(0,'Bombs')),act('Slow down',power(1,'Slow balls')),act('Accuracy',power(2,'Accuracy balls')),act('Reverse',power(3,'Reverse balls')),act('Make all balls one colour',b=>{for(const y of balls(b))k.w32(y+8,0);const g=k.r32(b+600);for(const o of[44,48]){const y=k.r32(g+o);if(k.r32(y)===0x82001c48)k.w32(y+4,0)}}),
  el('h3',{},'Speed'),...[['Slow motion',.5],['Normal',1],['Fast',1.5],['Very fast',2]].map(([t,v])=>btn(t+(speed===v?' (on)':''),()=>{if(v!==1)cheat();setSpeed(v);again()},{disabled:!ok&&v!==1})),
  el('h3',{},'Data'),btn('Erase all Zuma data',()=>{if(!confirm('Erase every Zuma save, award, key and setting in this browser, and your leaderboard identity? This cannot be undone.'))return;k.save={store(){}};for(const q of Object.keys(localStorage))if(q.startsWith('zuma360-'))localStorage.removeItem(q);location.reload()}),el('h3',{},'Log'),el('pre',{},LOG.slice(-14).join('\n'))]]},
 levels:()=>{let n=0;return['Go to a level',STAGES.map((s,i)=>el('section',{},el('h3',{},'Stage '+(i+1)),...s.map((m,j)=>{const id=n++;return btn((i+1)+'-'+(j+1)+(MAPS[m]?' '+MAPS[m]:''),()=>load(id))})))]}};
 addEventListener('keydown',e=>{const t=e.target,inp=/INPUT|TEXTAREA/.test(t.tagName||'')&&t.type!=='range';
  if(!inp&&!e.repeat&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&e.key?.length===1&&$('keys').hidden){typed=(typed+e.key.toLowerCase()).slice(-5);const p=typed.endsWith('mym')?'debug':typed==='money'?'money':'';if(p&&stack[stack.length-1]!==p){typed='';e.preventDefault();e.stopImmediatePropagation();go(p);return}}
  if(!stack.length){if(!k.ui&&!e.repeat&&input.keys.is('extras',e.code)){e.preventDefault();e.stopImmediatePropagation();go('extras')}return}
  e.stopImmediatePropagation();if(e.repeat&&/^(Enter|NumpadEnter|Space)$/.test(e.code))e.preventDefault();if(e.code==='Escape'||input.keys.is('extras',e.code)){e.preventDefault();if(!e.repeat)e.code==='Escape'?back():shut()}
  else if(e.code==='ArrowDown'||e.code==='ArrowUp'){e.preventDefault();const L=[...box.querySelectorAll('button:not(:disabled),input,a')],i=L.indexOf(document.activeElement);L[(i+(e.code==='ArrowDown'?1:-1)+L.length)%L.length]?.focus()}},true);
 addEventListener('keyup',e=>{if(stack.length)e.stopImmediatePropagation()},true);
 // ---- watermark: title screen (+1640) and main menu (+1624). five clicks on the logo = song
 const port=$('port'),pic=port.querySelector('img');pic.src=$('logo').src;let hits=0;pic.onclick=()=>{if(++hits>=5){hits=0;go('money')}};port.querySelector('a').onclick=e=>e.currentTarget.blur();
 // the main menu has its own Extras sign, so the corner button hides there
 setInterval(()=>{const m=k.r32(APPP+1624),b=board();port.hidden=!!b||!(k.r32(APPP+1640)||m);$('kb').hidden=!b&&!!m},200);
 k.onshop=()=>setTimeout(go,0,'extras');
 $('kb').onclick=()=>{$('kb').blur();stack.length?shut():go('extras')};$('kb').hidden=false;
};})();

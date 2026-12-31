// makes the "Extras" menu sign out of the game's own unlock sign + NativeAlien48 font, and a patched copy of resources.xpr. usage: sign.js scratch
const fs=require('fs'),P=require('./png.js');const S=process.argv[2];const F=P.read(fs.readFileSync(S+'/res/Fonts/English/NativeAlien48.png'));
const G={E:[177,31],X:[995,36],T:[841,29],r:[1839,30],a:[1099,40],S:[801,39]};
const txt=fs.readFileSync(S+'/res/Fonts/English/NativeAlien48.txt','latin1');const L=[...txt.match(/CharList\s*\(([\s\S]*?)\);/)[1].matchAll(/'(.)'|"(.)"/g)].map(m=>m[1]||m[2]),R=[...txt.match(/RectList\s*\(([\s\S]*?)\);/)[1].matchAll(/\(\s*(\d+),\s*0,\s*(\d+), 90\)/g)].map(m=>[+m[1],+m[2]]);for(const c in G)G[c]=R[L.indexOf(c)];
const u=P.read(fs.readFileSync(S+'/res/Images/English/mmunlock.png')),W=214,H=77,at=(x,y)=>(y*u.w+x)*4;
const mask=new Uint8Array(W*H),m0=new Uint8Array(W*H);for(let y=0;y<H;y++)for(let x=14;x<191;x++){const i=at(x,y);if(u.d[i+3]>200&&u.d[i]>u.d[i+2]+30&&u.d[i]>105)m0[y*W+x]=1}
for(let y=0;y<H;y++)for(let x=0;x<W;x++)for(let j=-3;j<=3;j++)for(let k=-3;k<=3;k++)if(j*j+k*k<11&&m0[(y+j)*W+x+k])mask[y*W+x]=1;
let sd=7;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
const out={w:u.w,h:u.h,d:Buffer.from(u.d)};const word='EXTraS',sc=.3,sl=.157,gap=1.2;let tw=-gap;for(const c of word)tw+=G[c][1]*sc+gap;
for(let s=0;s<2;s++){const X0=s*W,c=[];for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=at(X0+x,y);c.push([u.d[i],u.d[i+1],u.d[i+2]])}
 for(let i=0;i<W*H;i++)if(mask[i])c[i]=null;const q=c.map(v=>v&&v.slice());for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(mask[y*W+x]){let a=[0,0,0],n=0;for(const[dx,dy]of[[1,sl],[-1,-sl],[0,1],[0,-1],[.7,.7],[-.7,-.7],[.7,-.7],[-.7,.7]])for(let r=1;r<60;r++){const xx=Math.round(x+dx*r),yy=Math.round(y+dy*r);if(xx<0||yy<0||xx>=W||yy>=H)break;const v=c[yy*W+xx];if(v){if(u.d[at(X0+xx,yy)+3]>250){const w=1/(r*r);n+=w;for(let k=0;k<3;k++)a[k]+=v[k]*w}break}}q[y*W+x]=a.map(v=>v/n)}
 const g=new Float32Array(W*H).map(()=>rnd()-.5);for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(mask[y*W+x]){let n=0;for(let k=-3;k<=3;k++){const yy=y+Math.round(k*sl);n+=(g[(yy*W+x+k+W*H)%(W*H)])}const v=q[y*W+x],i=at(X0+x,y);for(let k=0;k<3;k++)out.d[i+k]=Math.max(0,Math.min(255,v[k]*(1+n*.07)));out.d[i+3]=255}
 // letters: 5x5 samples per pixel
 const hit=(px,py)=>{const y=(py-(18.5+(px-24)*sl))/sc+4;let x=px-(103-tw/2);for(const ch of word){const w=G[ch][1]*sc;if(x>=0&&x<w&&y>=0&&y<90){const i=((y|0)*F.w+G[ch][0]+(x/sc|0))*4;if(F.d[i+3]<90)return 0;return F.d[i+1]>105?1+Math.min(1,y/80):-1}x-=w+gap}return 0};
 for(let y=0;y<H;y++)for(let x=14;x<191;x++){let b=0,g=0,sh=0;for(let j=0;j<5;j++)for(let k=0;k<5;k++){const a=x+(k+.5)/5,e=y+(j+.5)/5,v=hit(a,e);if(v>0){b++;g+=v-1}if(v||hit(a+1.2,e-.9)||hit(a+.8,e+.6)||hit(a-.6,e))sh++}if(!sh)continue;const i=at(X0+x,y),B=b/25,Q=sh/25*(1-B);const t=b?g/b:0,gold=[236-26*t,196-34*t,104-46*t];for(let k=0;k<3;k++)out.d[i+k]=out.d[i+k]*(1-B-Q)+out.d[i+k]*.36*Q+gold[k]*B}}
for(let y=0;y<H;y++)for(let x=0;x<W;x++)out.d.copy(out.d,at(2*W+x,y),at(x,y),at(x,y)+4);
const png=P.write(out);fs.writeFileSync(S+'/w/sign.png',png);
const d=Buffer.from(fs.readFileSync(S+'/zuma_raw/Resources/resources.xpr')),n=d.readUInt32BE(12);let c=0;for(let i=0;i<n;i++){const o=16+i*16,a=d.readUInt32BE(o+12)+12,nm=d.toString('latin1',a,d.indexOf(0,a));if(/\\mmunlock\.png$/i.test(nm)){const p=d.readUInt32BE(o+4)+12,z=d.readUInt32BE(o+8);if(png.length>z)throw Error('sign too big '+png.length+' '+z);d.fill(0,p,p+z);png.copy(d,p);d.writeUInt32BE(png.length,o+8);c++}}
fs.writeFileSync(S+'/w/resources.xpr',d);console.log('sign',png.length,'put in',c);
const b={w:856,h:616,d:Buffer.alloc(856*616*4)};for(let y=0;y<616;y++)for(let x=0;x<856;x++){const i=at((x>>2)+(y>=308?214:0),(y%308)>>2),q=(y*856+x)*4,a=out.d[i+3]/255;for(let k=0;k<3;k++)b.d[q+k]=out.d[i+k]*a+255*(1-a);b.d[q+3]=255}fs.writeFileSync(S+'/w/slab.png',P.write(b));

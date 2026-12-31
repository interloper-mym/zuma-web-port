// parallel clang build, only changed files. usage: build.js scratch [-DPROF]
const fs=require('fs'),os=require('os'),p=require('path'),{spawn,spawnSync}=require('child_process');const S=process.argv[2],X=process.argv.slice(3);
const E=process.env.EMSCRIPTEN_DIR||'C:/Program Files/Unity/Hub/Editor/2022.3.31f1/Editor/Data/PlaybackEngines/WebGLSupport/BuildTools/Emscripten',cc=E+'/llvm/clang++.exe';
const meta=JSON.parse(fs.readFileSync(S+'/w/meta.json')),t=meta.secs.find(s=>s.name=='.text');const cf=`#define T0 0x${(meta.base+t.va).toString(16)}u\n#define TN ${t.vs>>2}\n`;
if(!fs.existsSync(S+'/rt/conf.h')||fs.readFileSync(S+'/rt/conf.h','utf8')!=cf)fs.writeFileSync(S+'/rt/conf.h',cf);
const O=S+'/obj'+(X.length?'p':'');fs.mkdirSync(O,{recursive:true});const hm=fs.statSync(S+'/rt/ppc.h').mtimeMs;
const src=[...fs.readdirSync(S+'/gen').filter(f=>f.endsWith('.cpp')).map(f=>S+'/gen/'+f),S+'/rt/rt.cpp'],objs=[],q=[];
for(const f of src){const o=O+'/'+p.basename(f,'.cpp')+'.o';objs.push(o);const m=fs.existsSync(o)?fs.statSync(o).mtimeMs:0;if(m<fs.statSync(f).mtimeMs||m<hm)q.push([f,o])}
const fl=['--target=wasm32','-O2','-std=c++17','-msimd128','-mbulk-memory','-mnontrapping-fptoint','-msign-ext','-ffreestanding','-fno-exceptions','-fno-rtti','-fno-delete-null-pointer-checks','-fno-threadsafe-statics','-fwrapv','-w','-I',S+'/rt','-isystem',E+'/emscripten/cache/sysroot/include',...X];
let run=0,bad=0;const t0=Date.now();console.log('compile',q.length);
const next=()=>{while(run<9&&q.length){const[f,o]=q.shift();run++;let e='';
// two steps: raw IR -> merge guest cell alias tags into one class -> optimise
const a=spawn(cc,[...fl,'-Xclang','-disable-llvm-passes','-S','-emit-llvm',f,'-o','-']),c=spawn(cc,['--target=wasm32','-O2','-msimd128','-mbulk-memory','-mnontrapping-fptoint','-msign-ext','-w','-x','ir','-c','-','-o',o]);const bs=[];
a.stderr.on('data',d=>e+=d);a.stdout.on('data',d=>bs.push(d));c.stdin.on('error',()=>{});a.on('close',()=>{const b=Buffer.concat(bs);let i=Math.max(0,b.length-200000),t=b.toString('latin1',i).replace(/"_ZTS(2b8|3b16|3b32|3b64)"/g,'"guest"');c.stdin.write(b.subarray(0,i));c.stdin.end(Buffer.from(t,'latin1'))});
c.stderr.on('data',d=>e+=d);c.on('close',r=>{run--;if(r){bad++;console.log(p.basename(f),e.slice(0,1500))}next()})}if(!run&&!q.length)link()};
function link(){console.log('compile s',(Date.now()-t0)/1e3);if(bad)process.exit(1);const r=spawnSync(E+'/llvm/wasm-ld.exe',['--no-entry','--global-base=536870912','-z','stack-size=1048576','--initial-memory=545259520','--max-memory=545259520','--strip-all','-O2','-o',S+'/w/zuma'+(X.length?'p':'')+'.wasm',...objs]);console.log(r.stderr+'',r.status,fs.existsSync(S+'/w/zuma.wasm')&&fs.statSync(S+'/w/zuma.wasm').size)}
next();

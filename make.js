// your own Zuma XBLA package -> Zuma.html. usage: node make.js <path to package>
const {spawnSync}=require('child_process'),fs=require('fs'),p=require('path');const R=__dirname,pkg=process.argv[2];
if(!pkg||!fs.existsSync(pkg)){console.error('usage: node make.js <path to your Zuma XBLA package>');process.exit(1)}
const G=p.resolve(pkg);process.chdir(R);for(const d of['w','res','snd','gen','zuma_raw'])fs.mkdirSync(d,{recursive:true});fs.copyFileSync('assets/logo.png','w/logo.png');
const run=(n,c,...a)=>{console.log('== '+n);const r=spawnSync(c,a,{stdio:['ignore','pipe','inherit'],maxBuffer:1<<28});if(r.status!==0){console.error(String(r.stdout).slice(-2000)+'\nfailed: '+n);process.exit(1)}},N=process.execPath,Y=process.env.PYTHON||'python';
run('unpack package',Y,'tools/stfs.py',G,'zuma_raw');run('unpack program',N,'tools/xex.js','zuma_raw/default.xex','w');run('unpack resources',Y,'tools/res.py','zuma_raw/Resources/resources.xpr','res');
run('decode sounds',Y,'tools/xma.py','res/Sounds','snd');run('PowerPC to C++',N,'tools/recomp.js','w','gen');run('C++ to WebAssembly',N,'tools/build.js','.');run('menu sign',N,'tools/sign.js','.');run('pack',N,'tools/pack.js','.','Zuma.html');
console.log('done: '+p.join(R,'Zuma.html'));

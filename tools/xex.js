// XEX2 -> flat image + import list
const fs=require('fs'),c=require('crypto');const [,,inp,out]=process.argv;
const d=fs.readFileSync(inp),u=o=>d.readUInt32BE(o),pe=u(8),s=u(16);const opt={};
for(let i=0;i<u(20);i++)opt[u(24+i*8)]=u(28+i*8);
const size=u(s+4),base=u(s+0x110);
const ecb=(k,b)=>{const x=c.createDecipheriv('aes-128-ecb',k,null);x.setAutoPadding(false);return Buffer.concat([x.update(b),x.final()])};
const f=opt[0x3ff],fs_=u(f),enc=d.readUInt16BE(f+4),comp=d.readUInt16BE(f+6);console.log('enc',enc,'comp',comp,'base',base.toString(16),'size',size.toString(16));
let body=d.subarray(pe);body=body.subarray(0,body.length&~15);
if(enc){let ok;for(const k of [process.env.XEX2_KEY,'00000000000000000000000000000000'].filter(Boolean)){const key=ecb(Buffer.from(k,'hex'),d.subarray(s+0x150,s+0x160));
 const x=c.createDecipheriv('aes-128-cbc',key,Buffer.alloc(16));x.setAutoPadding(false);const t=x.update(body);if(t.readUInt16BE(0)==0x4d5a){ok=t;break}}if(!ok)throw 'wrong or missing XEX2_KEY, see README';body=ok}
const img=Buffer.alloc(size);
if(comp==1){let p=0,q=0;for(let o=f+8;o<f+fs_;o+=8){const n=u(o),z=u(o+4);body.copy(img,q,p,p+n);p+=n;q+=n+z}console.log('end',q.toString(16))}else throw 'comp '+comp;
fs.writeFileSync(out+'/image.bin',img);
const l=img.readUInt32LE(0x3c),n=img.readUInt16LE(l+6),oh=img.readUInt16LE(l+20);const secs=[];
for(let i=0;i<n;i++){const o=l+24+oh+i*40;secs.push({name:img.toString('latin1',o,o+8).replace(/\0/g,''),vs:img.readUInt32LE(o+8),va:img.readUInt32LE(o+12),fl:img.readUInt32LE(o+36).toString(16)})}
for(const x of secs)console.log(x.name,(base+x.va).toString(16),x.vs.toString(16),x.fl);
// imports
const im=opt[0x103ff],strn=u(im+4),names=d.toString('latin1',im+12,im+12+strn).split('\0').filter(Boolean);let o=im+12+strn;const imps=[];
while(o<im+u(im)){const sz=u(o),ni=d.readUInt16BE(o+36)&255,cnt=d.readUInt16BE(o+38);for(let i=0;i<cnt;i++){const a=u(o+40+i*4),v=img.readUInt32BE(a-base);imps.push({lib:names[ni],type:v>>>24,ord:v&0xffff,addr:a})}o+=sz}
fs.writeFileSync(out+'/meta.json',JSON.stringify({base,size,entry:opt[0x10100],secs,imps,tls:[u(opt[0x20104]),u(opt[0x20104]+4),u(opt[0x20104]+8),u(opt[0x20104]+12)],stack:opt[0x20200]},null,1));
const by={};imps.forEach(i=>{(by[i.lib+' '+i.type]??=[]).push(i.ord.toString(16))});for(const k in by)console.log(k,by[k].length,by[k].join(' '));

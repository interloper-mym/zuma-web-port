// put your Supabase address and public key in the game: node setlive.js Zuma.html https://xxxx.supabase.co sb_publishable_xxx
const fs=require('fs'),[,,f,url,key]=process.argv;if(!f||!url||!key){console.log('usage: node setlive.js Zuma.html <project url> <publishable or anon key>');process.exit(1)}
if(!/^https:\/\/[\w.-]+\/?$/.test(url)){console.log('Project URL must look like https://xxxx.supabase.co');process.exit(1)}
let role='';try{role=JSON.parse(Buffer.from(key.split('.')[1],'base64url')).role}catch{}
if(/^sb_secret_/.test(key)||role==='service_role'){console.log('STOP: that is the secret key. Use the publishable (anon) key.');process.exit(1)}
if(!/^(sb_publishable_[\w-]+|eyJ[\w.-]+)$/.test(key)){console.log('That does not look like a publishable or anon key.');process.exit(1)}
const h=fs.readFileSync(f,'utf8'),re=/window\.ZUMA_LIVE=\{[^}]*\}/;if(!re.test(h)){console.log('This file has no leaderboard slot.');process.exit(1)}
fs.writeFileSync(f,h.replace(re,()=>'window.ZUMA_LIVE='+JSON.stringify({url,key})));console.log('Done. Leaderboards are on.');

import {spawn} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {createInterface} from 'node:readline'
const {phrases,sons}=JSON.parse(readFileSync('essai/liste.json','utf8'))
const b=s=>Buffer.from(s).toString('base64'),u=s=>Buffer.from(s,'base64').toString()
function voix(w){let o=12,d=44,sr=w.readUInt32LE(24);while(o<w.length-8){const n=w.readUInt32LE(o+4);if(w.toString('ascii',o,o+4)==='data'){d=o+8;break}o+=8+n+(n&1)}
 const f=Math.round(sr/50),r=[];for(let i=d;i+f*2<=w.length;i+=f*2){let e=0;for(let j=0;j<f;j++){const v=w.readInt16LE(i+j*2)/32768;e+=v*v}r.push(Math.sqrt(e/f))}
 const s=[...r].sort((a,b)=>a-b),fond=s[Math.floor(s.length*.1)],haut=s[Math.floor(s.length*.95)],seuil=Math.max(fond*2.5,haut*.12);return (r.filter(v=>v>seuil).length/50).toFixed(2)}
for(const poids of ['mot','sans']){const lang=process.argv[2];console.log('## poids',poids);
 const p=spawn('./LiraEcoute.exe',[lang],{stdio:['pipe','pipe','inherit']});const it=createInterface({input:p.stdout})[Symbol.asyncIterator]()
 const next=async()=>(await it.next()).value?.split('\t');const t0=performance.now();const r=await next();console.log('##',lang,r,Math.round(performance.now()-t0)+' ms');if(r?.[0]!=='ready')continue
 p.stdin.write('phrases\t'+b(poids==='mot'?'Lira':'')+'\t'+b(phrases[lang].join('\n'))+'\n');console.log(await next())
 for(const s of sons.filter(s=>s.lang===lang))for(const v of ['','b']){const t=performance.now();p.stdin.write('wav\t'+s.id+'\t'+readFileSync('essai/'+s.id+v+'.wav').toString('base64')+'\n');const a=await next();const h=a[0]==='heard'||a[0]==='other'?u(a[4]):a[0]==='error'?'ERR '+u(a[2]):''
  console.log([lang,s.kind,v||'-',Math.round(performance.now()-t),a[0]==='heard'||a[0]==='other'?a[2]+'|'+a[3]:'0|0',voix(readFileSync('essai/'+s.id+v+'.wav')),h===s.text?'JUSTE':h?'AUTRE':'rien',s.text,h].join('|'))}
 p.stdin.end()}

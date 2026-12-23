import {spawn} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {createInterface} from 'node:readline'
const {phrases,sons}=JSON.parse(readFileSync('essai/liste.json','utf8'))
const b=s=>Buffer.from(s).toString('base64'),u=s=>Buffer.from(s,'base64').toString()
for(const poids of ['0.01','0.2','0.5','1']){const lang=process.argv[2];console.log('## poids',poids);
 const p=spawn('./LiraEcoute.exe',[lang,poids],{stdio:['pipe','pipe','inherit']});const it=createInterface({input:p.stdout})[Symbol.asyncIterator]()
 const next=async()=>(await it.next()).value?.split('\t');const t0=performance.now();const r=await next();console.log('##',lang,r,Math.round(performance.now()-t0)+' ms');if(r?.[0]!=='ready')continue
 p.stdin.write('phrases\t'+b(phrases[lang].join('\n'))+'\n');console.log(await next())
 for(const s of sons.filter(s=>s.lang===lang))for(const v of ['','b']){const t=performance.now();p.stdin.write('wav\t'+s.id+'\t'+readFileSync('essai/'+s.id+v+'.wav').toString('base64')+'\n');const a=await next();const h=a[0]==='heard'||a[0]==='other'?u(a[3]):a[0]==='error'?'ERR '+u(a[2]):''
  console.log([lang,s.kind,v||'-',Math.round(performance.now()-t),a[0]==='heard'||a[0]==='other'?a[2]:'0',a[0]==='other'?'DICTEE':h===s.text?'JUSTE':h?'AUTRE':'rien',s.text,h].join('|'))}
 p.stdin.end()}

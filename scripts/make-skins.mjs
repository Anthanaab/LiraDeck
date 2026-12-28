// Dessine les skins livrés avec Lira Deck : node scripts/make-skins.mjs
// Dessins originaux. Chaque fichier a le même format qu’un skin importé (skin-file.js).
import { mkdirSync, writeFileSync } from 'node:fs'
import sharp from 'sharp'
import { startDesign } from '../src/renderer/public/deck/design.js'
import { skinFile } from '../src/renderer/public/deck/skin-file.js'

const S=(w,h,d,b)=>`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs>${d}</defs>${b}</svg>`
const noise=(id,f,s,col,a,b,seed=3)=>`<filter id="${id}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="${f}" numOctaves="4" seed="${seed}"/><feColorMatrix values="0 0 0 0 ${col[0]} 0 0 0 0 ${col[1]} 0 0 0 0 ${col[2]} ${a} 0 0 0 ${b}"/></filter>`
const lg=(id,...c)=>`<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${c.map((x,i)=>`<stop offset="${i/(c.length-1)}" stop-color="${x}"/>`).join('')}</linearGradient>`
const oct=(x,y,w,h,c)=>`M${x+c} ${y}H${x+w-c}L${x+w} ${y+c}V${y+h-c}L${x+w-c} ${y+h}H${x+c}L${x} ${y+h-c}V${y+c}Z`
const rr=(x,y,w,h,r,a='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" ${a}/>`
const out={}
// Épave : tôle usée, boulons, rouille
{const d=lg('p','#6d675a','#4b463c','#38342c')+lg('i','#17150f','#211e17')+lg('bz','#8d8573','#3b372e')+
 noise('rust','0.012 0.02',0,[.55,.23,.07],3.4,-1.75,8)+noise('grain','0.9 0.05',0,[0,0,0],.9,-.32)+noise('spec','0.35',0,[.85,.78,.6],5,-3.3,5)+
 `<radialGradient id="b" cx=".35" cy=".3"><stop offset="0" stop-color="#b9ae94"/><stop offset=".6" stop-color="#6b6353"/><stop offset="1" stop-color="#2a261f"/></radialGradient><pattern id="hz" width="28" height="28" patternUnits="userSpaceOnUse" patternTransform="skewX(-35)"><rect width="28" height="28" fill="#1c1912"/><rect width="14" height="28" fill="#e0a021"/></pattern>`
 const bolt=(x,y,r=11)=>`<circle cx="${x}" cy="${y+2}" r="${r+2}" fill="#0009"/><circle cx="${x}" cy="${y}" r="${r}" fill="url(#b)"/><path d="M${x-r*.6} ${y+r*.35}L${x+r*.6} ${y-r*.35}" stroke="#1b1812" stroke-width="3"/>`
 const plate=(w,h,c,inr,extra='')=>S(w,h,d+`<clipPath id="c"><path d="${oct(3,3,w-6,h-6,c)}"/></clipPath><mask id="m"><rect width="${w}" height="${h}" fill="#fff"/>${rr(inr,inr,w-2*inr,h-2*inr,8,'fill="#000"')}</mask>`,
  `<g clip-path="url(#c)"><rect width="${w}" height="${h}" fill="url(#p)"/><g mask="url(#m)"><rect width="${w}" height="${h}" filter="url(#grain)"/><rect width="${w}" height="${h}" filter="url(#rust)"/><rect width="${w}" height="${h}" filter="url(#spec)" opacity=".5"/></g>
  <path d="${oct(5,5,w-10,h-10,c)}" fill="none" stroke="#c9bd9f66" stroke-width="3"/>${rr(inr-3,inr-3,w-2*inr+6,h-2*inr+6,10,'fill="#0008"')}${rr(inr,inr,w-2*inr,h-2*inr,8,'fill="url(#i)" stroke="#000" stroke-width="3"')}${rr(inr+1,h-inr-1,w-2*inr-2,2,1,'fill="#c9bd9f55"')}</g>${extra}`)
 const cb=(w,h,o)=>[[o,o],[w-o,o],[o,h-o],[w-o,h-o]].map(p=>bolt(...p)).join('')
 out.epave={carte:[612,494,64,plate(612,494,30,34,cb(612,494,30)+`<rect x="72" y="8" width="150" height="19" fill="url(#hz)"/><rect x="72" y="8" width="150" height="19" fill="none" stroke="#0008" stroke-width="2"/>`),48],
 bandeau:[2508,126,60,plate(2508,126,22,20,[[20,20],[2488,20],[20,106],[2488,106]].map(p=>bolt(...p,8)).join('')),40],
 touche:[296,322,56,plate(296,322,24,26,cb(296,322,22).replace(/r="13"/g,'r="11"')+rr(30,30,236,262,8,'fill="url(#bz)" stroke="#0a0906" stroke-width="3"')+rr(38,36,220,240,8,'fill="#4d4739"')+rr(38,36,220,4,2,'fill="#d8cba866"')+rr(110,52,76,12,6,'fill="#14110b"')),44],
 allumee:[296,322,56,plate(296,322,24,26,cb(296,322,22)+rr(30,30,236,262,8,'fill="#2a1d08" stroke="#0a0906" stroke-width="3"')+`<radialGradient id="g" cx=".5" cy=".45" r=".75"><stop offset="0" stop-color="#9c5f0b"/><stop offset="1" stop-color="#4a2a05"/></radialGradient>`+rr(38,44,220,240,8,'fill="url(#g)" stroke="#ffb02e" stroke-width="3"')+rr(110,58,76,12,6,'fill="#ffd27a"')),44],
 fond:[2560,1600,0,S(2560,1600,d,`<rect width="2560" height="1600" fill="#25221b"/><rect width="2560" height="1600" filter="url(#rust)" opacity=".55"/><rect width="2560" height="1600" filter="url(#grain)"/>`+[0,1,2,3].map(i=>`<path d="M${i*660+290} 0V1600" stroke="#0b0a07" stroke-width="6"/><path d="M${i*660+296} 0V1600" stroke="#8d85732e" stroke-width="3"/>`).join('')+`<rect width="2560" height="1600" fill="#0b0a0766"/>`)],
 design:{accent:'#ffb02e',ship:'#ffc46b',back:'#1a1711',font:'condensee',gauge:'hachures',title:'majuscules'}}}
// Nacre : laque claire, filet doré
{const d=lg('p','#ffffff','#eef0f4','#d9dee6')+lg('o','#f3d9a0','#b98a3c','#f0d08c','#8f6726')+`<linearGradient id="ir" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffd9ec" stop-opacity=".55"/><stop offset=".35" stop-color="#d6ecff" stop-opacity=".55"/><stop offset=".65" stop-color="#e2ffe9" stop-opacity=".35"/><stop offset="1" stop-color="#ffe9cf" stop-opacity=".6"/></linearGradient><filter id="sh" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="7" stdDeviation="8" flood-color="#223" flood-opacity=".38"/></filter>`+noise('mar','0.004 0.009',0,[.45,.52,.62],3.2,-1.5,12)
 const pl=(w,h,r,f='url(#p)',ex='')=>S(w,h,d,`<g filter="url(#sh)">${rr(14,10,w-28,h-32,r,`fill="${f}"`)}</g>${f=='url(#p)'?rr(14,10,w-28,h-32,r,'fill="url(#ir)"'):''}${rr(15.5,11.5,w-31,h-35,r,'fill="none" stroke="url(#o)" stroke-width="5"')}${rr(25,21,w-50,h-54,r-9,'fill="none" stroke="#b98a3c" stroke-opacity=".4" stroke-width="1.5"')}${ex}`)
 const or=(w,h)=>`<path d="M${w/2-46} 11h92l-14 13h-64z" fill="url(#o)"/>`
 out.nacre={carte:[612,494,90,pl(612,494,54),45],bandeau:[2508,126,50,pl(2508,126,44),40],touche:[296,322,90,pl(296,322,54,'url(#p)',or(296,322)),45],
 allumee:[296,322,90,pl(296,322,54,'#123a5c',or(296,322)+`<ellipse cx="148" cy="60" rx="96" ry="26" fill="#fff" opacity=".10"/>`),45],
 fond:[2560,1600,0,S(2560,1600,d+lg('bg','#cfd6df','#aeb8c6'),`<rect width="2560" height="1600" fill="url(#bg)"/><rect width="2560" height="1600" filter="url(#mar)" opacity=".5"/>`)],
 design:{accent:'#0e4a7b',ship:'#0e5f9e',back:'#d3dae3',font:'legere',gauge:'fine',title:'simple'}}}
// Abysse : membrane bioluminescente
{const d=`<radialGradient id="p" cx=".5" cy=".4" r=".8"><stop offset="0" stop-color="#1c1238"/><stop offset="1" stop-color="#0c0820"/></radialGradient><radialGradient id="l" cx=".5" cy=".5" r=".7"><stop offset="0" stop-color="#1fae9a"/><stop offset="1" stop-color="#0b3c52"/></radialGradient><filter id="w" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".018" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="22" xChannelSelector="R" yChannelSelector="G"/></filter><filter id="gl" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="9"/></filter><filter id="v" x="0" y="0" width="100%" height="100%"><feTurbulence type="turbulence" baseFrequency=".011" numOctaves="3" seed="9"/><feColorMatrix values="0 0 0 0 .55 0 0 0 0 .3 0 0 0 0 1 -9 0 0 0 1.0"/></filter><linearGradient id="e" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5ff5dc"/><stop offset=".5" stop-color="#9a5cff"/><stop offset="1" stop-color="#ff5fc4"/></linearGradient>`
 const pd=(w,h,r,f='url(#p)',g=.55)=>S(w,h,d+`<clipPath id="k">${rr(20,20,w-40,h-40,r)}</clipPath>`,`${rr(18,18,w-36,h-36,r,`fill="none" stroke="url(#e)" stroke-width="14" filter="url(#gl)" opacity="${g}"`)}<g filter="url(#w)">${rr(20,20,w-40,h-40,r,`fill="${f}" stroke="#2c1b57" stroke-width="16"`)}${rr(20,20,w-40,h-40,r,'fill="none" stroke="url(#e)" stroke-width="5"')}${rr(33,33,w-66,h-66,r-12,'fill="none" stroke="#9a5cff" stroke-opacity=".4" stroke-width="2"')}</g>`)
 out.abysse={carte:[612,494,100,pd(612,494,70),50],bandeau:[2508,126,60,pd(2508,126,42),40],touche:[296,322,100,pd(296,322,100),50],allumee:[296,322,100,pd(296,322,100,'url(#l)',1),50],
 fond:[2560,1600,0,S(2560,1600,d+`<radialGradient id="bg" cx=".5" cy=".45" r=".75"><stop offset="0" stop-color="#23124d"/><stop offset=".55" stop-color="#0d0926"/><stop offset="1" stop-color="#05040f"/></radialGradient>`,`<rect width="2560" height="1600" fill="url(#bg)"/><rect width="2560" height="1600" filter="url(#v)" opacity=".5"/>`)],
 design:{accent:'#5ff5dc',ship:'#b487ff',back:'#0d0926',font:'ronde',gauge:'points',title:'simple'}}}

const extra = {
  epave: { name: 'Épave', margin: 31, lit: '#ffe0a0' },
  nacre: { name: 'Nacre', margin: 22, lit: '#ffe2a6' },
  abysse: { name: 'Abysse', margin: 26, lit: '#eafffb' }
}
const folder = new URL('../src/renderer/public/deck/skins/', import.meta.url)
mkdirSync(folder, { recursive: true })
for (const [id, { design, ...drawn }] of Object.entries(out)) {
  const parts = {}
  for (const [key, [width, height, slice, svg, size = 0]] of Object.entries(drawn)) {
    const image = await sharp(Buffer.from(svg))
      .resize({ width: Math.min(width, key === 'fond' || key === 'bandeau' ? 1280 : 612) })
      .webp({ quality: 80, alphaQuality: 90 })
      .toBuffer()
    parts[key] = {
      image: 'data:image/webp;base64,' + image.toString('base64'),
      cut: Math.min(45, Math.round((slice * 100) / Math.min(width, height))),
      size
    }
  }
  const skin = { ...extra[id], design: { ...startDesign('radar'), edge: 30, ...design }, parts }
  const text = JSON.stringify(JSON.parse(skinFile(skin)), null, 1)
  writeFileSync(new URL(id + '.js', folder), '// Produit par scripts/make-skins.mjs\nexport default ' + text + '\n')
}

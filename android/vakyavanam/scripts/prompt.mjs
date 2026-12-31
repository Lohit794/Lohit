import fs from 'node:fs'
import {read,resolveBook,file} from './catalog.mjs'
const [b,n]=process.argv.slice(2)
let text,title,scene,ref
if(b==='--stdin'){
 text=fs.readFileSync(0,'utf8').trim()
 if(!text)throw Error('Send the chapter text on standard input.')
 title=n||'a Bible story'
}else{
 const book=resolveBook(b,n),chapter=read(file(book.code,+n))
 ref=book.name+' '+n
 title=chapter.art?.title||ref
 scene=chapter.art?.spots?.length?chapter.art.description:''
 text=chapter.verses.map(x=>x[1]).join(' ')
}
const concrete=/\b(?:river|water|dove|ark|ship|robe|bread|rainbow|tree|garden|sheep|goats?|birds?|oil|light|forest|boat|lamb|sea|well|mountains?|child|house|shepherd|wheat|city|tent|field|stone|fire|sun|moon|stars?|sand|cloud|lion|donkey|desert|fish|nets?|crowd|seed|sky|bread|gate|camel|basket|wine|loaves|altar|branch|lamp|harvest)\b/gi
const lines=text.match(/[^.!?]+[.!?]?/gu)||[text]
const choices=lines.filter(s=>s.length>15&&s.length<270&&!/\b(?:killed?|die[ds]?|blood|slain|violence|naked|sexual|rape|sword|murder|dead|curse|wife's|lay with)\b/i.test(s))
const best=choices.map((s,i)=>({s:s.trim().replace(/^[”’\s]+/u,''),rank:new Set(s.match(concrete)||[]).size*2-i/100})).sort((a,b)=>b.rank-a.rank)[0]
const detail=scene||best?.s||'A symbolic sunlit landscape from the ancient Near East.'
const motifs=[...new Set((text.match(concrete)||[]).map(w=>w.toLowerCase()))].slice(0,7)
console.log(['Create one original hand-painted animated-film still for '+title+(ref&&title!==ref?' ('+ref+')':'')+'.',detail,motifs.length?'Possible details from this chapter are '+motifs.join(', ')+'. Use only those that fit the chosen moment.':'', 'Paint a warm, family-friendly scene with expressive faces, luminous watercolor skies, layered natural detail and soft sunbeams. Use historically appropriate clothing. For difficult passages show a quiet, symbolic setting. No injury or nudity. Place the focal point in the upper middle with open landscape at the lower third for a reader overlay. Horizontal 16:9 composition, beautiful at phone size. No lettering, captions or watermarks.'].filter(Boolean).join(' '))

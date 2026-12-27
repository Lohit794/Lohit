// Parse off the UI thread. Only display metadata and playable URL schemes cross the boundary.
function parse(txt, meta, allowHttp) {
 const tel=new Set(meta.telugu),local=new Set(meta.local),blocked=new Set(meta.blocked),list=new Map();
 let rec=null;
 for (let line of txt.split(/\r?\n/)) {
   line=line.trim();
   if(line.startsWith('#EXTINF:')){
     const match=key=>{const m=line.match(new RegExp(key+'="([^"]*)"'));return m?m[1]:''};
     const id=match('tvg-id').split('@')[0],logo=match('tvg-logo'),region=id.split('.').pop().toUpperCase();
     const cats=match('group-title').split(';').map(k=>k==='Undefined'?'Other':k);
     const raw=line.slice(line.indexOf('",')+2),resolution=(raw.match(/\((\d{3,4})[ip]\)/)||[])[1]||0;
     const name=raw.replace(/\s*(\[[^\]]*\]|\(\d{3,4}[ip]\))/g,'').replace(/ (FHD|HD|SD)$/,'').trim();
     rec=!name||!id||blocked.has(id)||/^(adult|xxx)$/i.test(cats[0])?null:{
       id,name,cats,country:/^[A-Z]{2}$/.test(region)?region:'ZZ',tel:tel.has(id)||/telugu/i.test(name),
       logo:local.has(id)?'logos/'+id+'.webp':(/^https:\/\//i.test(logo)?logo:''),
       max:+resolution,restricted:/geo.blocked/i.test(raw),part:/not 24\/7/i.test(raw),sources:[]};
   }else if(rec && line && !line.startsWith('#')){
     if((line.startsWith('https://')||allowHttp&&line.startsWith('http://'))&&line.length<7000){
       const ch=list.get(rec.id)||rec;
       if(!ch.sources.some(s=>s.u===line))ch.sources.push({u:line,h:rec.max});
       ch.max=Math.max(ch.max,rec.max); ch.restricted=ch.restricted&&rec.restricted;
       list.set(rec.id,ch);
     }
     rec=null;
   }
 }
 const channels=Array.from(list.values());
 for(const c of channels)c.sources.sort((a,b)=>Number(b.u.startsWith('https:'))-Number(a.u.startsWith('https:')) || b.h-a.h);
 return channels;
}
async function readChannels(http){
 const [s,m]=await Promise.all([fetch('index.m3u',{cache:'no-store'}).then(r=>r.text()),fetch('meta.json').then(r=>r.json())]);
 return parse(s,m,http);
}
if(typeof document==='undefined')self.onmessage=async function(e){
 try{
   const data=await readChannels(e.data.http);
   if(!data.length)throw Error();
   self.postMessage(data);
 }catch(err){self.postMessage([]);}
};

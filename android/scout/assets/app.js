'use strict';
const $=s=>document.querySelector(s),enc=encodeURIComponent;
function e(t){return String(t==null?'':t).replace(/[&"'<>]/g,c=>({'&':'&amp;',"'":'&#39;','"':'&quot;','<':'&lt;','>':'&gt;'}[c]));}
const ic=(k,size=21,fill=false)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" fill="${fill?'currentColor':'none'}">${icons[k]||icons.sparkles}</svg>`;
const logo='<svg viewBox="0 0 32 32" width="32" height="32"><circle cx="16" cy="16" r="15.6" fill="#00624f"/><path d="M6.4 25.6 11 11 21 21Z" fill="#fff"/><path d="M25.6 6.4 21 21 11 11Z" fill="#ffad65"/><circle cx="16" cy="16" r="2.5" fill="#00624f"/></svg>';
const yt='<svg width="29" height="24" viewBox="0 0 30 22"><rect x="0" y="1" width="30" height="20" rx="6" fill="#ff1533"/><path d="m12 6 8.5 5-8.5 5Z" fill="white"/></svg>';
const spotify='<svg width="30" height="30" viewBox="0 0 32 32"><circle cx="16" cy="16" r="16" fill="#1ed760"/><g stroke="#091d15" fill="none" stroke-linecap="round"><path d="M6 11Q16 8 26 13" stroke-width="3"/><path d="M7 16q9-3 17 1.7" stroke-width="2.5"/><path d="M8 21q8-2 14 1.4" stroke-width="2.2"/></g></svg>';
const brand=id=>`<span class="brand b-${id}">${({yt, music:spotify,design:'<i>C</i>',movies:'<b>N</b>',photo:'<b>Ps</b>'})[id]||ic(C[id].icon,23)}</span>`;
function get(k,d){try{return JSON.parse(localStorage.getItem('scout.'+k))||d;}catch(_){return d;}}
function put(k,x){try{localStorage.setItem('scout.'+k,JSON.stringify(x));}catch(_){toast('Local storage unavailable');}}
let saved=get('saved',[]),recent=get('recent',[]),prefs=get('prefs',{history:true}),stack=[],S={p:'home'},tid;
function toast(t){clearTimeout(tid);$('#toast').textContent=t;$('#toast').classList.add('on');tid=setTimeout(()=>$('#toast').classList.remove('on'),2300);}
const btn=(a,v,body,cls='',label='')=>`<button type="button" class="${cls}" data-a="${a}" data-v="${e(v)}"${label?' aria-label="'+e(label)+'"':''}>${body}</button>`;
const ib=(a,k,label,v='')=>btn(a,v,ic(k),'ib',label);
const ext=(url,body,cls='')=>`<a class="${cls}" href="${e(url.startsWith('https://')?url:'https://'+url)}" rel="noreferrer noopener">${body}</a>`;
const sec=(title,after='')=>`<div class="sec"><h2>${e(title)}</h2>${after}</div>`;
const link=(a,v,t)=>btn(a,v,e(t)+ic('chevron-right',15),'link');
const pageTop=(title,after='',back=true)=>`<header>${back?ib('back','arrow-left','Back'):''}<h1>${e(title)}</h1>${after}</header>`;
const pad=s=>'<div class="pad">'+s+'</div>';
const note=t=>`<div class="note">${ic('info',17)}<span>${t}</span></div>`;
const pill=t=>`<span class="pill">${e(t)}</span>`;
const empty=(k,title,desc,cta='')=>`<div class="empty"><span class="tile">${ic(k,24)}</span><h3>${e(title)}</h3><p>${e(desc)}</p>${cta}</div>`;
const col=(t,s)=>`<span class="col"><strong>${e(t)}</strong>${s?'<small>'+e(s)+'</small>':''}</span>`;
const tile=k=>'<span class="tile">'+ic(k,21)+'</span>';
const row=(a,v,k,t,s='',end=ic('chevron-right',18))=>btn(a,v,(k.startsWith('<')?k:tile(k))+col(t,s)+end,'row');
const out=(url,k,t,s='')=>ext(url,tile(k)+col(t,s)+ic('arrow-up-right',18),'row');
const list=arr=>'<div class="list">'+arr.join('')+'</div>';
const key=x=>[x.p,x.id||'',x.q||''].join('|').toLowerCase();
function mark(id){
 const on=saved.some(x=>key(x)===key(id?{p:'topic',id}:S));
 return btn('save',id||'',ic('bookmark',21,on),'ib save '+(on?'on':''),on?'Remove from saved':'Save');
}
function save(id){
 const t=id?{p:'topic',id,tab:id==='yt'||id==='music'?'offer':'free'}:S;
 const idx=saved.findIndex(x=>key(x)===key(t));
 if(idx>=0){saved.splice(idx,1);toast('Removed from Saved');}
 else{saved.unshift({p:t.p,q:t.q,id:t.id,tab:t.tab});toast('Added to Saved');}
 put('saved',saved);draw(true);
}
function search(mode='all',val=''){
 const ph={all:innerWidth<365?'Apps, sites or products':'Search apps, sites or products',deals:'Product name or model',help:'Describe your phone problem',free:'App name, website or task',offer:'Search apps and offers'}[mode];
 return `<form class="search" id="search" data-mode="${mode}" autocomplete="off">${ic('search',22)}<input type="search" id="q" maxlength="500" value="${e(val)}" aria-label="${ph}" placeholder="${ph}" enterkeyhint="search" autocorrect="off" spellcheck="false"><button type="submit" aria-label="Search">${ic('arrow-right',22)}</button></form><div id="suggest"></div>`;
}
const priority=['yt','ai','music','design','chat','video','photo','movies','image','voice'];
const ids=priority.concat(Object.keys(C).filter(x=>!priority.includes(x)));
const popular=[['music','Spotify Premium','Student offers & free listening'],['design','Canva Pro','Free tools & education plans'],['chat','ChatGPT Plus','Free plans & AI alternatives'],['photo','Photoshop','Free browser and desktop editors'],['movies','Netflix','Streaming bundles & free films'],['voice','ElevenLabs','Voiceovers & free credits']];
const apps=(id,tab='free')=>row('topic',id+'|'+tab,brand(id),C[id].title,tab==='offer'?C[id].offers[0][0]:C[id].tools.slice(0,2).map(t=>t[0]).join(' · '));
const issue=id=>row('guide',id,G[id].icon,G[id].title);
function feature(id){
 const [title,tag,style]=({yt:['Save on YouTube Premium','Plan guide','orange'],ai:['Create AI videos for free','Free tools','purple'],music:['Spend less on music','Plan guide','mint'],design:['Design without Canva Pro','Free tools','purple'],photo:['Edit photos in a browser','Free tools','blue'],chat:['Try AI assistants for free','Free tools','mint']})[id];
 return `<article class="feature ${style}">${btn('topic',id+'|'+(tag==='Free tools'?'free':'offer'),brand(id)+'<strong>'+title+'</strong><span>'+tag+ic('arrow-right',16)+'</span>','ft')}${mark(id)}</article>`;
}
function home(){
 let picks=['yt','ai'];
 for(const h of recent){
  let id=match(h.q);
  if(['music','design','photo','chat'].includes(id)){picks[id==='music'?0:1]=id;break;}
 }
 return `<div class="hero"><div class="top"><div class="word">${logo}Scout</div><div>${ib('open','history','Recent searches','recent')}${ib('open','sliders-horizontal','Preferences','prefs')}</div></div><h1>What can I<br>help you find?</h1>${search()}</div>
 <div class="pad mainpad"><div class="quick">${[['offer','ticket-percent','Offers','orange'],['free','sparkles','Free tools','purple'],['deals','tag','Price check','mint'],['help','messages-square','Tech help','blue']].map(([a,k,t,c])=>btn('open',a,`<span class="${c}">${ic(k,25)}</span>${t}`)).join('')}</div>
 ${sec('Picked for you',link('open','picks','See all'))}<div class="features">${picks.map(feature).join('')}</div>
 ${sec('Popular searches')}${list(popular.filter(x=>!picks.includes(x[0])).slice(0,4).map(([id,t,d])=>row('topic',id+'|'+(id==='music'||id==='design'?'offer':'free')+'|'+t,brand(id),t,d,ic('arrow-up-right',18))))}
 ${sec('Phone shortcuts')}${list(['speed','bt','battery'].map(issue))}</div>`;
}
function directory(){
 let offer=S.p==='offer',help=S.p==='help';
 if(S.p==='picks')return pageTop('Picked for you')+pad('<div class="features">'+['yt','ai','music','design','chat','photo'].map(feature).join('')+'</div>');
 const group=ids.filter(id=>!offer||C[id].offers.length);
 return pageTop(offer?'Subscription offers':help?'Tech help':'Free tools')+pad(`<p class="intro">${offer?'Check official plans, discounts and eligibility in India.':help?'Describe a problem or follow a step-by-step guide.':'Enter an app or website to find free options for the same task.'}</p>`+search(S.p)+(offer?btn('plans','',ic('calculator',18)+'Compare subscription costs','soft full planbutton'):'')+(S.miss?note('Choose the closest problem from these guides.'):'')+(help?
 sec('Phone guides')+list(['speed','space','battery','bt','game','wifi','crash','heat','camera','alerts','sound','safe'].map(issue))+sec('Device readings')+list([row('open','phone','smartphone','Check this phone')]):
 sec(offer?'Plans & benefits':'Browse by task',pill(group.length+' topics'))+list(group.map(id=>apps(id,S.p)))));
}
const src=url=>url.split('/')[0].replace(/^www\./,'');
const panels=(arr,free)=>arr.map(t=>{
 const [title,desc,url]=free?[t[0],t[2],t[3]]:t;
 return ext(url,`<div class="between"><strong>${e(title)}</strong>${free?pill(t[1]):ic('arrow-up-right',18)}</div><p>${e(desc)}</p><span class="source">${ic(free?'globe':'shield-check',15)}${e(src(url))}${ic('arrow-up-right',14)}</span>`,'card');
}).join('');
function topic(){
 const c=C[S.id],has=c.offers.length;
 let tabs=[['free','Free options'],['tips','Pro tips']];if(has)tabs.unshift(['offer','Offers']);
 const tab=tabs.some(t=>t[0]===S.tab)?S.tab:'free';
 let q=S.q||'',normalized=norm(q).replace(/ /g,'');
 const filtered=c.tools.filter(t=>!normalized||(!normalized.includes(norm(t[0]).replace(/ /g,''))&&!normalized.includes(src(t[3]).split('.')[0])));
 const tools=filtered.length>=2?filtered:c.tools;
 const discussions=[out('www.reddit.com/search/?q='+enc((c.id==='yt'?'YouTube Premium India student plan':c.title+' free options')+' tips')+'&sort=new','messages-square','Public Reddit discussions','User advice · verify offers separately')];
 if(c.discord)discussions.push(out(c.discord[1],'globe',c.discord[0],'Discord access & help'));
 return pageTop('Guide',mark())+pad(`<div class="topic">${brand(S.id)}<div><h2>${e(c.title)}</h2>${q&&norm(q)!==norm(c.title)?'<small>For “'+e(q.slice(0,65))+'”</small>':''}</div></div>`+
 `<div class="tabs">${tabs.map(([v,t])=>btn('tab',v,t,tab===v?'selected':'')).join('')}</div>`+
 (tab==='free'?'<p class="hint">Check usage limits and licences before starting a project.</p>'+panels(tools,true):
 tab==='offer'?'<p class="hint">Open the official page for current prices and eligibility.</p>'+panels(c.offers,false)+btn('plans','',ic('calculator',18)+'Compare subscription costs','soft full'):
 c.tips.map(([t,d,u],i)=>`<div class="card"><strong>${i+1}. ${e(t)}</strong><p>${e(d)}</p>${u?ext(u,src(u)+ic('arrow-up-right',14),'source'):''}</div>`).join(''))+
 (tab!=='free'?btn('tab','free',ic('sparkles',18)+'Explore free options','soft full'):'')+sec('Community tips')+list(discussions)+
 '<p class="foot">Avoid unofficial installers and never share login codes.</p>'+sec('Explore next')+list(priority.filter(x=>x!==S.id).slice(0,2).map(id=>apps(id)))+link('open','free','Browse all tools'));
}
function unknown(){
 const q=S.q;
 return pageTop('Find a match')+pad(`<h2>${e(q)}</h2><p>What do you want to do?</p>`+
 (S.host?`<div class="card"><strong>Find similar tools</strong><p>Scout can read the public homepage at ${e(S.host)}. It uses only this domain, without private links or sign-in details.</p>${S.failed?'<p>Couldn’t identify this site. Pick the closest task below.</p>':''}${btn('identify','',S.busy?'Checking site…':ic('globe',18)+'Identify website','primary full')}</div>`:list([row('shop',q,'tag','Search product deals','Compare Indian stores'),row('open','help','messages-square','Troubleshoot my phone')]))+
 sec('Find free alternatives')+`<div class="cloud">${ids.map(id=>btn('category',id,e(C[id].title),'chip')).join('')}</div>`+
 ext('alternativeto.net/browse/search/?q='+enc(q),'Search AlternativeTo '+ic('external-link',16),'source'));
}
async function identify(){
 const s=S;if(s.busy||!s.host)return;s.busy=true;draw(true);
 try{const data=await(await fetch('/identify?host='+enc(s.host))).json();const id=match(data.text,true);
 if(id&&s===S){s.busy=false;go({p:'topic',id,q:s.host,tab:'free'});return;}}catch(_){}
 s.busy=false;s.failed=true;if(s===S)draw(true);
}

function phone(){
 const d=readings(),a=advice(d),gb=b=>(b/1e9).toFixed(1)+' GB';
 const metric=(i,t,v,s,l)=>`<div class="metric"><div>${ic(i,18)}${t}</div><b>${e(v)}</b><small>${e(s)}</small>${l==null?'':`<div class="track"><i style="width:${Math.round(l)}%"></i></div>`}</div>`;
 return pageTop('Phone check',ib('refresh','refresh-cw','Refresh'),false)+pad(
 `<div class="topic">${ic('smartphone',27)}${col(d.name||'Android phone',d.version?'Android '+d.version+' · On-device readings':'Open the APK for live readings')}</div>`+
 `<div class="metrics">${metric('hard-drive','Storage',d.disk?pct(d)+'% free':'—',d.disk?gb(d.space)+' of '+gb(d.disk):'Device only',pct(d))}
 ${metric('gauge','Memory',d.ram?gb(d.available):'—',d.ram?'Available of '+gb(d.ram):'Device only',d.ram?100*d.available/d.ram:null)}
 ${metric('battery-charging','Battery',d.battery==null?'—':d.battery+'%',d.saver?'Battery Saver on':d.plug?'Plugged in':d.name?'On battery':'Device only',d.battery)}
 ${metric('thermometer','Heat',['Normal','Light','Moderate','High','Critical','Emergency','Shutdown'][d.heat]||'—',d.heat==null?'No reading':'Thermal pressure')}</div>`+
 `<div class="card advise"><strong>${ic('sparkles',18)} Scout suggests</strong><p>${e(a[1])}</p>${link('guide',a[0],G[a[0]].title)}</div>`+
 sec('Fix a problem',link('open','help','All guides'))+list(['speed','battery','bt','space','game','heat'].map(issue))+
 sec('Open settings')+'<div class="cloud">'+['apps','power','storage','screen','bt','wifi','updates'].map(x=>btn('setting',x,settings[x]+ic('arrow-up-right',15),'chip')).join('')+'</div>'+
 '<p class="foot">Storage covers the Android data partition. Memory and heat change as apps run. Scout never changes a setting or deletes a file.</p>');
}
function guidePage(){
 const g=G[S.id],d=readings(),a=advice(d),done=S.done||[];
 const u={bt:'9769184',speed:'7667018',space:'7431795',battery:'7664692',wifi:'9075847',crash:'2668665'}[g.id];
 return pageTop('Tech help',mark())+pad(`<div class="topic">${tile(g.icon)}<h2>${e(g.title)}</h2></div>`+(d.name&&a[0]===g.id?note(a[1]):'')+sec('Try these steps',pill(done.length+' / '+g.steps.length+' done'))+
 g.steps.map(([t,b,k],i)=>`<div class="card step"><div>${btn('step',i,done.includes(i)?ic('check',16):i+1,'stepno '+(done.includes(i)?'done':''),'Toggle step '+(i+1))}<strong>${e(t)}</strong></div><p>${e(b)}</p><div class="between">${k?btn('setting',k,settings[k]+ic('arrow-up-right',16),'soft'):''}${btn('step',i,done.includes(i)?'Undo':'Done','link')}</div></div>`).join('')+
 btn('open','phone','Check phone readings '+ic('arrow-right',18),'primary full')+sec('More help')+list([out('support.google.com/android/'+(u?'answer/'+u:''),'globe','Android Help'),out('www.vivo.com/in/support','smartphone','vivo India support')]));
}
function savedPage(){
 const history=S.p==='recent',items=history?recent:saved;
 return pageTop(history?'Recent searches':'Saved',history?(items.length?btn('clear','','Clear all','link'):''):ib('open','history','Recent searches','recent'),history)+pad(
 items.length?list(items.map((x,i)=>{
 let g=x.p==='guide'?G[x.id]:null,t=x.p==='topic'?C[x.id]:null;
 return `<div class="past">${row('reopen',i,history?'history':g?g.icon:t?brand(x.id):'tag',g?g.title:x.q||(t&&t.title),history?'':g?'Phone guide':t?'App guide':'Product search','')}${ib('remove','x','Remove',i)}</div>`;
 })):history?empty('history',prefs.history?'No searches yet':'Search history is off','Manage your local search history in Preferences.',link('open','prefs','Preferences')):
 empty('bookmark','Keep useful finds here','Tap a bookmark to save a guide or a product search.',btn('open','home','Explore Scout','primary')));
}
function prefsPage(){
 return pageTop('Preferences')+pad(sec('Privacy')+list([
 row('toggle','','history','Remember searches','For local history and suggestions',pill(prefs.history?'On':'Off')),
 row('open','recent','trash-2','Manage recent searches',recent.length+' recent searches')])+sec('How Scout works')+
 '<div class="card"><strong>Local recommendations</strong><p>Scout matches keywords with a built-in catalogue, troubleshooting steps and phone readings. It uses recent topics for suggestions when history is on. It does not send device readings to a server.</p><strong>Online lookups</strong><p>Product searches send the query and filters to Scoopdeals India. Its store links can earn a commission. Website identification reads only a public homepage after you request it. Links open outside Scout.</p><strong>Availability</strong><p>Check price, delivery, eligibility and renewal at the official site. Deal coverage is limited and plan terms can change.</p></div>'+
 list([out('scoopdeals.in/developers/','globe','About the deal feed'),out('support.google.com/android/answer/7667018','smartphone','Android performance advice'),row('open','notices','info','Open-source notices')])+
 '<p class="foot">Scout 1.0 · India · INR</p>');
}
function notices(){return pageTop('Open-source notices')+pad('<p>DM Sans, Lucide, jsoup, OkHttp, Okio, Kotlin and JetBrains annotations</p><pre id="license"></pre>');}


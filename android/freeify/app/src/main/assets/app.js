'use strict';
const $=id=>document.getElementById(id);
const symbols={
 home:'M3 10 12 3 21 10V20H15V14H9V20H3Z',
 tv:'M4 5H20Q22 5 22 7V17Q22 19 20 19H4Q2 19 2 17V7Q2 5 4 5ZM9 22H15M10 9 15 12 10 15Z',
 search:'M18 10.5A7.5 7.5 0 1 1 3 10.5A7.5 7.5 0 1 1 18 10.5M16 16 21 21',
 save:'M6 3H18Q19 3 19 5V21L12 16.5 5 21V5Q5 3 6 3Z',
 crown:'M3 6 8 11 12 4 16 11 21 6 19 17 H5ZM6 21H18',
 leaf:'M20 3C16 7 8 2 4 10C-1 21 17 25 20 12C21 8 20 3 20 3ZM3 21 14 10',
 settings:'M9.5 4 10 2H14L14.5 4 17 5.4 19 5 21.4 9 20 11V13L21.4 15 19 19 17 18.6 14.5 20 14 22H10L9.5 20 7 18.6 5 19 2.6 15 4 13V11L2.6 9 5 5 7 5.4ZM15.4 12A3.4 3.4 0 1 1 8.6 12A3.4 3.4 0 1 1 15.4 12',
 right:'M9 5 16 12 9 19', back:'M20 12H4 M11 5 4 12 11 19',
 play:'M6 3 21 12 6 21Z',pause:'M6 4H9V20H6ZM15 4H18V20H15Z',
 next:'M5 5 16 12 5 19ZM19 5V19',prev:'M19 5 8 12 19 19ZM5 5V19',
 x:'M6 6 18 18M6 18 18 6',plus:'M5 12H19M12 5V19',
 check:'M5 12 10 17 20 6',empty:'M21 12A9 9 0 1 1 3 12A9 9 0 1 1 21 12Z',
 speed:'M3 17A10 10 0 1 1 21 17M12 15 17 9M3 18H21',
 light:'M17 12A5 5 0 1 1 7 12A5 5 0 1 1 17 12 M12 2V4M12 20V22M2 12H4M20 12H22M5 5 6.5 6.5M17.5 17.5 19 19M5 19 6.5 17.5M17.5 6.5 19 5',
 sound:'M3 9H7L12 5V19L7 15H3ZM16 9Q19 12 16 15M19 6Q24 12 19 18',
 full:'M3 9V4H9M15 4H21V9M3 15V20H9M15 20H21V15',
 shrink:'M3 9H9V4M15 4V9H21M3 15H9V20M15 20V15H21',
 list:'M4 6H5M4 12H5M4 18H5M9 6H21M9 12H21M9 18H21',
 sync:'M20 9A8.5 8.5 0 0 0 5 6L3 9 M3 4V9H8 M4 15A8.5 8.5 0 0 0 19 18L21 15M21 20V15H16',
 time:'M21 12A9 9 0 1 1 3 12A9 9 0 1 1 21 12M12 6V12L16 14',
 web:'M21 12A9 9 0 1 1 3 12A9 9 0 1 1 21 12M3 12H21M12 3Q4 12 12 21Q20 12 12 3',
 layers:'M2 7 12 2 22 7 12 12ZM2 12 12 17 22 12M2 17 12 22 22 17'
};
const ic=n=>`<svg aria-hidden="true" class="icon" viewBox="0 0 24 24" fill="${['play','pause','next','prev'].includes(n)?'currentColor':'none'}" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round"><path d="${symbols[n]}"/></svg>`;
function esc(v){return String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
const btn=(a,icon,label,cl='ghost',v='')=>`<button data-act="${a}" data-v="${esc(v)}" aria-label="${esc(label)}" class="${cl}">${ic(icon)}</button>`;
const hasNative=!!window.Freeify,send=(op,value,extra={})=>{if(hasNative)Freeify.act(JSON.stringify({op,value,...extra}))};
function read(k,f){try{return JSON.parse(localStorage[k])??f}catch(e){return f}}
function write(k,v){try{localStorage[k]=JSON.stringify(v)}catch(e){}}
const prefs=read('prefs',{quality:'auto',http:false,history:true,images:true});
let saved=read('saved',[]),recent=read('recent',[]),pass=read('pass',null),selected=1;
const plans=[['Day pass',9,1],['Monthly',49,30],['Quarterly',119,90],['Annual',399,365]];
function premium(){return !!pass&&pass.until>Date.now()}
function persist(){write('prefs',prefs)}
function defaultQuality(){if(prefs.quality==='best'&&!premium())return 'auto';return prefs.quality}
const qLabel=q=>({auto:'Auto',saver:'Data Saver',best:'Highest'}[q]||q+'p');
const names=typeof Intl.DisplayNames==='function'?new Intl.DisplayNames(['en'],{type:'region'}):null;
const locationNames=new Map();
function country(k){if(!locationNames.has(k))locationNames.set(k,displayName(k));return locationNames.get(k)}
function displayName(k){if(k==='IN')return 'India';if(k==='ZZ')return 'International';try{return names?names.of(k):k}catch(e){return k}}
const cats=['For you','Telugu','News','Sports','Movies','Music','Kids','Entertainment','Documentary'];
const picks='DDNational IndiaToday DiscoveryChannel DDSports AajTak 9XM NDTV24x7 DDIndia ETVTelugu TV9Telugu ZeeTelugu DDNews V6News ETVMusic ETVPlus DDTamil'.split(' ').map(k=>k+'.in');
const priority='ETVTelugu TV9Telugu ZeeTelugu ETVPlus V6News ETVMusic SunGemini SakshiTV ETVCinema ABNAndhraJyoti DDSaptagiri'.split(' ').map(k=>k+'.in');
const featured=['DDSports.in','ETVTelugu.in','IndiaToday.in','ETVMusic.in'];
let data=[],lookup=new Map(),ranked=[],heroes=[],heroN=0,worker,tab='home',topic='For you',filter='All',region='',query='',recentTab=false;
let queues=[],matches=[],sheet='',playing=null,toastTimer,lastUpdate=hasNative?Number(Freeify.updated()):0,awaitRefresh=false;
const resolve=ids=>ids.map(i=>lookup.get(i)).filter(Boolean);
const unique=a=>Array.from(new Set(a));
const match=(c,f)=>f==='All'||f==='For you'||(f==='India'?c.country==='IN':f==='Telugu'?c.tel:c.cats.includes(f));
function toast(s){$('toast').textContent=s;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2450)}
let generation=0;
function load(){
 const current=++generation;
 if(worker)worker.terminate();
 const accept=items=>{
  if(current!==generation)return;
  if(!items.length)return loadError();
  data=items;lookup=new Map(data.map(c=>[c.id,c]));
  for(const c of data)c.find=(c.name+' '+c.id+' '+c.cats.join(' ')+' '+country(c.country)+(c.tel?' telugu తెలుగు':'')).toLowerCase();
  ranked=unique([...resolve(picks),...resolve(priority),...data.filter(c=>c.country==='IN'&&c.logo.startsWith('logos/')),...data.filter(c=>c.country==='IN'),...data]);
  heroes=resolve(featured);heroN=0;
  if(!playing)render();
  if(worker)worker.terminate();
 };
 // Some Android System WebView builds route workers outside the app asset handler.
 let done=false;
 const finish=items=>{if(done)return;done=true;accept(items)};
 const fallback=()=>{
   if(done||current!==generation)return;
   if(worker)worker.terminate();
   readChannels(prefs.http).then(finish).catch(loadError);
 };
 try {
  worker=new Worker('catalog.js');
  worker.onerror=fallback;
  worker.onmessage=e=>e.data.length?finish(e.data):fallback();
  worker.postMessage({http:prefs.http});
  setTimeout(fallback,6000);
 }catch(err){fallback()}
}
function loadError(){if(!data.length)$('page').innerHTML=empty('tv','Channel list unavailable','Reload the saved guide or refresh it online.','retrylist','Try again');else toast('Keeping the previous list')}
function empty(icon,t,d,a,label){return `<div class="empty">${ic(icon)}<h2>${t}</h2><p>${d}</p><button class="secondary" data-act="${a}">${label}</button></div>`}
const colors=['#3b304c','#203e62','#40314c','#493338','#213857','#273255','#223d43','#493557','#322d53'];
function logo(c){
 const seed=Array.from(c.id).reduce((v,k)=>v+k.charCodeAt(0),0),initial=c.name.split(/[\s-]+/).slice(0,3).map(s=>s.charAt(0)).join('').toUpperCase();
 const art=c.logo&&(c.logo.startsWith('logos/')||prefs.images&&defaultQuality()!=='saver');
 return `<span class="logo" style="--t:${colors[seed%colors.length]}">${art?`<img loading="lazy" decoding="async" alt="" src="${esc(c.logo)}">`:''}<em>${esc(initial)}</em></span>`;
}
document.addEventListener('error',e=>{if(e.target.tagName==='IMG')e.target.classList.add('broken')},true);
const isSaved=c=>saved.includes(c.id);
function desc(c){return [country(c.country),c.cats[0],c.restricted?'Regional':c.part?'Limited hours':c.max?c.max+'p':''].filter(Boolean).join(' · ')}
function tile(c,n,selected=false){return `<button class="tile ${selected?'current':''}" data-act="play" data-q="${n}" data-v="${esc(c.id)}">${logo(c)}<b>${esc(c.name)}</b><small>${esc(c.cats[0])}${c.max?' · '+c.max+'p':''}</small></button>`}
function item(c,n){
 return `<div class="item"><button class="pick" data-act="play" data-q="${n}" data-v="${esc(c.id)}">${logo(c)}<span class="desc"><b class="truncate">${esc(c.name)}</b><small>${esc(desc(c))}</small></span></button>${btn('save','save',isSaved(c)?'Unsave':'Save','ghost '+(isSaved(c)?'saved':''),c.id)}</div>`;
}
function bar(){
 $('toolbar').innerHTML=`<button data-act="data" class="mode ${defaultQuality()==='saver'?'on':''}">${ic('leaf')}${defaultQuality()==='saver'?'Saver on':'Data Saver'}</button>${btn('search','search','Search channels')}${btn('prefs','settings','Settings')}`;
 $('nav').innerHTML=[['home','home','Home'],['live','tv','Live TV'],['saved','save','Saved'],['plus','crown','Plus']].map(([a,i,t])=>`<button class="${tab===a?'sel':''}" data-act="${a}">${ic(i)}${t}</button>`).join('');
}
function chips(){
 return `<div class="rail chips">${cats.map(t=>`<button data-act="topic" data-v="${t}" class="chip ${t===topic?'active':''}">${t}</button>`).join('')}</div>`;
}
function hero(){
 if(!heroes.length)return '';
 const c=heroes[heroN],p=featured.indexOf(c.id);
 return `<section class="hero" id="hero"><img src="art/hero${p}.webp" alt="" class="cover"><div class="shade"></div><span class="live">LIVE</span>
 <div class="heroText"><h1>${esc(c.name)}</h1><div class="meta">${esc(c.cats[0])}<i class="dot"></i>India${c.max?`<span class="quality">${c.max}p</span>`:''}</div>
 <div class="controls"><button class="primary" data-act="play" data-v="${esc(c.id)}" data-q="hero">${ic('play')}Watch live</button>
 ${btn('save',isSaved(c)?'check':'plus',isSaved(c)?'Remove from saved':'Save channel','round',c.id)}</div></div></section>
 <div class="dots">${heroes.map((h,i)=>`<button class="${i===heroN?'active':''}" data-act="hero" data-v="${i}" aria-label="${esc(h.name)}"></button>`).join('')}</div>`;
}
function rail(t,a,k){
 if(!a.length)return '';
 const n=queues.push(a)-1;
 return `<div class="grouphead"><h2>${t}</h2><button data-act="all" data-v="${k}">See all ${ic('right')}</button></div><div class="rail tiles">${a.slice(0,16).map(c=>tile(c,n)).join('')}</div>`;
}
function home(){
 const tel=unique([...resolve(priority),...ranked.filter(c=>c.tel)]),india=ranked.filter(c=>c.country==='IN');
 return `<div id="banner">${hero()}</div>${chips()}`+
 (topic==='For you'?rail('Recently watched',resolve(recent),'Recent')+
 rail('Popular in India',india,'India')+rail('Telugu TV',tel,'Telugu')+
 rail('Live news',ranked.filter(c=>match(c,'News')),'News')+
 rail('Movies',ranked.filter(c=>match(c,'Movies')),'Movies')+
 rail('Music',ranked.filter(c=>match(c,'Music')),'Music')+
 rail('Sports',ranked.filter(c=>match(c,'Sports')),'Sports'):
 rail(topic==='Telugu'?'Telugu TV':topic+' channels',topic==='Telugu'?tel:ranked.filter(c=>match(c,topic)),topic)+
 rail('More from India',india.filter(c=>!match(c,topic)),'India'));
}
function select(id,items,v,label){return `<select id="${id}" aria-label="${label}">${items.map(([key,t])=>`<option value="${esc(key)}" ${key===v?'selected':''}>${esc(t)}</option>`).join('')}</select>`}
function directory(){
 const areas=unique(data.map(c=>c.country)).map(k=>[k,country(k)]).filter(c=>c[0]!=='IN').sort((a,b)=>a[1].localeCompare(b[1]));
 const groups=unique(['All','Telugu',...cats.slice(2),...unique(data.flatMap(c=>c.cats)).sort()]);
 return `<div class="title"><h1>${tab==='search'?'Search':'Live TV'}</h1></div><div class="frame"><div class="searchfield">${ic('search')}<input id="query" type="search" autocomplete="off" placeholder="Channels, categories or countries" value="${esc(query)}" aria-label="Search channels"></div>
 <div class="row filters">${select('region',[['','All countries'],['IN','India'],...areas],region,'Country')}${select('filter',groups.map(k=>[k,k==='All'?'All categories':k]),filter,'Category')}</div><div id="count" class="count"></div><div class="list" id="results"></div><div id="more"></div></div>`;
}
let shown=0;
function search(){
 if(!$('results'))return;
 const terms=query.trim().toLowerCase().split(/\s+/).filter(Boolean);
 matches=ranked.filter(c=>(!region||c.country===region)&&match(c,filter)&&terms.every(t=>c.find.includes(t)));
 $('count').textContent=matches.length.toLocaleString('en-IN')+' channel'+(matches.length===1?'':'s');
 $('results').innerHTML=matches.length?'':empty('search','No channels found','Try another name or remove your filters.','live','Clear filters');
 shown=0;more();
}
function more(){
 const batch=matches.slice(shown,shown+40);shown+=batch.length;
 $('results').insertAdjacentHTML('beforeend',batch.map(c=>item(c,'list')).join(''));
 $('more').innerHTML=shown<matches.length?'<button class="secondary wide" data-act="more">Load more channels</button>':'';
}
function library(){
 const a=resolve(recentTab?recent:saved);queues.push(a);
 return `<div class="title"><h1>Saved</h1>${recentTab&&a.length?'<button class="textbtn" data-act="clear">Clear history</button>':''}</div>
 <div class="rail chips"><button class="chip ${!recentTab?'active':''}" data-act="saved">Favourites</button><button class="chip ${recentTab?'active':''}" data-act="recent">Recently watched</button></div><div class="frame"><div class="list">${a.length?a.map(c=>item(c,0)).join(''):empty(recentTab?'time':'save',recentTab?'No recent channels':'Your favourite channels',recentTab?'Channels you play will appear here when history is enabled.':'Tap + or the bookmark on a channel to find it here.','live','Browse live TV')}</div></div>`;
}
function plansPage(){
 return `<div class="frame pluspage"><div class="plusbox"><div class="label">${premium()?'TEST PASS ACTIVE':'TEST MODE · NO CHARGE'}</div><h1>freeify Plus</h1><p>${premium()?esc(plans[pass.plan][0])+' until '+new Date(pass.until).toLocaleString('en-IN')+'. ':''}Choose the highest available picture quality. Resolution depends on the channel and your connection.</p></div>
 <h2>Choose a pass</h2>${plans.map(([name,price,days],i)=>`<button class="plan ${selected===i?'active':''}" data-act="plan" data-v="${i}">${ic(selected===i?'check':'empty')}<span>${name}<small>${days} day${days===1?'':'s'}</small></span><b>₹${price}</b></button>`).join('')}
 <p class="fine">Free includes all channels, Data Saver and Auto up to 720p where available. All prices here are examples. No payments or renewals.</p><button class="primary wide" data-act="checkout">Try ${plans[selected][0].toLowerCase()} for free</button>${premium()?'<button class="secondary wide" data-act="cancel">End test pass</button>':''}</div>`;
}
function render(){
 queues=[];bar();
 $('page').innerHTML=tab==='home'?home():tab==='saved'?library():tab==='plus'?plansPage():directory();
 if($('results'))search();
}
function navigate(t,f='All',r=''){
 if(playing)closePlayer();
 $('toast').classList.remove('show');closeSheet();tab=t;filter=f;region=r;query='';recentTab=t==='recent';if(recentTab)tab='saved';
 if(t==='home')topic='For you';
 render();scrollTo(0,0);
 if(t==='search')$('query').focus();
}
function heroTo(i){if(!heroes.length||!$('banner'))return;heroN=(i+heroes.length)%heroes.length;$('banner').innerHTML=hero()}
function dialog(id,title,body){
 sheet=id;$('sheet').innerHTML=`<div class="shead"><h2 id="dialogTitle">${title}</h2>${btn('dismiss','x','Close')}</div>${body}`;
 $('shade').hidden=false;$('sheet').scrollTop=0;document.body.style.overflow='hidden';
}
function closeSheet(){sheet='';$('shade').hidden=true;$('sheet').innerHTML='';document.body.style.overflow=playing?'hidden':'';if(playing)showControls()}
function opt(act,v,t,sub='',active=false,icon='right'){
 return `<button class="option ${active?'active':''}" data-act="${act}" data-v="${esc(v)}"><span>${esc(t)}${sub?`<small>${esc(sub)}</small>`:''}</span>${ic(active?'check':icon)}</button>`;
}
function pref(k,t,sub){return `<button data-act="pref" data-v="${k}" class="line" role="switch" aria-checked="${prefs[k]}"><span>${t}<small>${sub}</small></span><i class="switch ${prefs[k]?'on':''}"></i></button>`}
function preferences(){
 dialog('prefs','Settings',
 opt('quality','default','Default quality',qLabel(defaultQuality()))+
 pref('history','Watch history','Save recent channels on this phone.')+
 pref('images','Online channel logos','Load missing logos while browsing. Data Saver always skips these.')+
 pref('http','Include HTTP channels','These additional channels use unencrypted connections. Off by default.')+
 opt('refresh','','Refresh channels',data.length.toLocaleString('en-IN')+' channels · '+(lastUpdate?'Updated '+new Date(lastUpdate).toLocaleDateString('en-IN'):'Built-in directory'),false,'sync')+
 opt('project','','IPTV-org on GitHub','Public playlist and copyright information',false,'web')+
 '<p style="margin-top:14px">freeify 1.0 · Channels stream directly from their providers. Some may go offline or restrict access by location. Channel artwork is illustrative. The directory refreshes on unmetered connections.</p>');
}
function dataSheet(){
 const on=defaultQuality()==='saver';
 dialog('data','Data Saver','<p>Uses the lowest available bitrate and skips online logos. A channel with one video track still uses its original bitrate.</p>'+
 `<button class="primary wide" data-act="saver">${on?'Switch back to Auto':'Turn on Data Saver'}</button>`);
}
function checkout(){
 const p=plans[selected];
 dialog('checkout','Try freeify Plus',`<div class="label">SIMULATION ONLY</div><div class="line"><span>${p[0]} · ${p[2]} day${p[2]===1?'':'s'}</span>₹${p[1]}</div><div class="line"><span>Test recipient</span>••••••9329</div><div class="line"><span>Amount charged</span>₹0</div><p style="margin-top:14px">This test unlocks Highest quality on this device. No UPI request will be sent. No auto-renewal.</p><button data-act="activate" class="primary wide">Activate test pass</button>`);
}
function setQuality(q,global){
 if((q==='best'||Number(q)>720)&&!premium()){dialog('upsell','Highest quality','<p>Try the free Plus experiment to select the highest available stream. No payment is taken. Opening plans will close this channel.</p><button class="primary wide" data-act="plus">View test plans</button>');return}
 if(global||!playing||['auto','best','saver'].includes(q)){prefs.quality=q;persist();bar()}
 if(playing){
  playing.q=q;send('quality',q);updateQuick();
 }
 closeSheet();toast(qLabel(q)+' selected');
}
function qualities(){
 const q=playing?playing.q:defaultQuality(),hs=playing?playing.heights:[];
 const low=hs.length?Math.min(...hs):0;
 dialog('quality','Video quality',
 (hs.length===1?`<p>Only one resolution reported · ${low}p. The original stream may exceed your limit.</p>`:'')+
 opt('setquality','auto','Auto','Adapts to your connection, up to 720p when available.',q==='auto')+
 opt('setquality','saver','Data Saver','Lowest available bitrate',q==='saver')+
 opt('setquality','best','Highest · Plus',premium()?'Prefers the best available stream':'Try a free test pass',q==='best','crown')+
 (hs.length>1?'<p style="margin:16px 0 3px">Adaptive resolution limits for this channel</p>'+hs.slice().sort((a,b)=>b-a).map(h=>opt('setquality',h,h+'p'+(h>720?' · Plus':''),'',q===String(h),h>720?'crown':'right')).join(''):''));
}
function speedSheet(){
 dialog('speed','Playback speed','<p>Faster speeds help you catch up after pausing. At the live edge, playback depends on the broadcaster’s buffer.</p><div class="pills">'+[.5,.75,1,1.25,1.5,1.75,2].map(v=>`<button class="choice ${playing.speed===v?'active':''}" data-act="setspeed" data-v="${v}">${v}×</button>`).join('')+'</div>'+opt('edge','','Return to live','Jump to the live position at 1×'));
}
function controlsSheet(){
 const light=playing.light??(hasNative?Freeify.light():50),volume=hasNative?Freeify.volume():75;
 dialog('settings','Player controls',
 `<label class="line">${ic('light')}Brightness <input type="range" id="light" min="3" max="100" value="${light}"></label><label class="line">${ic('sound')}Volume <input type="range" id="volume" min="0" max="100" value="${volume}"></label>`+
 opt('quality','','Video quality',qLabel(playing.q)+' · '+(playing.height?playing.height+'p':'Detecting'))+opt('speed','','Speed',playing.speed+'×')+
 (playing.sources.length>1?opt('sources','','Stream source',(playing.src+1)+' of '+playing.sources.length):'')+
 opt('switch','','Change channel','Browse this list')+'<p style="margin-top:14px">Swipe left or right on the video to switch channels. Swipe up or down on the left for brightness or on the right for volume.</p>');
}
function switcher(){
 dialog('switch','Change channel',`<div class="searchfield">${ic('search')}<input id="switchQuery" type="search" aria-label="Find channel" placeholder="Search all channels"></div><div id="switchList"></div>`);
 filterSwitch('');
}
function filterSwitch(v){
 const key=v.toLowerCase().trim(),a=playing.queue,n=a.indexOf(playing.c);
 const result=key?ranked.filter(c=>c.find.includes(key)):[...a.slice(n),...a.slice(0,n)];
 playing.filtered=result;
 $('switchList').innerHTML=result.length?result.slice(0,60).map(c=>item(c,'switch')).join(''):'<p>No matches</p>';
}
function save(id){
 const had=saved.includes(id);
 saved=had?saved.filter(k=>k!==id):[id,...saved];write('saved',saved);
 document.querySelectorAll('button[data-act="save"]').forEach(b=>{
   if(b.dataset.v===id){if(b.classList.contains('round'))b.innerHTML=ic(had?'plus':'check');else b.classList.toggle('saved',!had);b.setAttribute('aria-label',had?'Save':'Unsave')}
 });
 if(playing)$('psave').classList.toggle('saved',isSaved(playing.c));
 if(tab==='saved'&&!playing)render();
 toast(had?'Removed from saved':'Saved to favourites');
}
let sequence=0,hideTimer,previousScroll=0,gesture=null;
function openChannel(c,queue){
 if(!c)return;
 if(!playing)previousScroll=scrollY;
 closeSheet();
 if(!queue||queue.length<2)queue=unique([c,...ranked.filter(v=>v.country===c.country&&v.cats[0]===c.cats[0]),...ranked.slice(0,30)]);
 const sources=c.sources.slice(),q=defaultQuality();
 if(q==='saver')sources.sort((a,b)=>(a.h||9999)-(b.h||9999));
 let was=playing;
 playing={c,queue:queue&&queue.includes(c)?queue:[c],sources,src:0,token:0,q,status:'loading',speed:1,heights:[],height:0,light:was?was.light:null,full:was?was.full:false,recorded:false};
 $('shell').hidden=true;document.documentElement.classList.add('watching');document.body.style.overflow='hidden';$('watch').hidden=false;
 $('watch').classList.toggle('full',playing.full);
 $('now').textContent=c.name;$('psave').classList.toggle('saved',isSaved(c));
 $('playerInfo').innerHTML=`<div class="row">${logo(c)}<div style="min-width:0"><h2 class="truncate">${esc(c.name)}</h2><p>${esc(desc(c))}</p></div></div>`;
 const a=playing.queue,ix=a.indexOf(c),around=ix>0?[...a.slice(ix-1),...a.slice(0,ix-1)]:a;
 $('queue').innerHTML=around.slice(0,20).map(v=>tile(v,'queue',v===c)).join('');$('queue').scrollLeft=0;
 $('listtitle').textContent='Switch channel';$('browse').innerHTML='Browse '+ic('right');
 $('next').disabled=$('prev').disabled=a.length<2;
 $('below').scrollTop=0;
 playSource(0,false);size();
}
function playSource(n,fallback){
 const p=playing;
 if(!p)return;
 p.src=n;p.token=++sequence;p.status='loading';p.speed=1;p.heights=[];p.height=0;
 $('problem').hidden=true;$('pdetail').textContent='Connecting…';$('stat').textContent='Opening source '+(n+1)+' of '+p.sources.length+'…';
 $('toggle').innerHTML='<i class="spin"></i>';showControls();updateQuick();
 send('tune',null,{token:p.token,url:p.sources[n].u,quality:p.q,fallback});
}
function zap(d){if(!playing)return;const a=playing.queue,n=a.indexOf(playing.c);if(a.length>1)openChannel(a[(n+d+a.length)%a.length],a)}
function updateQuick(){
 const p=playing;if(!p)return;
 $('quick').innerHTML=[['quality','layers',qLabel(p.q)+(p.height?' · '+p.height+'p':'')],['speed','speed',p.speed+'×'],['settings','light','Brightness'],['settings','sound','Volume'],...(p.sources.length>1?[['sources','sync','Source']]:[])].map(([a,i,t])=>`<button data-act="${a}">${ic(i)}${t}</button>`).join('');
}
function showControls(){
 clearTimeout(hideTimer);$('osd').classList.remove('hide');
 if(playing&&playing.status==='playing'&&!sheet)hideTimer=setTimeout(()=>$('osd').classList.add('hide'),3700);
}
function closePlayer(){
 if(!playing)return;
 playing=null;clearTimeout(hideTimer);send('close');closeSheet();
 $('watch').hidden=true;$('shell').hidden=false;document.documentElement.classList.remove('watching');
 if(tab==='home'||tab==='saved')render();
 scrollTo(0,previousScroll);
 if(awaitRefresh){awaitRefresh=false;load()}
}
function size(){
 if(!playing)return;
 const wide=innerWidth>innerHeight;
 $('watch').classList.toggle('full',playing.full||wide);
 $('expand').innerHTML=ic(playing.full||wide?'shrink':'full');
 send('size',$('screen').getBoundingClientRect().height/innerHeight);
}
function fullscreen(){
 if(!playing)return;
 if(innerWidth>innerHeight&&!playing.full){send('portrait');return}
 playing.full=!playing.full;send('full',playing.full);size();showControls();
}
function unavailable(code){
 const p=playing;
 if(!p||p.status==='error')return;
 if(p.src+1<p.sources.length){toast('Trying another source');playSource(p.src+1,true);return}
 p.status='error';$('problem').hidden=false;
 const msg=code===2001?'Check your connection or try another channel.':code===2004?'The broadcaster may restrict this stream in your region.':'The stream may be offline, restricted or unsupported.';
 $('problem').innerHTML=`<h2>Channel unavailable</h2><p>${msg}</p><div class="controls"><button class="secondary" data-act="back">Back</button><button class="secondary" data-act="retry">Retry</button><button data-act="${p.queue.length>1?'next':'switch'}" class="primary">${p.queue.length>1?'Next channel':'Browse'}</button></div>`;
 $('stat').textContent='Source '+(p.src+1)+' · Player code '+code;
}
function nativeEvent(name,d){
 if(name==='directory'){
  if(d.ok){lastUpdate=Number(d.time);if(playing)awaitRefresh=true;else load()}
  if(d.manual)toast(d.ok?'Channel list refreshed':'Refresh failed · using saved guide');
  return;
 }
 if(name==='resume'){
  if(playing&&!premium()&&(playing.q==='best'||Number(playing.q)>720))setQuality('auto',true);
  if(playing)size();return;
 }
 const p=playing;
 if(!p||d.token!==p.token||name!=='state'||p.status==='error')return;
 if(d.status==='error'){unavailable(d.code);return}
 const changed=p.status!==d.status,quality=p.height!==d.height||p.speed!==d.speed;
 p.status=d.status;p.heights=d.heights;p.height=d.height;p.speed=Math.round(d.speed*100)/100;
 if(d.status==='playing'&&!p.recorded){
   p.recorded=true;
   if(prefs.history){recent=[p.c.id,...recent.filter(k=>k!==p.c.id)].slice(0,40);write('recent',recent)}
 }
 if(changed){$('toggle').innerHTML=p.status==='loading'?'<i class="spin"></i>':ic(p.status==='paused'?'play':'pause');showControls()}
 if(quality)updateQuick();
 $('pdetail').textContent=(d.status==='loading'?'Buffering…':d.status==='paused'?'Paused':d.height?d.height+'p':'Playing')+(p.speed!==1?' · '+p.speed+'×':'');
 $('stat').textContent=(d.bytes/1048576).toFixed(1)+' MB received · '+(d.buffer/1000).toFixed(1)+' s buffered · Source '+(p.src+1)+' of '+p.sources.length+(p.heights.length===1?' · Single resolution':'');
}
function goBack(){
 if(sheet){closeSheet();return}
 if(playing){if(playing.full)fullscreen();else closePlayer();return}
 if(tab!=='home'||topic!=='For you')navigate('home');else send('exit')
}
document.addEventListener('click',e=>{
 if(e.target===$('shade')){closeSheet();return}
 const b=e.target.closest('[data-act]');
 if(!b)return;
 const {act:a,v,q}=b.dataset;
 switch(a){
 case 'home':case 'saved':case 'recent':case 'plus':case 'live':case 'search':navigate(a);break;
 case 'topic':{
   const left=b.parentNode.scrollLeft;topic=v;render();document.querySelector('.chips').scrollLeft=left;
   break;
 }
 case 'all':if(v==='Recent')navigate('recent');else navigate('live',v==='India'?'All':v,v==='India'?'IN':'');break;
 case 'hero':heroTo(+v);break;
 case 'more':more();break;
 case 'save':save(v);break;
 case 'savecurrent':save(playing.c.id);break;
 case 'clear':dialog('clear','Clear history?','<p>Remove all recently watched channels from this device?</p><button data-act="clearok" class="primary wide">Clear history</button>');break;
 case 'clearok':recent=[];write('recent',[]);closeSheet();render();break;
 case 'plan':selected=+v;render();break;
 case 'checkout':checkout();break;
 case 'activate':
  pass={plan:selected,until:Date.now()+plans[selected][2]*86400000};write('pass',pass);
  prefs.quality='best';persist();closeSheet();render();toast('Test pass active · ₹0 charged');break;
 case 'cancel':pass=null;write('pass',null);prefs.quality='auto';persist();render();toast('Free plan restored');break;
 case 'data':dataSheet();break;
 case 'saver':setQuality(defaultQuality()==='saver'?'auto':'saver',true);render();break;
 case 'retrylist':load();break;
 case 'prefs':preferences();break;
 case 'pref':
  prefs[v]=!prefs[v];persist();
  if(v==='http'){load();closeSheet();toast('Updating channels…')}
  else{preferences();if(v==='images')render()}
  break;
 case 'project':send('project');break;
 case 'refresh':closeSheet();toast('Refreshing channels…');send('refresh',null,{manual:true});break;
 case 'play':{
  const queue=q==='hero'?unique([...heroes,...ranked.filter(c=>c.country==='IN')]):q==='queue'?playing.queue:q==='switch'?playing.filtered:q==='list'?matches:queues[+q];
  openChannel(lookup.get(v),queue);break;
 }
 case 'next':zap(1);break;
 case 'prev':zap(-1);break;
 case 'toggle':showControls();send('toggle');break;
 case 'edge':closeSheet();send('live');toast('Returning to live');break;
 case 'retry':playSource(0,false);break;
 case 'speed':speedSheet();break;
 case 'setspeed':playing.speed=+v;send('speed',+v);updateQuick();closeSheet();toast(v+'× playback');break;
 case 'settings':controlsSheet();break;
 case 'quality':qualities();break;
 case 'setquality':setQuality(v,!playing);break;
 case 'switch':switcher();break;
 case 'sources':dialog('sources','Stream source',playing.sources.map((s,i)=>opt('source',i,'Source '+(i+1),(s.h?s.h+'p · ':'')+(s.u.startsWith('https')?'HTTPS':'HTTP'),playing.src===i)).join(''));break;
 case 'source':closeSheet();playSource(+v,true);break;
 case 'fullscreen':fullscreen();break;
 case 'back':goBack();break;
 case 'dismiss':closeSheet();break;
 }
});
document.addEventListener('input',e=>{
 const el=e.target;
 if(el.id==='query'){query=el.value;search()}
 if(el.id==='switchQuery')filterSwitch(el.value);
 if(el.id==='light'||el.id==='volume'){if(el.id==='light')playing.light=+el.value;send(el.id,+el.value)}
});
document.addEventListener('change',e=>{
 if(e.target.id==='filter'||e.target.id==='region'){filter=$('filter').value;region=$('region').value;search()}
});
document.addEventListener('pointerdown',e=>{
 if(e.target.closest('button')||sheet)return;
 const hero=e.target.closest('.hero');
 if(!hero&&!e.target.closest('#screen'))return;
 gesture={x:e.clientX,y:e.clientY,banner:!!hero,start:null,vertical:false};
});
document.addEventListener('pointermove',e=>{
 if(!gesture||gesture.banner||!playing||sheet)return;
 const dx=e.clientX-gesture.x,dy=gesture.y-e.clientY;
 if(Math.abs(dy)<12&&!gesture.vertical||Math.abs(dx)>Math.abs(dy))return;
 const left=gesture.x<innerWidth/2;
 gesture.vertical=true;
 if(gesture.start===null)gesture.start=left?(playing.light??(hasNative?Freeify.light():50)):(hasNative?Freeify.volume():75);
 const value=Math.max(left?3:0,Math.min(100,Math.round(gesture.start+dy/$('screen').clientHeight*115)));
 if(left)playing.light=value;
 send(left?'light':'volume',value);toast((left?'Brightness ':'Volume ')+value+'%');
});
document.addEventListener('pointercancel',()=>gesture=null);
document.addEventListener('pointerup',e=>{
 const g=gesture;gesture=null;if(!g||g.vertical||sheet)return;
 const dx=e.clientX-g.x,dy=e.clientY-g.y;
 if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.3){const d=dx<0?1:-1;if(g.banner)heroTo(heroN+d);else if(playing)zap(d)}
 else if(!g.banner&&playing){if($('osd').classList.contains('hide'))showControls();else $('osd').classList.add('hide')}
});
window.addEventListener('resize',size);
window.addEventListener('keydown',e=>{
 if(e.key==='Escape'){goBack();return}
 if(!playing||sheet)return;
 if(e.key==='ArrowRight')zap(1);
 if(e.key==='ArrowLeft')zap(-1);
 if(e.key===' '){e.preventDefault();send('toggle');showControls()}
});
setInterval(()=>{
 if(!premium()&&(prefs.quality==='best'||playing&&(playing.q==='best'||Number(playing.q)>720))){setQuality('auto',true);if(!playing)render()}
},30000);
for(const [k,v] of Object.entries({pback:'back',psave:'save',prev:'prev',next:'next',gear:'settings',expand:'full'}))$(k).innerHTML=ic(v);
bar();load();send('refresh',null,{manual:false});

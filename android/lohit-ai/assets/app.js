(()=>{
'use strict';
const $=id=>document.getElementById(id),uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const esc=s=>String(s??'').replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]));
const paths={
chat:'M20 14a4 4 0 0 1-4 4H9l-5 3V7a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4Z M8.5 9h7m-7 4h4',
studio:'M4 10h16v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2ZM3 6l16-3 1 4-16 3Z M7 5.3l3 3.2m3-4.3 3 3.2m-6 6 4 1.8-4 1.8z',
memory:'M5 5a2 2 0 0 1 2-2h12v18H7a2 2 0 0 1-2-2ZM5 17h14M9 3v14m3-10h4',
settings:'M4 7h5m4 0h7M4 17h9m4 0h3M9 7a2 2 0 1 0 4 0a2 2 0 1 0-4 0M13 17a2 2 0 1 0 4 0a2 2 0 1 0-4 0',
history:'M3 11a9 9 0 1 1 1.8 6.4M3 5v6h5m4-4v5l3 2',
new:'M12 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6M11 13l1-4 7-7 3 3-7 7-4 1Z',
image:'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM3 17l5-5 4 4 4-5 5 6M12 7.5a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0',
video:'M5 5h9a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM16 10l5-3v10l-5-3Z',
math:'M4 7h6m-3-3v6m8-3h5M5 15l5 5m0-5-5 5m10-4h5m-5 3h5',
mic:'M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0ZM5 11v1a7 7 0 0 0 14 0v-1m-7 8v3',
arrow:'M12 20V4m-7 7 7-7 7 7',down:'M5 9l7 7 7-7',next:'M9 5l7 7-7 7',
copy:'M9 9h11v12H9zM15 5V3H4v12h1',read:'M3 9h4l5-4v14l-5-4H3Zm13-1q3 4 0 8m3-11q6 7 0 14',
plus:'M5 12h14M12 5v14',check:'M4 12l5 5L20 6',close:'M6 6l12 12M6 18 18 6',
remove:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15m-8 4v7m4-7v7',
cloud:'M6 18a5 5 0 0 1-1-9.9 7 7 0 0 1 13.3 1.2A4.5 4.5 0 0 1 18 18Z',
phone:'M7 2h10a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1Zm4 17h2',
save:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',stop:'M6 6h12v12H6z',
star:'M10 3c0 6-3 9-8 9 5 0 8 3 8 9 0-6 3-9 8-9-5 0-8-3-8-9ZM19 2v6m-3-3h6',
note:'M5 3h14v12l-6 6H5zm8 18v-6h6M9 9h6m-3-3v6'};
const ic=(n,s=20,c='currentColor')=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="${n==='stop'?c:'none'}" stroke="${c}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="${paths[n]}"/></svg>`;
const mark=(w=29)=>`<svg width="${w}" height="${w}" viewBox="0 0 32 32"><path fill="#b69cff" d="M14 1Q15 14 28 16Q15 17 14 31Q12 18 0 16Q12 14 14 1Z"/><path fill="#8cddff" d="M14 1Q15 14 28 16Q12 14 14 31Q12 18 0 16Q16 17 14 1Z"/><path fill="#f2eaff" d="M26 0Q27 5 32 6Q27 7 26 12Q25 7 20 6Q25 5 26 0Z"/></svg>`;
const b=(a,t,c='btn',i='')=>`<button data-a="${a}" class="${c}">${i?ic(i,18):''}${t}</button>`;
const ib=(a,n,t)=>`<button data-a="${a}" class="icon" aria-label="${t}">${ic(n)}</button>`;
const info=(i,t,s,a,r='')=>b(a,ic(i,21,'#bdadff')+'<div class="grow"><b>'+esc(t)+'</b><small>'+esc(s)+'</small></div>'+(r||ic('next',16)),'info');
const load=(k,f)=>{try{return JSON.parse(localStorage.getItem(k))??f}catch(_){return f}};
const post=(op,d={})=>window.Lohit.post(op,JSON.stringify(d));
let chats=load('chats',[]),notes=load('notes',[]),jobs=load('jobs',[]),cfg=load('prefs',{model:'small',lang:'en-IN',memory:false,voice:false});
let draft=load('studio',{kind:'video',prompt:'',mode:'Text to video',first:'',last:'',refs:'',ratio:'16:9',seconds:5,size:'1K',scenes:['','']});
let tab='chat',thread=null,waiting=null,state={},timer,confirmFn,edit,upgrade=0,saving=false;
function save(){try{for(const [k,v] of Object.entries({chats,notes,jobs,prefs:cfg,studio:draft}))localStorage.setItem(k,JSON.stringify(v))}catch(_){notify('Storage full. Clear old conversations.')}}
function notify(s){$('toast').textContent=s;$('toast').className='show';clearTimeout(timer);timer=setTimeout(()=>$('toast').className='',3500)}
function close(){$('shade').hidden=true;$('sheet').innerHTML=''}
function modal(t,s){$('sheet').innerHTML='<div class="row"><h2>'+esc(t)+'</h2>'+ib('close','close','Close')+'</div><div class="stack">'+s+'</div>';$('sheet').scrollTop=0;$('shade').hidden=false}
function confirm(t,s,label,fn){confirmFn=fn;modal(t,'<p>'+esc(s)+'</p>'+b('yes',label,'primary')+b('close','Cancel','wide'))}
function orb(){
 const el=$('orb');el.width=720;el.height=592;const c=el.getContext('2d');if(!c)return;
 c.scale(2,2);c.translate(180,144);c.globalCompositeOperation='lighter';
 let seed=38;const rand=()=>{seed=seed*16807%2147483647;return seed/2147483647};
 for(const [x,y,col] of [[-39,-28,'#483afa50'],[28,23,'#365bef49'],[44,-20,'#b747f330']]){
 let g=c.createRadialGradient(x,y,0,x,y,110);g.addColorStop(0,col);g.addColorStop(1,'transparent');c.fillStyle=g;c.fillRect(x-110,y-110,220,220)}
 c.rotate(-.33);const g=c.createLinearGradient(-65,-64,51,94);
 ['#82edff','#657eff','#a576ff','#e581ff','#6883ff','#6cfff4'].forEach((v,i)=>g.addColorStop(i/5,v));
 function pt(t,u){let a=t+.53*Math.cos(2*t+u*1.5),r=66+14*Math.sin(t*3+u*2.9)+8*Math.cos(t*2-u*4)+13*Math.cos(u*3.9),z=27*Math.sin(2*t-.4+1.4*u)+10*Math.cos(3*t-u);return [r*Math.cos(a)+z*.45+u*14,r*Math.sin(t)+z*.7+u*13]}
 c.strokeStyle=g;
 for(let i=0;i<106;i++){c.beginPath();for(let k=0;k<=240;k++)c.lineTo(...pt(k*Math.PI/120,i/52.5-1));c.lineWidth=i%13?.5:1.1;c.globalAlpha=i%13?.12+.09*Math.sin(i*.67):.52;c.stroke()}
 for(let i=0;i<10000;i++){const [x,y]=pt(rand()*6.283,rand()*2-1),j=i%6?2:16;c.globalAlpha=rand()**2*.85;c.fillStyle=i%5?g:'#ffeaff';let w=.3+rand()**3*1.5;c.fillRect(x+(rand()-.5)*j,y+(rand()-.5)*j,w,w)}
 for(let i=0;i<145;i++){const t=rand()*6.28,r=95+45*rand();c.fillStyle='#b6bbff';c.globalAlpha=rand()**2*.8;c.fillRect(r*Math.cos(t),r*Math.sin(t),1.3,1.3)}
}
function classify(t){
 let a=W.bias.slice(),n=new Map(),sum=0;
 for(let i=0;i<t.length;i++)for(let k=2;k<=4&&i+k<=t.length;k++){let key=t.slice(i,i+k);if(Object.prototype.hasOwnProperty.call(W.terms,key))n.set(key,(n.get(key)||0)+1)}
 n.forEach((v,k)=>sum+=(v*W.terms[k][0])**2);
 n.forEach((v,k)=>{const w=W.terms[k];a.forEach((_,i)=>a[i]+=v*w[0]*w[i+1]/Math.sqrt(sum))});
 const m=Math.max(...a);return 1/a.reduce((s,v)=>s+Math.exp(v-m),0)>.36?W.names[a.indexOf(m)]:'chat';
}
function calc(t){
 let s=t.replace(/^(what is|calculate|solve)\s*/,'').replace(/\?$/,'').replace(/(\d+\.?\d*)\s*(?:percent|%|శాతం)\s*(?:of)?\s*(\d+\.?\d*)/g,'($1/100)*$2').replace(/plus/g,'+').replace(/minus|−/g,'-').replace(/times|[x×]/g,'*').replace(/÷|divided by/g,'/').replace(/\s/g,'');
 if(s.length>120||!/^[0-9()+*/.^%-]+$/.test(s)||!/[+*/^%-]/.test(s))return;
 let i=0;
 function expr(){let v=mul();while(s[i]=='+'||s[i]=='-'){let op=s[i++],w=mul();v=op=='+'?v+w:v-w}return v}
 function mul(){let v=pow();while(s[i]=='*'||s[i]=='/'){let op=s[i++],w=pow();v=op=='*'?v*w:v/w}return v}
 function pow(){if(s[i]=='-'){i++;return -pow()}let v;if(s[i]=='('){i++;v=expr();if(s[i++]!=')')throw Error()}else{const m=s.slice(i).match(/^(?:\d+\.?\d*|\.\d+)/)[0];v=Number(m);i+=m.length}if(s[i]=='%'){i++;v/=100}if(s[i]=='^'){i++;v=v**pow()}return v}
 try{const x=expr();if(i===s.length)return Number.isFinite(x)?String(+x.toPrecision(12)):'Undefined'}catch(_){}
}
const tabs={chat:'Chat',studio:'Studio',memory:'Memory',settings:'Settings'},models={small:'On device',big:'Qwen3 1.7B',cloud:'Agnes Flash'};
function tools(){
 $('tools').innerHTML=b('models','<i class="dot '+(cfg.model==='cloud'?'online':'')+'"></i>'+models[cfg.model]+ic('down',14),'pill')+'<div class="grow"></div>'+b('lang',cfg.lang==='en-IN'?'EN':'తె','lang')+ib('mic:ask','mic','Dictate message')+b(waiting?'stop':'send',ic(waiting?'stop':'arrow',23),'send')
}
function render(keep=false){
 let y=$('main').scrollTop;
 $('composer').hidden=tab!=='chat';$('main').className=tab;
 $('head').innerHTML=tab==='chat'?'<div class="title">'+mark()+'Lohit AI</div><div class="group">'+ib('history','history','History')+ib('new','new','New chat')+'</div>':'<h1>'+tabs[tab]+'</h1>'+(tab==='studio'?'<div class="group">'+b('connect',state.key?'Key saved':'Add key','pill')+ib('jobs','history','Generations')+'</div>':tab==='memory'?ib('note','plus','Add note'):'');
 $('nav').innerHTML=Object.keys(tabs).map(k=>b('tab:'+k,ic(k,22)+tabs[k],tab===k?'on':'')).join('');
 if(tab==='chat')chat();else{if(tab==='studio')studio();if(tab==='settings')settings();if(tab==='memory')memory();$('main').scrollTop=keep?y:0}
}
function go(t){close();tab=t;render()}
function chat(){
 tools();const qs=[['kind:video','video','Make a video','#b59fff'],['kind:image','image','Create an image','#ffa9d6'],['math','math','Solve a problem','#86cffe'],['note','note','Save a note','#75e5c8']];
 if(!thread){$('main').innerHTML='<div class="home"><div class="hero"><canvas id="orb"></canvas><h1>Hi, <span>Lohit</span></h1><p>What would you like to do?</p></div><div class="quick">'+qs.map(([a,i,t,c])=>b(a,ic(i,21,c)+t,'')).join('')+'</div></div>';orb();return}
 $('main').innerHTML='<div class="messages">'+thread.m.map((m,i)=>m.role==='user'?`<div class="user">${esc(m.content)}</div>`:`<div><div class="by">${mark(18)}Lohit AI · ${m.local?'On device':models[thread.model]}</div><div class="words">${esc(m.content).replace(/\*\*([^*\n]+)\*\*/g,'<b>$1</b>')}</div>${m.action?b('act:'+i,esc(m.action.label)):''}<div class="actions">${ib('copy:'+i,'copy','Copy')}${ib('read:'+i,'read','Read aloud')}${ib('keep:'+i,'note','Save reply')}</div></div>`).join('')+(waiting?'<div class="words" id="busy"></div>':'')+'</div>';
 if(waiting)$('busy').textContent=waiting.text||'Thinking…';bottom()
}
function bottom(){$('main').scrollTop=$('main').scrollHeight}
function say(s){post('read',{text:s,lang:/[\u0c00-\u0c7f]/.test(s)?'te-IN':cfg.lang})}
function finish(s,local=false,action=null){
 waiting=null;thread.m.push({role:'assistant',content:s||'No reply. Try a shorter message.',local,action});save();
 if(tab==='chat'){chat();if(cfg.voice&&s&&!document.hidden)say(s)}
}
function send(){
 if(waiting)return;let text=$('ask').value.trim();if(!text)return $('ask').focus();
 if(cfg.model==='cloud'&&!state.key)return connect();
 if(!thread){thread={id:uid(),model:cfg.model,m:[]};chats.unshift(thread)}
 $('ask').value='';resize();thread.m.push({role:'user',content:text});save();
 let t=text.toLowerCase(),type=classify(t),v=calc(t),te=/[\u0C00-\u0C7F]/.test(t);
 if(v!=null)return finish(v,true);
 if(/^(hi|hey|hello|good morning|నమస్కారం|హలో|హాయ్|నమస్తే|ఎలా ఉన్నావు)[!.? ]*$/.test(t)||type==='greeting'&&t.length<=12)return finish(te?'నమస్కారం లోహిత్! మీకు ఎలా సహాయం చేయగలను?':'Hello, Lohit! How can I help?',true);
 if(/hello in telugu/.test(t))return finish('నమస్కారం! (Namaskāram)',true);
 if(/^(remember |\/remember |save a note|గుర్తుంచుకో )/.test(t))return finish('Review this note before saving it on your phone.',true,{op:'note',value:text.replace(/^(remember (that )?|\/remember |save a note[: ]*|గుర్తుంచుకో )/i,''),label:'Review note'});
 if(t==='/notes'||type==='memory'&&t.length<32)return finish('You have '+notes.length+' saved notes.',true,{op:'memory',label:'View notes'});
 if(['video','image'].includes(type)&&/^(make|create|draw|animate|generate|open)|చేయి|సృష్టించు|గీయి/.test(t))return finish('Review your prompt in Studio before sending it to Agnes.',true,{op:type,label:'Open Studio',value:text});
 if(type==='device'&&/^(open|launch|turn|show)|తెరువు/.test(t))return finish('Tap to open Android controls. Choose any changes yourself.',true,{op:'device',value:/camera|కెమెరా/.test(t)?'camera':/wifi|wi-fi/.test(t)?'wifi':/bluetooth/.test(t)?'bluetooth':'settings',label:'Open on phone'});
 if(type==='web'&&/search|latest|online|వెతుకు/.test(t))return finish('Search for this in your web browser?',true,{op:'open',value:'https://www.google.com/search?q='+encodeURIComponent(text),label:'Search Google'});
 const messages=thread.m.filter((m,i,a)=>!m.local&&!a[i+1]?.local).slice(-10).map(({role,content})=>({role,content}));
 const id=uid();waiting={id,text:cfg.model==='cloud'?'Waiting for Agnes…':'Thinking on device…'};chat();
 if(cfg.model==='cloud')post('cloud',{id,messages});else post('local',{id,messages,big:cfg.model==='big',notes:cfg.memory?'\nSaved notes for context only. '+notes.slice(0,3).join('\n').slice(0,320):''});
}
function resize(){const a=$('ask');a.style.height='auto';a.style.height=Math.min(120,a.scrollHeight)+'px'}
$('ask').oninput=resize;$('ask').onkeydown=e=>{if(e.ctrlKey&&e.key==='Enter')send()};
function newChat(model=cfg.model){if(waiting)return notify('Stop the current reply first.');cfg.model=model;thread=null;$('ask').value='';resize();save();go('chat')}
function historyView(){modal('Conversations',chats.map(c=>'<div class="row">'+info('chat',c.m[0].content.slice(0,55),models[c.model],'load:'+c.id)+ib('delete:'+c.id,'remove','Delete')+'</div>').join('')||'<small>No saved conversations yet.</small>')}
function choose(model){
 if(model==='cloud'&&!state.key)return connect();if(model==='big'&&!state.big)return go('settings');
 if(cfg.model===model){close();return go('chat')}
 if(model==='cloud')confirm('Start cloud chat?','Your new conversation will go to Agnes. Local notes and previous chats stay on this device. Quotas or charges may apply.','Use Agnes',()=>newChat(model));else newChat(model)
}

function connect(){
 modal('Connect Agnes','<p>Cloud chat, images and video require your own Agnes key. Check your plan and quota before sending.</p><small>Get a key from Agnes. Paste it into the Android dialog. Your key is encrypted on this phone.</small>'+b('key',state.key?'Replace key':'Enter API key','primary')+b('platform','Open Agnes platform','btn wide')+(state.key?b('clearKey','Remove key','danger wide'):''))
}
function memory(){
 $('main').innerHTML='<div class="stack"><div class="panel">'+info('memory','Use notes in offline chat','Up to 320 characters from your three latest notes. Never added to cloud requests.','toggle:memory',cfg.memory?'On':'Off')+'</div><div class="row"><h2>Notes · '+notes.length+'</h2>'+b('note','New note','link','plus')+'</div>'+notes.map((n,i)=>'<div class="panel"><div class="words">'+esc(n)+'</div><div class="actions">'+ib('note:'+i,'new','Edit note')+ib('del:'+i,'remove','Remove note')+'</div></div>').join('')+(!notes.length?'<p class="sub">Save a study topic, a creative idea or a reply. Your notes stay on this device.</p>':'')+'</div>'
}
function note(i,s=''){edit=i;modal(i==null?'Save a note':'Edit note','<textarea rows="5" id="note" placeholder="What should I remember?" maxlength="5000">'+esc(i==null?s:notes[i])+'</textarea><small>Avoid storing passwords or private credentials.</small>'+b('saveNote','Save on device','primary'));$('note').focus()}
function settings(){
 $('main').innerHTML=`<div class="stack"><div class="section">Models</div><div class="panel">${info('phone','Qwen3 0.6B',state.small?'Ready on this device':'Included · 397 MB unpacked on first chat','choose:small',cfg.model==='small'?'Active':'Use')}
 ${info('phone','Qwen3 1.7B',state.loading?'Downloading · keep the app open':state.big?'Installed · 1.11 GB':'Optional · needs more memory',state.loading?'cancel':state.big?'choose:big':'upgrade',state.loading?'Cancel':state.big?(cfg.model==='big'?'Active':'Use'):'1.11 GB')}
 ${state.loading?'<small id="up">'+upgrade+'%</small>':state.big?b('uninstall','Remove larger model','danger wide'):''}
 ${info('cloud','Agnes AI',state.key?'Key saved · checked on first use':'Cloud chat, images and video','connect',state.key?'Manage':'Add key')}</div>
 <div class="section">Voice</div><div class="panel">${info('mic','Speech language',cfg.lang==='te-IN'?'తెలుగు · India':'English · India','lang')}${info('read','Read replies aloud','Uses your Android speech service','toggle:voice',cfg.voice?'On':'Off')}</div>
 <div class="section">Your data</div><div class="panel">${info('memory','Memory',notes.length+' local notes','tab:memory')}${info('remove','Clear conversations','Delete local chat history','clear','Clear')}${info('studio','Clear Studio','Remove drafts and result links','clearStudio','Clear')}</div>
 <small>Chats, notes and drafts use private app storage. Android voice services may use a network. Small models make mistakes, particularly in Telugu. Check important answers.</small><b>Lohit AI · 1.0</b><small>Qwen3 · llama.cpp · Agnes AI</small></div>`
}
const field=(k,t,opts)=>`<label>${t}<select data-field="${k}">${opts.map(o=>`<option value="${o}" ${String(o)===String(draft[k])?'selected':''}>${o}${k==='seconds'?' seconds':''}</option>`).join('')}</select></label>`;
const urlField=(k,t)=>`<label>${t}<input type="url" data-field="${k}" placeholder="Public HTTPS image link" value="${esc(draft[k])}"></label>`;
function studio(){
 const kind=draft.kind,photo=kind==='image',story=kind==='story';
 const body=story?draft.scenes.map((s,i)=>`<div class="row">Scene ${i+1}${draft.scenes.length>2?ib('sceneDel:'+i,'remove','Remove scene'):''}</div><textarea data-scene="${i}" rows="3" maxlength="1800" placeholder="Describe this shot">${esc(s)}</textarea>`).join('')+(draft.scenes.length<5?b('sceneAdd','Add scene','link wide','plus'):''):
 `<textarea id="prompt" data-field="prompt" rows="4" maxlength="1800" placeholder="Describe the subject, lighting and ${photo?'composition':'camera movement'}…">${esc(draft.prompt)}</textarea><div class="row"><small id="count">${draft.prompt.length} / 1800</small>${ib('mic:prompt','mic','Dictate prompt')}</div>`;
 let more=story?'':photo?urlField('ref','Reference image · optional'):field('mode','Source',['Text to video','First or last frame','Reference images']);
 if(!photo&&!story){
  if(draft.mode==='First or last frame')more+=urlField('first','First frame')+urlField('last','Last frame');
  if(draft.mode==='Reference images')more+='<label>Up to five image links<textarea rows="3" data-field="refs" placeholder="One public HTTPS link per line">'+esc(draft.refs)+'</textarea></label>';
 }
 $('main').innerHTML=`<div class="stack"><div class="segment">${['video','image','story'].map(k=>b('kind:'+k,k[0].toUpperCase()+k.slice(1),k===kind?'on':'',k==='story'?'studio':k)).join('')}</div>
 <div class="inspire panel"><div class="art"><h3>${photo?'Create a still':story?'Build a sequence':'Direct a clip'}</h3>${b('example','Try a prompt','','star')}</div>${body}</div>
 ${more}<div class="fields">${field('ratio','Aspect ratio',['16:9','9:16','1:1','21:9','4:3','3:4'])}${photo?field('size','Resolution',['1K','2K','3K','4K']):field('seconds',story?'Per scene':'Duration',[4,5,6,7,8,9,10,11,12])}</div>
 <small>Agnes ${photo?'Image':'Video'} 2.5 Flash · ${photo?'':'720p · '}Online<br>${story?'Each scene is a separate request. ':''}Prompts and image links are sent to Agnes. Charges or quotas may apply.</small>
 ${b('generate',state.key?(story?'Generate '+draft.scenes.length+' clips':'Generate '+kind):'Connect Agnes','primary','star')}<div class="stack jobs" id="recent"></div></div>`;drawJobs()
}
function generate(){
 if(!state.key)return connect();
 const photo=draft.kind==='image',story=draft.kind==='story',texts=story?draft.scenes:[draft.prompt];
 if(texts.some(t=>!t.trim()))return notify('Write a prompt for each shot.');
 let first='',last='',refs=[];
 if(photo)first=(draft.ref||'').trim();
 if(!story&&!photo&&draft.mode==='First or last frame'){first=draft.first.trim();last=draft.last.trim();if(!first&&!last)return notify('Provide at least one frame link.')}
 if(!story&&!photo&&draft.mode==='Reference images'){refs=draft.refs.split(/\n/).map(x=>x.trim()).filter(Boolean);if(!refs.length||refs.length>5)return notify('Provide one to five links.')}
 if([first,last,...refs].some(v=>v&&!/^https:\/\/[^\s]+$/i.test(v)))return notify('Use public HTTPS links.');
 confirm('Generate with Agnes?',`Send ${texts.length} ${photo?'image':'video'} request(s) and selected links. ${photo?draft.size:texts.length*Number(draft.seconds)+' seconds at 720p'}. Check your plan first. This may consume credits.`,'Generate',()=>{
  let group=story?uid():'';
  const items=texts.map((text,i)=>({text,group,number:i+1,total:texts.length,image:photo,id:uid(),time:Date.now(),ratio:draft.ratio,seconds:Number(draft.seconds),size:draft.size}));
  jobs=[...items,...jobs];save();items.forEach(j=>post(photo?'image':'video',{...j,first,last,refs}));drawJobs();allJobs()
 })
}
function jobMarkup(j){
 const matches=j.group?jobs.filter(x=>x.group===j.group):[];
 return `<div class="panel"><div class="row"><b>${j.group?'Scene '+j.number:j.image?'Image':'Video'} · ${j.ratio}</b>${ib('removeJob:'+j.id,'remove','Remove result')}</div><p>${esc(j.text.slice(0,130))}</p>
 <small>${j.error?esc(j.error):j.url?'Ready · save before the link expires':j.paused?'Checks paused':j.videoId?'In progress · '+(j.progress||0)+'%':'Submitting…'}</small>
 <div class="group">${j.url?b('open:'+j.id,'Open')+b('export:'+j.id,'Save','btn','save')+(j.image?b('animate:'+j.id,'Animate'):''):j.videoId&&!j.error?b('pause:'+j.id,j.paused?'Check status':'Pause checks','link'):''}${b('reuse:'+j.id,'Reuse','link')}</div>
 ${j.number===1&&matches.length===j.total&&matches.every(x=>x.url)?b('join:'+j.id,'Join & save clips','primary'):''}</div>`
}
function drawJobs(){if($('recent'))$('recent').innerHTML=jobs.length?'<h3>Recent generations</h3>'+jobs.slice(0,5).map(jobMarkup).join(''):'';if($('all'))$('all').innerHTML=jobs.map(jobMarkup).join('')||'<small>No generations yet.</small>'}
function allJobs(){modal('Generations','<div class="stack jobs" id="all"></div>');drawJobs()}
for(let j of jobs){j.checking=false;if(!j.url&&!j.videoId&&!j.error)j.error='Interrupted. Check your account before resubmitting.'}
function poll(){if(!state.key||document.hidden)return;for(let j of jobs)if(j.videoId&&!j.url&&!j.error&&!j.checking&&!j.paused){if(Date.now()-j.time>1200000){j.paused=true;drawJobs();continue}j.checking=true;post('poll',{id:j.id,videoId:j.videoId})}}
setInterval(poll,3000);
function download(urls,image){if(saving)return notify('Already saving.');saving=true;post('save',{id:'save',urls,image});notify('Saving to gallery…')}
window.receive=({id,v})=>{
 if(id==='state'){
  const changed=JSON.stringify(state)!==JSON.stringify(v);state=v;
  if(cfg.model==='big'&&!state.big||cfg.model==='cloud'&&!state.key){cfg.model='small';thread=null;waiting=null;save();render()}
  else if(changed&&['settings','studio'].includes(tab))render(true);return
 }
 if(id==='install'){if(v.error)return notify(v.error);upgrade=v.percent;if($('up'))$('up').textContent=upgrade+'%';return}
 if(id==='save'){saving=false;return notify(v.error||'Saved to gallery')}
 if(v.dictated){const a=$(id);if(a){a.value=(a.value+' '+v.dictated).trim().slice(0,a.maxLength);a.dispatchEvent(new Event('input',{bubbles:true}));a.focus()}return}
 if(waiting&&waiting.id===id){
  if(v.error)return finish(v.error,true);
  if(v.text!==undefined)return finish(v.text+(v.cut?'\n\n[Reply limit reached]':''));
  waiting.text=v.percent!=null?'Preparing offline model · '+v.percent+'%':v.partial||'Thinking on device…';
  if($('busy')){const el=$('main'),near=el.scrollHeight-el.scrollTop-el.clientHeight<90;$('busy').textContent=waiting.text;if(near)bottom()}return
 }
 let j=jobs.find(x=>x.id===id);
 if(!j){if(v.error)notify(v.error);return}
 j.checking=false;
 if(v.error&&j.videoId&&!v.terminal){j.paused=true;notify(v.error)}else Object.assign(j,v);
 if(j.url)notify('Result ready in Studio');save();drawJobs()
};
$('main').oninput=e=>{
 const a=e.target,k=a.dataset.field;
 if(k){draft[k]=a.value;if(k==='prompt')$('count').textContent=a.value.length+' / 1800';save()}
 if(a.dataset.scene!=null){draft.scenes[+a.dataset.scene]=a.value;save()}
};
$('main').onchange=e=>{const k=e.target.dataset.field;if(k){draft[k]=e.target.value;save();if(k==='mode')studio()}};
window.goBack=()=>{if(!$('shade').hidden){close();return true}if(tab!=='chat'){go('chat');return true}if(thread&&!waiting){newChat();return true}return false};
document.onclick=ev=>{
 if(ev.target===$('shade'))return close();
 const btn=ev.target.closest('[data-a]');if(!btn)return;
 const [a,k]=btn.dataset.a.split(':'),j=jobs.find(x=>x.id===k),msg=thread?.m[k];
 switch(a){
 case 'close':return close();
 case 'yes':{const f=confirmFn;confirmFn=null;close();return f?.()}
 case 'tab':return go(k);
 case 'new':return newChat();
 case 'history':return historyView();
 case 'load':{
  if(waiting)return notify('Stop the current reply first.');
  const c=chats.find(x=>x.id===k);if(c.model==='cloud'&&!state.key)return connect();if(c.model==='big'&&!state.big)return notify('Install the larger model first.');
  thread=c;cfg.model=c.model;$('ask').value='';save();go('chat');resize();return
 }
 case 'delete':if(waiting)return notify('Stop the reply first.');return confirm('Delete chat?','This removes the chat from your device.','Delete',()=>{if(thread?.id===k)thread=null;chats=chats.filter(c=>c.id!==k);save();render();historyView()});
 case 'models':return modal('Chat model',info('phone','Qwen3 0.6B','Included · on device','choose:small')+info('phone','Qwen3 1.7B',state.big?'On device':'Optional 1.11 GB download','choose:big')+info('cloud','Agnes 2.5 Flash','Online · requires an API key','choose:cloud')+'<small>Switching models starts a new chat.</small>');
 case 'choose':return choose(k);
 case 'lang':return modal('Voice language',info('mic','English','India','language:en-IN')+info('mic','తెలుగు','Telugu · India','language:te-IN')+'<small>Android handles voice input and playback. Availability depends on installed languages and may require internet.</small>');
 case 'language':cfg.lang=k;save();close();render(true);return;
 case 'mic':return post('mic',{id:k,lang:cfg.lang});
 case 'copy':return post('copy',{text:msg.content});
 case 'read':return say(msg.content);
 case 'keep':return note(null,msg.content);
 case 'stop':if(waiting){post('stop');finish('Stopped.',true)}return;
 case 'send':return send();
 case 'math':return modal('Solve a problem',info('math','15% of 2400','Local calculator','fill:0')+info('math','(28 + 12) × 3','Local calculator','fill:1')+info('chat','Explain Ohm’s law','Ask the model','fill:2')+b('fill:3','Type my question','link wide'));
 case 'fill':close();$('ask').value=['15% of 2400','(28 + 12) × 3','Explain Ohm’s law with an example.',''][k];resize();$('ask').focus();return;
 case 'act':{
  const {op,value}=msg.action;if(op==='note')return note(null,value);if(op==='memory')return go('memory');
  if(['image','video'].includes(op)){draft.kind=op;draft.prompt=value.slice(0,1800);save();return go('studio')}
  if(['open','device'].includes(op))post(op,{text:value});return
 }
 case 'note':return note(k);
 case 'saveNote':{const s=$('note').value.trim();if(!s)return notify('Enter a note.');if(edit!=null)notes.splice(+edit,1);notes.unshift(s);save();close();if(tab==='memory')memory();return notify('Note saved on device')}
 case 'del':return confirm('Delete note?','This cannot be undone.','Delete',()=>{notes.splice(+k,1);save();memory()});
 case 'toggle':cfg[k]=!cfg[k];save();return render(true);
 case 'connect':return connect();
 case 'platform':return post('open',{text:'https://platform.agnes-ai.com'});
 case 'key':close();return post('key');
 case 'clearKey':if(waiting)return notify('Stop the reply first.');return confirm('Remove key?','Cloud features will require a key again.','Remove',()=>post('clearKey'));
 case 'upgrade':return confirm('Download 1.11 GB?','This larger Qwen3 model comes from Unsloth on Hugging Face. Use Wi-Fi and keep the app open.','Download',()=>post('install',{id:'install'}));
 case 'cancel':return post('cancel');
 case 'uninstall':if(waiting)return notify('Stop the reply first.');return confirm('Remove 1.7B model?','The included 0.6B model will remain.','Remove',()=>post('uninstall'));
 case 'clear':if(waiting)return notify('Stop the reply first.');return confirm('Delete conversations?','Saved notes are kept.','Clear chats',()=>{chats=[];thread=null;save();notify('Chats cleared')});
 case 'clearStudio':return confirm('Clear Studio?','Removes drafts and links. This does not cancel pending requests.','Clear',()=>{jobs=[];Object.assign(draft,{prompt:'',first:'',last:'',refs:'',ref:'',scenes:['','']});save();notify('Studio cleared')});
 case 'kind':draft.kind=k;save();return go('studio');
 case 'example':{
  const apply=()=>{if(draft.kind==='story')draft.scenes=['A small white rover crosses a purple salt flat at dusk. Wide tracking shot.','Close-up on the white rover wheels beside a purple pool.','The white rover stops by the pool under a rising moon. The camera lifts to reveal a bright galaxy.'];else draft.prompt='A slow aerial glide over layered violet mountains at dusk. A peach moon rises above a still lake, reflected in gentle ripples. Cinematic wide shot.';save();studio()};
  if(draft.kind==='story'?draft.scenes.some(Boolean):draft.prompt)return confirm('Use an example?','This replaces your draft.','Replace',apply);return apply()
 }
 case 'sceneAdd':draft.scenes.push('');save();return studio();
 case 'sceneDel':draft.scenes.splice(+k,1);save();return studio();
 case 'generate':return generate();
 case 'jobs':return allJobs();
 case 'pause':j.paused=!j.paused;j.time=Date.now();save();drawJobs();return poll();
 case 'open':return post('open',{text:j.url});
 case 'export':return download([j.url],j.image);
 case 'join':return download(jobs.filter(x=>x.group===j.group).sort((x,y)=>x.number-y.number).map(x=>x.url),false);
 case 'animate':Object.assign(draft,{kind:'video',mode:'First or last frame',first:j.url,last:'',prompt:'',ratio:j.ratio});save();return go('studio');
 case 'reuse':Object.assign(draft,{kind:j.image?'image':'video',mode:'Text to video',ref:'',prompt:j.text,ratio:j.ratio});save();return go('studio');
 case 'removeJob':return confirm('Remove entry?','This forgets the result link without cancelling any generation.','Remove',()=>{jobs=jobs.filter(x=>x.id!==k);save();drawJobs()});
 }
};
go('chat');post('state');
})();

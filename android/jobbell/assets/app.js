
'use strict';
const $=s=>document.querySelector(s), main=$('#main'), nav=$('#nav'), sheet=$('#sheet'), mask=$('#mask');
const native=window.Android;
const esc=s=>String(s??'').replace(/[&<>"']/g,t=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[t]));
const shortFmt=new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',timeZone:'UTC'}),longFmt=new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
const fdate=(s,long=false)=>s?(long?longFmt:shortFmt).format(new Date(s+'T00:00Z')):'Not listed';
const instant=(t,short=false)=>t?new Date(t).toLocaleString('en-IN',{timeZone:'Asia/Kolkata',day:'numeric',month:'short',...(short?{}:{hour:'numeric',minute:'2-digit'})}):'Not yet checked';
const add=(s,n)=>new Date(Date.parse(s)+86400000*n).toISOString().slice(0,10);
const days=s=>s?Math.round((Date.parse(s)-Date.parse(today))/86400000):99999;
const cats={'Banking':['bank',''],Railways:['train','rail'],SSC:['paper','ssc'],UPSC:['gov','upsc'],'Andhra Pradesh':['pin','ap'],Govt:['gov','gov'],Engineering:['chip','eng'],Private:['case','prv']};
const tabs={home:['home','Jobs'],calendar:['calendar','Calendar'],saved:['saved','Saved'],chat:['ai','Assistant'],alerts:['bell','Alerts']};
let state,cfg,db=[],byId={},today,tab='home',layer='',layerKey='',listPos=0,timer,saveMode='All',calDay,calOnly=false,limit=16;
let category='All',q='',sort='Top picks',scope='All dates',qualified='Any',officialOnly=false,filterBackup=null;
let conversations=[],context='',lang='English',lastFocus,previousLayer,chatTyping='';
const saved=j=>!!cfg.saved[j.id],applied=j=>!!cfg.applied[j.id],custom=j=>j.src==='custom',plan=j=>!!j.tentative;
const indexJob=j=>j.id.startsWith('list-')||j.url?.includes('freejobalert.com');
const official=j=>!custom(j)&&!indexJob(j);
const matchCat=(j,c)=>c==='All'||j.cat===c||(c==='Andhra Pradesh'&&j.loc==='Andhra Pradesh')||(c==='Engineering'&&/b\.?\s?tech|b\.e\b|engineer/i.test([j.title,j.qual].join(' ')));
const afterCutoff=j=>{
 if(!j.time||days(j.close)!==0)return false;
 const m=/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(j.time);
 if(!m)return false;
 const minutes=(Number(m[1])%12+(m[3].toUpperCase()==='PM'?12:0))*60+Number(m[2]);
 const now=new Date(Date.now()+19800000);
 return now.getUTCHours()*60+now.getUTCMinutes()>=minutes;
};
const valid=j=>!j.unlisted&&(!j.close||days(j.close)>=0&&!afterCutoff(j));
const jobs=()=>db.filter(j=>valid(j)&&!custom(j));
const which=j=>state.sources.find(s=>s.id===j.src);
const sourcename=j=>which(j)?.name||({notice:'IBPS · Registration',plan:'UPSC · 2027 calendar',custom:'Added by you'}[j.src]||'Source');
const indexed=j=>[j.org,j.title,j.cat,j.loc,j.qual,j.src==='ibps'?'IBPS':'',j.id==='up-cse2027'?'IAS CSE prelims':'',j.cat==='Andhra Pradesh'?'AP':''].join(' ').toLowerCase().replace(/[\-.]/g,'');
const sourceAge=j=>{const s=which(j);return custom(j)?'':s?.at?instant(s.at):instant(state.seedAt,true)};
const dot='<i class="dots"></i>';
const iconBtn=(i,action,title,addClass='',key='')=>`<button type="button" class="icon ${addClass}" aria-label="${esc(title)}" title="${esc(title)}" data-act="${action}" data-key="${esc(key)}">${ic(i,20,action==='sync'&&state.busy?'spin':'')}</button>`;
const button=(str,action,i='',cls='',key='')=>`<button type="button" data-act="${action}" data-key="${esc(key)}" class="btn ${cls}">${i?ic(i,18):''}${esc(str)}</button>`;
const chip=(label,action,on=false,key=label,i='',cls='')=>`<button class="chip ${on?'on':''} ${cls}" aria-pressed="${on}" data-act="${action}" data-key="${esc(key)}">${i?ic(i,16):''}${esc(label)}</button>`;
const box=(j,extra='')=>{let [i,c]=cats[j.cat]||['calendar',''];return `<div class="box ${c} ${extra}">${ic(i,extra==='big'?29:extra==='sm'?20:24)}</div>`};
const section=(label,after='')=>`<div class="between section"><h2>${esc(label)}</h2>${after}</div>`;
const empty=(label,text,action='',cta='',i='inbox')=>`<div class="empty"><div class="box big">${ic(i,27)}</div><h3>${esc(label)}</h3><p>${esc(text)}</p>${action?button(cta,action,'','small light'):''}</div>`;
function say(s){const a=$('#toast');clearTimeout(timer);a.textContent=s;a.hidden=false;timer=setTimeout(()=>a.hidden=true,2600)}
function persist(){native.save(JSON.stringify(cfg))}
function navBar(){
 nav.innerHTML=Object.entries(tabs).map(([id,[ico,title]])=>`<button class="navbtn ${tab===id?'on':''}" data-act="tab" data-key="${id}" ${tab===id?'aria-current="page"':''}><span>${ic(ico,22)}${id==='alerts'&&(!state.allowed||state.history[0]?.at>(cfg.read||0))?'<i class="dot"></i>':''}</span>${title}</button>`).join('');
}
function header(label,sub='',right=''){return `<header class="between"><div class="grow"><h1>${esc(label)}</h1>${sub?`<div class="sub" style="margin-top:5px">${esc(sub)}</div>`:''}</div>${right}</header>`}
const addBtn=()=>iconBtn('plus','add','Track another job','active');
const link=(label,act,key='',i='')=>`<button type="button" class="link" data-act="${act}" data-key="${esc(key)}">${esc(label)}${i?ic(i,16):''}</button>`;
function status(j){
 const n=days(j.close),d=days(j.open);
 let text='Listed',c='soft';
 if(applied(j)){text='Applied';c=''}
 else if(j.unlisted){text='Recheck';c='amber'}
 else if(n<0||afterCutoff(j)){text='Closed'}
 else if(j.open&&d>0){text=plan(j)?'Tentative':'Upcoming';c='blue'}
 else if(n===0){text='Due today';c='urgent'}
 else if(n<=3){text=n===1?'1 day left':n+' days left';c='urgent'}
 else if(n<=7){text=n+' days left';c='amber'}
 else if(plan(j)){text='Tentative';c='blue'}
 else if(n<99999){text=n+' days left';c=''}
 else if(j.cat==='Private'){text='Check listing'}
 return `<span class="pill ${c}">${text}</span>`;
}
function card(j){
 const isPrivate=j.cat==='Private', posted=!j.open&&j.posted, from=j.open||j.posted;
 const left=from?fdate(from):'Check notice';
 const leftName=j.open?plan(j)?'Expected':'Apply from':posted?'Posted':'Apply from';
 const rightName='Last date';
 const orgline=`<span>${esc(j.org)}</span>${official(j)&&!plan(j)?ic('seal',14,'green'):''}${j.vac?dot+`<span>${esc(Number(String(j.vac).replaceAll(',','')).toLocaleString('en-IN'))} ${j.vac==='1'?'post':'posts'}</span>`:j.cat!==j.org?dot+`<span>${esc(j.cat)}</span>`:''}${j.note?.match(/epartmental|eputation/)?dot+'Internal':''}`;
 return `<article class="card" data-act="detail" data-key="${esc(j.id)}" tabindex="0" role="button" aria-label="${esc(j.org+' '+j.title)}">
 <div class="lead">${box(j)}<div class="grow"><h3 class="role">${esc(j.title)}</h3><div class="sub">${orgline}</div></div>
 <button class="bmark ${saved(j)?'saved':''}" data-act="save" data-key="${esc(j.id)}" aria-label="${saved(j)?'Remove bookmark':'Save job'}" aria-pressed="${saved(j)}">${ic('saved',22,saved(j)?'solid':'')}</button></div>
 <div class="dates"><div class="cell"><span>${leftName}</span><span class="val">${left}</span></div><div class="cell"><span>${rightName}</span><span class="val ${days(j.close)<=3?'clr':''}">${j.close?fdate(j.close):'Not listed'}</span></div>${status(j)}</div>
 </article>`;
}
const mini=(j,sub='',label='')=>`<button class="mini" data-act="detail" data-key="${esc(j.id)}">${box(j,'sm')}<span class="grow"><b>${esc(label||j.org+' · '+j.title)}</b><small>${esc(sub||summary(j))}</small></span>${ic('right',16,'muted')}</button>`;
function summary(j){return (j.open?fdate(j.open)+' – ':'')+(j.close?(j.open?'':'Due ')+fdate(j.close,true):j.loc||'Deadline not listed')+(plan(j)?' · Tentative':'')}
function rank(j){
 const priority=({'ib-d34fb256':140,'list-3094452':138,'oicl-2026':137,'up-cse2027':136,'list-3093749':135,'ib-df5730f6':134,'list-3080372':133,'list-3094114':132})[j.id];
 return (priority||((j.cat==='Banking'?39:j.cat==='Private'?0:23)+(official(j)?28:0)+(j.open?8:0)+(Number(j.vac)>=100?10:0)+(days(j.close)<8?7:0)+(days(j.posted)>-4&&j.posted?12:0)))+(cfg.topics[j.cat]===false?-200:0)-(applied(j)?300:0);
}
const byDeadline=(a,b)=>days(a.close)-days(b.close)||rank(b)-rank(a);
function homeList(){
 const terms=q.trim().toLowerCase().replace(/[\-.]/g,'').split(/\s+/);
 return jobs().filter(j=>matchCat(j,category)&&(!q||terms.every(w=>indexed(j).includes(w)))&&(!officialOnly||official(j))&&
  (qualified==='Any'||({Graduate:/graduat|bachelor/i,'B.Tech':/b\.?\s?tech|\bb\.e\b/i,Diploma:/diploma/i,'12th':/12th|intermediate/i,'10th':/10th|matric/i}[qualified]).test(j.qual||''))&&
  (scope==='All dates'||scope==='Open now'&&j.open&&days(j.open)<=0&&!plan(j)||scope==='Next 7 days'&&days(j.close)<7&&!applied(j)||scope==='Upcoming'&&j.open&&days(j.open)>0))
 .sort(sort==='Last date'?byDeadline:sort==='Newest'?(a,b)=>(b.posted||b.open||'').localeCompare(a.posted||a.open||''):(a,b)=>rank(b)-rank(a)||byDeadline(a,b));
}
function filtersOn(){return qualified!=='Any'||officialOnly||scope!=='All dates'}
function results(){
 const rows=homeList();
 $('#results').innerHTML=section(scope!=='All dates'?scope:q?'Search results':category==='All'?'Opportunities':category,`<button class="sort" data-act="sort">${ic('sort',15)}${sort}${ic('down',14)}</button>`)+
 `<div class="stack" id="cards">${rows.slice(0,limit).map(card).join('')||empty('No matching jobs','Try fewer filters or a different search.','reset','Clear filters','search')}
 ${rows.length>limit?button('Show more · '+(rows.length-limit)+' left','more','down','line full'):''}</div>
 <div class="footer">${rows.length} listings · Check the original notice before applying.<div class="center">${link('Sources & update times','sources','','right')}</div></div>`;
}
function home(){
 const soon=jobs().filter(j=>days(j.close)<7&&!applied(j)).length;
 let stale=state.sources.filter(s=>s.error).length,when=state.last?'Checked '+instant(state.last):'Snapshot · '+instant(state.seedAt,true);
 main.innerHTML=`<header class="between"><div class="row"><div class="logo">${ic('logo',23)}</div><span class="brand">JobBell</span></div><div class="row">${iconBtn('refresh','sync','Refresh listings')}${iconBtn('plus','add','Track another job')}</div></header>
 <button class="hero" data-act="soon"><div class="stamp">${ic('clock',14)} Next 7 days</div><h2>${soon} deadline${soon===1?'':'s'}</h2><span class="herocta">View deadlines ${ic('arrow',16)}</span><img src="calendar.svg" alt=""></button>
 ${!state.allowed&&cfg.enabled!==false?`<button class="banner full" data-act="allow">${ic('bell',18)}<span class="grow">Turn on job notifications</span>${ic('right',17)}</button>`:''}
 <div class="row searchline"><label class="field">${ic('search',21)}<input aria-label="Search jobs" type="search" id="q" placeholder="Search jobs or exams" autocomplete="off" value="${esc(q)}"></label>${iconBtn('filter','filter','Filter jobs',filtersOn()?'active':'')}</div>
 <div class="scroll" id="cats">${['All',...Object.keys(cats)].map(c=>chip(c,'category',category===c,c,c==='All'?'':cats[c][0])).join('')}</div>
 ${filtersOn()?`<div class="between wrap" style="margin-top:6px"><span class="hint">${esc([scope!=='All dates'?scope:'',qualified!=='Any'?qualified:'',officialOnly?'Direct sources':''].filter(Boolean).join(' · '))}</span>${link('Reset','reset')}</div>`:''}
 <div id="results"></div>`;
 results();
 let line=document.createElement('button');line.className='syncStatus';line.dataset.act='sources';
 line.innerHTML=`<i></i>${esc(state.busy?'Updating sources…':stale===state.sources.length?'Offline · cached jobs':stale?stale+' sources unavailable':when)}`;
 $('.brand').insertAdjacentElement('afterend',line);
 let brand=$('.brand');let holder=document.createElement('div');brand.before(holder);holder.append(brand,line);
 let cat=$('#cats .on');if(cat)$('#cats').scrollLeft=Math.max(0,cat.offsetLeft-main.clientWidth/2+cat.clientWidth/2);
}
function reset(){category='All';scope='All dates';q='';qualified='Any';officialOnly=false;limit=16;sort='Top picks'}
function savedPage(){
 const list=Object.keys(cfg.saved).map(k=>byId[k]).filter(Boolean).sort(byDeadline);
 const visible=list.filter(j=>saveMode==='All'||(saveMode==='Applied'?applied(j):!applied(j)));
 main.innerHTML=header('Saved',`${list.length} tracked · ${list.filter(applied).length} applied`,addBtn())+
 `<div class="seg">${['All','To apply','Applied'].map(k=>`<button data-act="saved-mode" data-key="${k}" class="${saveMode===k?'on':''}">${k}</button>`).join('')}</div><div class="sp"></div>`+
 `<div class="stack">${visible.map(card).join('')||empty(list.length?'Nothing here yet':'Your shortlist starts here',list.length?'Use a job’s details to mark it as applied.':'Tap the bookmark on a job or add a deadline of your own.',list.length?'saved-mode':'tab',list.length?'Show all':'Browse jobs','saved')}${button('Track another job','add','plus','line')}</div>`;
}
const eventNames={open:'Opening',close:'Last date',exam:'Exam',new:'New listing'};
function calendar(){
 let year=+calDay.slice(0,4),month=+calDay.slice(5,7);
 let first=calDay.slice(0,8)+'01', count=new Date(Date.UTC(year,month,0)).getUTCDate(),lead=(new Date(first).getUTCDay()+6)%7;
 let ev={};
 db.filter(j=>(!calOnly||saved(j))&&(!j.unlisted||saved(j))).forEach(j=>{
  for(let k of ['close','open','exam']){
   if(!j[k]||applied(j)&&k!=='exam'||j[k].slice(0,7)!==first.slice(0,7))continue;
   (ev[j[k]]??=[]).push({k,j});
  }
 });
 const dayList=(ev[calDay]||[]).sort((a,b)=>Number(saved(b.j))-Number(saved(a.j))||rank(b.j)-rank(a.j));
 main.innerHTML=header('Calendar','All dates in India time',addBtn())+
 `<div class="panel"><div class="between">${iconBtn('left','month','Previous month','min','-1')}<h3>${new Date(first).toLocaleString('en-GB',{month:'long',year:'numeric',timeZone:'UTC'})}</h3>${iconBtn('right','month','Next month','min','1')}</div>
 <div class="dategrid">${['M','T','W','T','F','S','S'].map(d=>`<span class="dow">${d}</span>`).join('')}${'<span></span>'.repeat(lead)}${Array.from({length:count},(_,i)=>{
  let d=add(first,i),markers=[...new Set((ev[d]||[]).map(e=>e.k))];
  return `<button data-act="day" data-key="${d}" aria-label="${fdate(d,true)}, ${(ev[d]||[]).length} events" class="day ${d===calDay?'on':''} ${d===today?'today':''}">${i+1}<span class="markers">${markers.map(k=>`<i class="point ${k}"></i>`).join('')}</span></button>`;
 }).join('')}</div><div class="center legend">${['open','close','exam'].map(k=>`<span class="row tight"><i class="point ${k}"></i>${eventNames[k]}</span>`).join('')}</div></div>
 <div class="between" style="margin-top:13px"><div class="row">${chip('All jobs','calMode',!calOnly,'all')}${chip('Saved','calMode',calOnly,'saved')}</div>${link('Today','day',today)}</div>
 ${section(fdate(calDay,true),`<span class="count">${dayList.length} event${dayList.length===1?'':'s'}</span>`)}
 <div class="stack">${dayList.map(({j,k})=>mini(j,eventNames[k]+(plan(j)||(k==='exam'&&j.examPlan)?' · Tentative':'')+(saved(j)?' · Saved':'')+(j.time&&k==='close'?' · '+j.time+' IST':''))).join('')||empty('No dates here','Choose a marked day or add a job to track.','add','Add job','calendar')}</div>`;
}
function flag(k){return k==='enabled'?cfg.enabled!==false:k==='savedOnly'?!!cfg[k]:k.startsWith('topics.')?cfg.topics[k.slice(7)]!==false:k.startsWith('reminders.')?cfg.reminders[k.slice(10)]??k!=='reminders.7':cfg[k]!==false}
const toggle=(label,k,desc='')=>`<button class="option" role="switch" aria-checked="${flag(k)}" data-act="toggle" data-key="${esc(k)}"><span>${esc(label)}${desc?`<small>${esc(desc)}</small>`:''}</span><span class="switch ${flag(k)?'on':''}"></span></button>`;
function alertPage(){
 let enabled=flag('enabled')&&state.allowed;
 main.innerHTML=header('Job alerts',enabled?'Notifications are on':'Notifications are off',iconBtn('inbox','inbox','Alert history'))+
 `<div class="stack">
 <div class="panel">${toggle('Job notifications','enabled','Background checks about every 6 hours.')}
 ${!state.allowed?`<button class="banner full" data-act="allow">${ic('bell')}Allow notifications on Android ${ic('right',17)}</button>`:''}
 <div class="divider"></div><div class="between">${link('Send test alert','test','','bell')}${link('Android settings','settings','','external')}</div></div>
 <button class="mini" data-act="inbox"><span class="box sm">${ic('inbox')}</span><span class="grow"><b>Alert history</b><small>${state.history.length?esc(state.history[0].title):'New jobs and daily reminders'}</small></span>${ic('right',18)}</button>
 <div class="panel"><h3>What to send</h3>${toggle('New jobs','news','One summary per update. Date changes are included separately.')}${toggle('Opening day','open','When an application start date is known.')}${toggle('Exam reminders','exam','For saved jobs with a published exam date.')}${toggle('Only saved jobs for reminders','savedOnly','New job alerts still follow your topics.')}</div>
 <div class="panel"><h3>Reminder schedule</h3><p class="hint">Choose when to hear about closing dates and exams.</p>
 <div class="row wrap" style="margin:13px 0">${[7,3,1,0].map(n=>chip(n===0?'On the day':n+' day'+(n===1?'':'s')+' before','toggle',flag('reminders.'+n),'reminders.'+n,flag('reminders.'+n)?'check':'','opt')).join('')}</div>
 <label class="between small"><b>Daily summary · IST</b><select id="hour" aria-label="Summary time">${Array.from({length:18},(_,i)=>i+5).map(h=>`<option value="${h}" ${(cfg.hour??9)===h?'selected':''}>${h%12||12} ${h<12?'AM':'PM'}</option>`).join('')}</select></label><p class="hint" style="margin-top:10px">Android may delay background alerts. Apply early and check the exact cutoff in the notice.</p></div>
 <form class="panel" id="keywordsForm"><h3>Keyword alerts</h3><p class="hint">Optional. Match any comma-separated search in your selected categories. Leave blank for all jobs. Saved jobs always qualify.</p>
 <div class="row" style="margin-top:10px"><input aria-label="Keywords" maxlength="160" id="keywords" class="grow" placeholder="IBPS PO, RRB NTPC, ECE" value="${esc(cfg.keywords||'')}"><button class="btn small">Save</button></div>
 ${cfg.keywords?'<div class="between" style="margin-top:5px"><span class="hint">Active · '+esc(cfg.keywords)+'</span>'+link('Clear','clearWords')+'</div>':''}</form>
 <div class="panel"><h3>Job categories</h3><p class="hint">Saved jobs stay on your reminder list when a category is off.</p>
 ${Object.keys(cats).map(c=>toggle(c,'topics.'+c)).join('')}</div>
 <button class="mini" data-act="sources">${ic('refresh')}<span class="grow"><b>Sources & update times</b><small>${state.sources.length} feeds · ${state.last?'Updated '+esc(instant(state.last)):'Snapshot '+esc(instant(state.seedAt,true))}</small></span>${ic('right',17)}</button>
 ${button('About JobBell & privacy','about','info','line full')}</div>`;
}


function overlay(title,content,restore=false){
 if(mask.hidden)lastFocus=document.activeElement;
 let pos=restore?sheet.scrollTop:0;
 mask.hidden=false;
 sheet.innerHTML=`<div class="between sheetbar"><h2 id="sheetTitle">${esc(title)}</h2>${iconBtn('x','dismiss','Close','min')}</div>`+content;
 sheet.scrollTop=pos;
 if(!restore)sheet.querySelector('.sheetbar button').focus({preventScroll:true});
}
function closeLayer(){
 mask.hidden=true;sheet.innerHTML='';layer='';layerKey='';previousLayer=null;
 if(lastFocus&&lastFocus.isConnected)lastFocus.focus({preventScroll:true});
}
function dismiss(){
 if(layer==='filter'&&filterBackup){({scope,officialOnly,qualified}=filterBackup);filterBackup=null;}
 if(previousLayer){let [k,id,pos]=previousLayer;previousLayer=null;show(k,id,true);sheet.scrollTop=pos}
 else closeLayer();
}
function detail(j){
 let src=sourcename(j),time=j.time?` · ${esc(j.time)} IST`:'';
 
 let action=indexJob(j)?'View job listing':j.src==='ibps'||j.src==='notice'?'Open registration':j.cat==='Private'?'Employer’s listing':j.src==='plan'?'View exam calendar':custom(j)?'Open your link':'View official notice';
 const line=(k,v)=>`<div class="datum"><span>${esc(k)}</span><b>${v}</b></div>`;
 const ext=(label,url,cls='')=>button(label,'open','external','full '+cls,url);
 return `<div class="detail">
 <div class="between">${box(j,'big')}<div class="row">${status(j)}${j.url?iconBtn('share','share','Share job','',j.id):''}</div></div>
 <h1>${esc(j.title)}</h1><div class="sub wrap"><b>${esc(j.org)}</b>${official(j)&&!plan(j)?ic('seal',15,'green'):''}${dot}${esc(j.cat)}${j.loc&&j.loc!==j.cat?dot+esc(j.loc):''}</div>
 <div class="stack">
 ${j.unlisted?'<div class="banner" style="margin:0">This saved job is no longer in the feed. Check whether it is still open.</div>':''}
 ${plan(j)||j.note?`<div class="banner ${!plan(j)?'mint':''}" style="margin:0">${ic('info',18)}<span>${plan(j)?'<b>Tentative. </b>':''}${esc(j.note||'Confirm the dates in the original notice.')}</span></div>`:''}
 <div class="panel">
 ${line(plan(j)?'Expected start':'Apply from',fdate(j.open,true))}
 ${line(plan(j)?'Expected last date':'Last date',fdate(j.close,true)+time)}
 ${j.exam?line(j.examPlan?'Exam (tentative)':'Exam date',fdate(j.exam,true)):''}
 ${j.posted&&!j.open?line('Posted',fdate(j.posted,true)):''}
 ${j.vac?line('Vacancies',esc(j.vac)):''}
 ${j.qual?'<div class="divider"></div><h4>Qualifications listed</h4><p class="hint" style="margin-top:5px">'+esc(j.qual)+'</p>':''}
 </div>
 ${custom(j)?'':`<p class="hint"><b>${esc(src)}</b> · ${esc(sourceAge(j))}${which(j)?.error?' · Cached':''}<br>${indexJob(j)?'Third-party listing. Verify dates and eligibility in the employer’s notice.':j.cat==='Private'?'Check the employer’s site for availability and requirements.':'Confirm eligibility and the exact closing time before applying.'}</p>`}
 ${j.url?ext(action,j.url):''}
 ${j.portal?ext('Recruitment portal · '+new URL(j.portal).hostname.replace('www.',''),j.portal,'line'):''}
 ${j.pdf?ext('Notification PDF',j.pdf,'line'):''}
 <div class="actions">${custom(j)?button('Edit job','edit','pencil','line',j.id):button(saved(j)?'Saved':'Save job','save',saved(j)?'check':'saved',saved(j)?'light':'line',j.id)}
 ${button(applied(j)?'Applied':'Mark applied','applied',applied(j)?'check':'home',applied(j)?'light':'line',j.id)}</div>
 ${button('Ask AI about this job','ask','ai','light full',j.id)}
 ${custom(j)?button('Delete job','remove','trash','danger full',j.id):''}
 <p class="hint centered">${applied(j)?'Marked as applied. Only exam reminders remain.':saved(j)?'Saved for reminders. '+(!state.allowed||!flag('enabled')?'Turn on alerts to receive them.':''):'Saving a job keeps it in your personal tracker.'}</p></div></div>`;
}
function entry(j={}){
 const field=(label,k,h='',required=false,type='text',max=110)=>`<label>${label}<input name="${k}" type="${type}" value="${esc(j[k]||'')}" ${required?'required':''} placeholder="${esc(h)}" maxlength="${max}"></label>`;
 return `<form class="form" id="entry"><p class="hint">Keep a job you found elsewhere in Saved and Calendar.</p>
 ${field('Job or exam name','title','e.g. Graduate Engineer Trainee',true)}
 ${field('Organisation','org','Employer or exam board',true)}
 <label>Category<select name="cat">${Object.keys(cats).map(k=>`<option ${k===j.cat?'selected':''}>${k}</option>`).join('')}</select></label>
 <div class="row">${field('Apply from','open','',false,'date')}${field('Last date *','close','',true,'date')}</div>
 ${field('Exam date (optional)','exam','',false,'date')}
 ${field('Notice link (optional)','url','https://…',false,'url',650)}
 <label>Your notes<textarea name="note" rows="3" maxlength="500" placeholder="Things to prepare">${esc(j.note||'')}</textarea></label>
 <p class="hint">Use Indian dates. Don't store passwords or payment details.</p>
 <button class="btn full" type="submit">Save job ${ic('check',18)}</button></form>`;
}
function show(kind,key='',restore=false){
 if(kind==='filter'&&!restore)filterBackup={scope,officialOnly,qualified};
 if(!restore&&layer&&(kind==='detail'&&['batch','matches'].includes(layer)||kind==='batch'&&layer==='inbox'||kind==='remove'||kind==='edit'))previousLayer=[layer,layerKey,sheet.scrollTop];
 layer=kind;layerKey=String(key);const j=byId[key];
 const present=(t,x)=>overlay(t,x,restore);
 if(kind==='detail'){
  if(!j){closeLayer();say('This job is no longer in the feed.');return}
  present('Job details',detail(j));
  if(!restore&&indexJob(j))native.more(key);
 }else if(kind==='add'||kind==='edit')present(j?'Edit job':'Track a job',entry(j));
 else if(kind==='remove'||kind==='unsave'){
  present('Remove from Saved?',`<div class="stack"><p>${esc(j.title)}</p><p class="hint">${custom(j)?'This removes your entry, dates and notes.':'This also clears your applied status.'}</p>${button('Remove','confirm','trash','danger',key)}${button('Cancel','dismiss','','line')}</div>`);
 }else if(kind==='filter'){
  present('Filter jobs',`<div class="form"><h4>Application window</h4><div class="row wrap">${['All dates','Open now','Upcoming','Next 7 days'].map(c=>chip(c,'scope',scope===c,c,'','opt')).join('')}</div>
  <h4>Qualification mentioned</h4><div class="row wrap">${['Any','Graduate','B.Tech','Diploma','12th','10th'].map(c=>chip(c,'qual',qualified===c,c,'','opt')).join('')}</div>
  <p class="hint">This matches the text in a listing. It cannot confirm eligibility.</p>
  <button class="option" data-act="official"><span>Direct sources only<small>Exam boards, IBPS and company feeds</small></span><span class="switch ${officialOnly?'on':''}"></span></button>
  ${button('Show '+homeList().length+' jobs','view-filter','','full')}${button('Clear all filters','reset','','line')}</div>`);
 }else if(kind==='sort'){
  present('Sort jobs',`<div class="panel">${['Top picks','Last date','Newest'].map(t=>`<button class="option" data-act="order" data-key="${t}">${t}${t===sort?ic('check'):''}</button>`).join('')}</div>`);
 }else if(kind==='sources'){
  present('Job sources',`<div class="stack"><p class="hint">Background checks are scheduled about every 6 hours. Offline or unavailable sources keep their last results. All times are IST.</p>
  ${button(state.busy?'Checking sources…':'Refresh now','sync','refresh','full')}
  <div class="panel">${state.sources.map(s=>`<button class="option" data-act="open" data-key="${esc(s.url)}"><span>${esc(s.name)}<small class="${s.error?'gold':''}">${s.error?esc(s.error)+' · ':''}${s.seed?'Snapshot':'Updated'} ${esc(instant(s.at))}</small></span>${ic('external',19)}</button>`).join('')}</div>
  <p class="hint">The 2027 UPSC calendar and a separate OICL notice were included on 30 Dec 2026. When found, live UPSC notices replace calendar estimates.</p>
  ${button('UPSC calendar','open','external','line full','https://www.upsc.gov.in/examination-calendar/')}
  ${button('IBPS examination portal','open','external','line full','https://www.ibps.in/')}
  ${button('APPSC notices','open','external','line full','https://portal-psc.ap.gov.in/HomePages/RecruitmentNotifications')}
  ${button('SSC portal','open','external','line full','https://ssc.gov.in/')}
  ${button('Railway portal','open','external','line full','https://www.rrbapply.gov.in/')}</div>`);
 }else if(kind==='inbox'){
  cfg.read=Date.now();persist();navBar();
  present('Alert history','<div class="stack">'+(state.history.map(h=>`<button class="mini" data-act="batch" data-key="${h.at}"><span class="box sm">${ic('bell')}</span><span class="grow"><b>${esc(h.title)}</b><small>${instant(h.at)} · ${h.items.length} items</small></span>${ic('right',18)}</button>`).join('')||empty('No alerts yet','Your last 15 notification summaries will appear here.','test','Send test alert','bell'))+'</div>');
 }else if(kind==='batch'){
  const entry=state.history.find(h=>String(h.at)===String(key));if(!entry){show('inbox');return}
  cfg.read=Date.now();persist();navBar();
  present(entry.title,`<div class="stack"><p class="hint">${instant(entry.at)} IST · Dates at the time of the alert. Open a job for its latest details.</p>${entry.items.map(e=>{
   let desc=(e.change?'Updated · ':'')+eventNames[e.type]+(e.date?' · '+fdate(e.date,true):'')+(e.time?' · '+e.time+' IST':'')+(e.verify?' · Verify':'');
   return byId[e.id]?mini(byId[e.id],desc):`<div class="panel"><b>${esc(e.label)}</b><p class="hint">${esc(desc)} · No longer listed</p></div>`;
  }).join('')}</div>`);
 }else if(kind==='about'){
  present('About JobBell',`<div class="stack"><div class="panel"><h3>JobBell 1.0</h3><p class="hint">An independent tracker for Indian job seekers. Listings can change, expire or be incomplete. JobBell is not affiliated with any board, employer or government. Use an official portal before submitting an application or paying a fee.</p></div><div class="panel"><h3>Your data</h3><p class="hint">Saved jobs, notes, preferences and reminders stay on this phone. The assistant matches questions to local job data using a small on-device language classifier. Conversations last until you clear them or the app process ends. No account, ads or analytics.</p><div class="divider"></div><p class="hint">The app checks public websites and company feeds over HTTPS. Viewing a job from FreeJobAlert may fetch the linked article for extra dates. Websites receive standard connection information. Following links opens your browser. Sharing sends only what you choose to share.</p></div><div class="panel"><h3>Credits</h3><p class="hint">Job data links to IBPS, UPSC, FreeJobAlert and employer listings via Greenhouse. DM Sans under the SIL Open Font License. jsoup under the MIT license. License files are included in the app assets.</p></div>${button('View sources','sources','refresh','line')}</div>`);
 }else if(kind==='matches'){
  let msg=conversations[+key];if(!msg){closeLayer();return}
  let js=msg.ids.map(id=>byId[id]).filter(Boolean);
  present('Matching jobs',`<div class="stack">${js.map(j=>mini(j)).join('')}</div>`);
 }
}
function save(job,fromApply=false){
 const id=job.id;
 if(saved(job)&&!fromApply){
  if(custom(job)||applied(job)){show('remove',id);return}
  delete cfg.saved[id];say('Removed from Saved');
 }else{
  cfg.saved[id]=job;
  if(indexJob(job))native.more(id);
  if(fromApply){cfg.applied[id]=!cfg.applied[id];say(applied(job)?'Marked as applied':'Moved to To apply')}
  else say('Saved for reminders');
 }
 persist();paint(true);
}
function paint(keep=false){
 const y=keep?main.scrollTop:0,x=keep?($('#cats')?.scrollLeft??null):null;
 let textFocus=document.activeElement?.id,edited=$('#keywords')?.value;
 if(tab==='chat'&&$('#question'))chatTyping=$('#question').value;
 const scroll=$('#thread')?.scrollTop;
 main.className=tab==='chat'?'chat':'';
 ({home,calendar,saved:savedPage,chat:chatPage,alerts:alertPage}[tab])();
 navBar();main.scrollTop=y;
 if(x!=null&&$('#cats'))$('#cats').scrollLeft=x;
 if(keep&&scroll!=null&&$('#thread'))$('#thread').scrollTop=scroll;
 if(keep&&textFocus==='keywords'&&$('#keywords'))$('#keywords').value=edited;
 if(keep&&['q','question','keywords'].includes(textFocus)&&$('#'+textFocus)){
  const t=$('#'+textFocus);t.focus({preventScroll:true});t.setSelectionRange(t.value.length,t.value.length);
 }
 if(layer&&!['add','edit'].includes(layer))show(layer,layerKey,true);
}
function go(t){
 if(tab==='home')listPos=main.scrollTop;
 closeLayer();tab=t;paint();
 if(t==='home')main.scrollTop=listPos;
}
function edit(e){
 const obj=Object.fromEntries(new FormData(e).entries());
 for(let k in obj)obj[k]=obj[k].trim();
 if(!obj.title||!obj.org||!obj.close)return say('Enter a job, organisation and last date.');
 if(obj.open&&obj.close<obj.open)return say('The last date must be on or after the start date.');
 if(obj.exam&&obj.open&&obj.exam<obj.open)return say('Check the exam date.');
 if(obj.url){
  try{const u=new URL(obj.url);if(u.protocol!=='https:'||u.username||u.password||!u.hostname.includes('.')||u.port)throw Error();obj.url=u.href}
  catch{return say('Use an HTTPS link or leave it blank.')}
 }
 obj.id=layerKey||'my-'+Date.now();obj.src='custom';
 byId[obj.id]=cfg.saved[obj.id]=obj;db=[obj,...db.filter(j=>j.id!==obj.id)];persist();
 closeLayer();saveMode='All';go('saved');say('Job saved to your calendar');
}
function action(a,k,el){
 const j=byId[k];
 switch(a){
 case 'tab': if(tab===k){main.scrollTop=0;if(k==='chat')$('#thread').scrollTop=0;break}go(k);break;
 case 'sync':if(!state.busy)native.sync();else say('Checking sources…');break;
 case 'allow':if(!flag('enabled')){cfg.enabled=true;persist();paint(true)}native.allow();break;
 case 'settings':native.settings();break;
 case 'test':native.test();break;
 case 'open':native.open(k);break;
 case 'save':save(j);break;
 case 'applied':save(j,true);break;
 case 'confirm':delete cfg.saved[k];delete cfg.applied[k];if(custom(j)){db=db.filter(x=>x.id!==k);delete byId[k]}persist();closeLayer();paint(true);say('Removed from Saved');break;
 case 'share':native.share([j.org+' · '+j.title,j.open?'Apply from '+fdate(j.open,true):'',j.close?'Last date '+fdate(j.close,true):'',plan(j)?'Dates are tentative.':'',j.url].filter(Boolean).join('\n'));break;
 case 'ask':context=k;go('chat');chatTyping='';$('#question').value='';$('#thread').scrollTop=$('#thread').scrollHeight;break;
 case 'category':category=k;limit=16;home();break;
 case 'soon':reset();scope='Next 7 days';sort='Last date';home();main.scrollTop=$('.searchline').offsetTop-14;break;
 case 'reset':reset();closeLayer();paint();break;
 case 'more':limit+=24;results();break;
 case 'dismiss':dismiss();break;
 case 'scope':scope=k;show('filter','',true);break;
 case 'qual':qualified=k;show('filter','',true);break;
 case 'official':officialOnly=!officialOnly;show('filter','',true);break;
 case 'view-filter':if(scope==='Next 7 days')sort='Last date';limit=16;closeLayer();paint();main.scrollTop=$('.searchline').offsetTop-14;break;
 case 'order':sort=k;closeLayer();paint(true);break;
 case 'saved-mode':saveMode=k||'All';savedPage();break;
 case 'month':calDay=new Date(Date.UTC(+calDay.slice(0,4),+calDay.slice(5,7)-1+(+k),1)).toISOString().slice(0,10);calendar();break;
 case 'day':calDay=k;calendar();break;
 case 'calMode':calOnly=k==='saved';calendar();break;
 case 'toggle':{
    const value=!flag(k);
    if(k.includes('.')){let [o,v]=k.split('.');cfg[o][v]=value}else cfg[k]=value;
    persist();paint(true);
    if(k==='enabled'&&value&&!state.allowed)native.allow();
    break
 }
 case 'prompt':sendQuestion(k);break;
 case 'lang':lang=k;cfg.lang=k;persist();paint(true);break;
 case 'clearWords':cfg.keywords='';persist();paint(true);say('Keyword filter cleared');break;
 case 'clearChat':conversations=[];context='';chatTyping='';chatPage();break;
 case 'clearContext':context='';paint(true);break;
 case 'jump-alerts':go('alerts');break;
 case 'track-ai':if(j&&!saved(j))save(j);else say('Already saved');break;
 case 'tab-home':go('home');break;
 default:show(a,k);
 }
}
document.addEventListener('click',e=>{
 if(e.target===mask){dismiss();return}
 let btn=e.target.closest('[data-act]');
 if(btn)action(btn.dataset.act,btn.dataset.key||'',btn);
});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape')window.goBack();
 if((e.key==='Enter'||e.key===' ')&&e.target.matches('article.card')){e.preventDefault();e.target.click()}
});
document.addEventListener('input',e=>{if(e.target.id==='q'){q=e.target.value;limit=16;results()}});
document.addEventListener('change',e=>{if(e.target.id==='hour'){cfg.hour=+e.target.value;persist();say('Summary time updated')}});
document.addEventListener('submit',e=>{
 e.preventDefault();
 if(e.target.id==='entry')edit(e.target);
 if(e.target.id==='keywordsForm'){
  cfg.keywords=$('#keywords').value.split(',').map(w=>w.trim()).filter(w=>/[a-z0-9ఀ-౿]/i.test(w)).join(', ');
  persist();paint(true);say(cfg.keywords?'Keyword filter saved':'All selected categories enabled');
 }
 if(e.target.id==='chatForm')sendQuestion($('#question').value);
});
window.goBack=()=>{
 if(layer){dismiss();return true}
 if(tab==='chat'&&context){context='';paint(true);return true}
 if(tab!=='home'){go('home');return true}
 if(q||filtersOn()||category!=='All'){reset();paint();return true}
 return false;
};
window.boot=(payload,at=0)=>{
 let initial=!state;
 state=payload;
 db=state.jobs;byId=Object.fromEntries(db.map(j=>[j.id,j]));today=state.today;
 cfg={saved:{},applied:{},reminders:{},topics:{},...state.cfg};
 lang=cfg.lang||'English';
 if(initial)calDay=today;
 if(at){closeLayer();tab='alerts'}
 paint(!initial&&!at);
 if(at>0)show('batch',at);
};
native.ready();


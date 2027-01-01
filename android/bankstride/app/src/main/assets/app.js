'use strict';
const $=q=>document.querySelector(q), app=$('#app'), modal=$('#panel'), navs=['Home','Roadmap','Practice','Vault','Analytics'];
const utcday=()=>{let d=new Date();return Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000)};
let today=utcday();
const dates=(n,full=false)=>new Date(n*864e5).toLocaleDateString('en-GB',{timeZone:'UTC',day:'numeric',month:full?'long':'short',...(full?{weekday:'long',year:'numeric'}:{})});
const monday=n=>n-(n+3)%7;
const fmt=t=>[Math.floor(t/60),t%60].map(v=>String(v).padStart(2,'0')).join(':');
const pad=n=>String(n).padStart(2,'0');
const key='bankstride1';
function read(){try{return JSON.parse(localStorage.getItem(key))}catch{return null}}
let s={start:today,days:{},activity:{},bridges:[],log:[],errors:{},records:{},bookmarks:[],xp:0,dark:false,lang:'en',exam:'All bank exams',focus:25,session:null,notes:{},...read()};
let storageOK=true;
function save(){try{localStorage.setItem(key,JSON.stringify(s))}catch{if(storageOK){storageOK=false;toast('Storage is full or blocked. This session may not be saved.')}}}
let active=0, view='page', phase=0,filter='All',chart=1,term='',chosen=1,step=0,slide=0,session=s.session,quizTime,focusTimer=null,focusSound=null,focusRun=false,focusBreak=false,focusLeft=s.focus*60,focusUntil,toastTimer,room=0,mode='solo',duel=null;
const day=()=>Math.min(30,Math.max(1,today-s.start+1));
const info=d=>s.days[d]||{bits:[false,false,false,false],stars:0};
const count=d=>info(d).bits.filter(Boolean).length;
const firstMissed=()=>syllabus.find(t=>t.id<day()&&count(t.id)<4)?.id;
const done=()=>syllabus.filter(x=>count(x.id)===4).length;
const all=()=>syllabus.reduce((a,x)=>a+count(x.id),0);
const xpWeek=()=>Object.entries(s.activity).reduce((a,[k,v])=>a+(+k>=monday(today)?v:0),0);
const badge=()=>xpWeek()<150?'Beginner':xpWeek()<350?'Clerk Ready':xpWeek()<650?'PO Level':'Speed Master';
function streak(){
 let keys=Object.keys(s.activity).map(Number).filter(n=>n<=today).sort((a,b)=>a-b),c=0,last=null,frozen=[];
 for(let k of [...keys,today+1]){
  if(last!==null&&k>last+1){
   let gap=k-last-1;
   if(k===today+1)gap--;
   if(gap===1&&!frozen.some(n=>monday(n)===monday(last+1)))frozen.push(last+1);
   else if(gap>0&&!s.bridges.includes(last))c=0;
  }
  if(k<=today)c++;
  last=k;
 }
 return {c,frozen,available:!frozen.some(n=>monday(n)===monday(today))}
}
function earn(v){s.xp+=v;s.activity[today]=(s.activity[today]||0)+v;save()}
function mark(d,b,pct=100){
 if(d>day())return false;
 let h=s.days[d]??={bits:[false,false,false,false],stars:0};
 if(b===2)h.stars=Math.max(h.stars,pct>=90?3:pct>=70?2:pct>0?1:0);
 let fresh=!h.bits[b];h.bits[b]=true;
 if(fresh)earn([10,10,20,10][b]+(count(d)===4?25:0));else save();
 if(fresh&&count(d)===4)confetti();
 return fresh
}
function toast(t){let e=$('#toast');e.textContent=t;e.className='show';clearTimeout(toastTimer);toastTimer=setTimeout(()=>e.className='',2900)}
function confetti(){if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 for(let i=0;i<38;i++){let e=document.createElement('i');e.className='confetti';e.style.cssText=`left:${Math.random()*100}%;background:${pick(['#276afa','#9a5aff','#ffcd22','#1dd1a1','#ff815c'])};animation-delay:${Math.random()*.45}s`;document.body.append(e);setTimeout(()=>e.remove(),2500)}}
const esc=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const btn=(a,label,cls='',extra='')=>`<button type="button" class="${cls}" data-do="${a}" ${extra}>${label}</button>`;
const ico=(a,k,title,sz=21,fill=false)=>btn(a,icon(k,sz,fill),'icon',`aria-label="${title}" title="${title}"`);
const pill=(t,c='blue')=>`<span class="pill ${c}">${t}</span>`;
const bar=(p,c='')=>`<div class="bar ${c}"><i style="width:${Math.min(100,p)}%"></i></div>`;
const ic=(k,c='blue')=>`<span class="tile ${c}">${icon(k,23)}</span>`;
const gridTable=rows=>`<div class="scroll"><table>${rows.map((r,i)=>`<tr>${r.map(v=>i?`<td>${v}</td>`:`<th>${v}</th>`).join('')}</tr>`).join('')}</table></div>`;
function ring(percent,label='',size=110){
 return `<div class="ring" style="--sz:${size}px"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" stroke="var(--line)"/><circle class="meter" cx="50" cy="50" r="44" stroke="var(--blue)" pathLength="100" stroke-dasharray="${percent} 100"/></svg><div>${Math.round(percent)}%<small>${label}</small></div></div>`
}
function panel(title,body,extra=''){
 modal.innerHTML=`<div class="between modalhead"><h2>${title}</h2>${ico('close','close','Close')}</div><div class="modalbody ${extra}">${body}</div>`;
 if(!modal.open)modal.showModal();
 modal.scrollTop=0;document.body.classList.add('locked')
}
function close(){modal.close();document.body.classList.remove('locked')}
modal.addEventListener('cancel',e=>{e.preventDefault();close()});
modal.addEventListener('click',e=>{if(e.target===modal){let r=modal.getBoundingClientRect();if(e.clientX<r.x||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}});
function header(){
 if(location.hostname==="appassets.bankstride.local")document.title=(s.dark?"● ":"")+"Bankstride";
 document.documentElement.classList.toggle('dark',s.dark);
 $('meta[name=theme-color]').content=s.dark?'#000000':'#f6f8fc';
 $('#header').innerHTML=`<div class="shell top">${btn('nav 0','<img src="mark.svg" width="37" height="37" alt="">Bankstride','brand')}<nav>${navs.map((x,i)=>btn('nav '+i,icon(x,20)+x,active===i?'current':'',active===i?'aria-current="page"':'')).join('')}</nav><div class="tools">${btn('focus',icon('timer',19)+'<span id="miniFocus">'+(focusRun?fmt(focusLeft):'Focus timer')+'</span>','focusBtn','aria-label="Focus timer"') }${ico('theme',s.dark?'sun':'moon',s.dark?'Light theme':'Dark theme') }${btn('settings',s.nick?esc([...s.nick][0].toUpperCase()):icon('tune',20),'avatar','aria-label="Profile and settings"')}</div></div>`;
}
function heading(title,desc,right=''){return `<div class="heading between"><div><h1>${title}</h1>${desc?`<p>${desc}</p>`:''}</div>${right}</div>`}
function render(scroll=false){
 if(view==='quiz'){quizUI();return}
 header();app.className='shell';app.innerHTML=[home,roadmap,practice,vault,analytics][active]();
 if(scroll)window.scrollTo(0,0);
}
function go(i){if(modal.open)close();view='page';active=i;render(true)}
const tasks=['Learn the concept','Guided examples','Timed practice','Quick revision'],stepsIcons=['book','example','timer','repeat'],colors=['blue','purple','orange','green'],duration=[6,7,5,2];
function plan(d){
 const t=syllabus[d-1],b=info(d).bits,ne=b.indexOf(false);
 const labels=[d===1?'Patterns & mental shortcuts':t.group+' · Concept & shortcuts','3 solved problems',`${Math.min(10,sizeFor(d))} questions · Live timer`,d===1?'5 squares to recall':'5 spaced-repetition questions'];
 return `<section class="plan card"><div class="between capline"><h2>${d===day()?'Today’s plan':'Lesson plan'}</h2><span class="muted">${count(d)} of 4 done</span></div>${tasks.map((x,i)=>btn('lesson '+d+' '+i,ic(stepsIcons[i],colors[i])+`<span class="fill"><strong>${x}</strong><small>${labels[i]}</small></span><span class="wait">${duration[i]} min</span>${b[i]?'<span class="good roundcheck">'+icon('check',17)+'</span>':icon('right',18)}`,'task'+(ne===i?' upcoming':''))).join('')}</section>`
}
function progress(){
 let p=streak(),n=done(),cnt=all(),percent=100*cnt/120;
 return `<section class="card progress"><div class="between"><h2>Your progress</h2>${pill(icon('cap',16)+badge())}</div>
 <div class="stats">${ring(percent,'Course',110)}<div class="statList"><div>${flame}<span><b>${p.c} day${p.c===1?'':'s'}</b><small>Study streak</small></span></div><div><span class="xpStar">${icon('star',30,true)}</span><span><b>${s.xp} XP</b><small>Total earned</small></span></div></div></div>
 <div class="week">${range(7,monday(today)).map((k,i)=>`<div class="${k===today?'today':''}"><small>${['M','T','W','T','F','S','S'][i]}</small><span class="${s.activity[k]?'hit':''}">${s.activity[k]?icon('check',16):p.frozen.includes(k)?'❄':new Date(k*864e5).getUTCDate()}</span></div>`).join('')}</div></section>`
}
function reschedule(){let d=firstMissed();return d?`<section class="callout between"><span>Next unfinished topic · Day ${d}, ${topic(d)}</span>${btn('shift','Move to today','soft')}</section>`:''}
function resume(){return session?`<div class="callout between"><span>${session.name} · ${session.index+1} of ${session.qs.length}</span>${btn('resume','Resume session','primary')}</div>`:''}
function home(){
 let d=day(),t=syllabus[d-1],n=count(d),hr=new Date().getHours(),greet=hr<12?'morning':hr<17?'afternoon':'evening';
 return `<div class="greet between"><h1>Good ${greet}${s.nick?', '+esc(s.nick):''}! <span class="wave">👋</span></h1><span class="date">${icon('calendar',18)}${dates(today,true)}</span></div>
 ${resume()}${reschedule()}
 <div class="dashboard">
 <section class="hero"><div class="heroBG"></div><div class="heroText"><div class="herotop"><span>Day ${pad(d)}</span><i></i>${stage(d)}</div><h2 class="${t.name.length>18?'long':''}">${t.name}</h2><p>${t.goal}</p><div class="heroBottom">${btn('start '+d,icon(n===4?'repeat':'play',17,n!==4)+(n===4?'Review lesson':n?'Resume lesson':'Start lesson'),'whitebtn')}<span>${icon('clock',17)}20 min</span></div></div><img src="study.webp" alt="" fetchpriority="high"></section>
 ${progress()}${plan(d)}
 <div class="aside"><section class="arena"><div><h2>Speed Math Arena</h2><p>60 seconds. Beat your best.</p>${btn('arena',icon('flash',17,true)+'Play now','violetbtn')}</div><div class="bolt">${bolt}</div></section>
 <div class="card shortcut">${linkRow('errors','notebook','Mistake notebook',Object.keys(s.errors).length+' to retry','rose') }${linkRow('daily '+d,'layers','Daily cards','Vocabulary & banking','green')}</div></div></div>`
}
function linkRow(a,k,title,sub,c='blue'){return btn(a,ic(k,c)+`<span class="fill"><strong>${title}</strong><small>${sub}</small></span>`+icon('right',18),'task')}
function roadmap(){
 return heading('Roadmap','One new topic each day, plus practice and revision.',btn('scrollDay',icon('target',18)+'Find today','soft'))+reschedule()+`<div class="card intro"><div class="between"><b>${done()} of 30 days complete</b><span class="muted">Day ${day()} · ${dates(today)}</span></div>${bar(all()*100/120)}<p>Preview any day. Scheduled lessons unlock at local midnight.</p></div><div class="timeline">${stages.map((name,i)=>{
 const items=syllabus.filter(t=>stage(t.id)===name);
 return `<h2>${name}<small>Days ${items[0].id}–${items.at(-1).id}</small></h2>${items.map(({id:d,name,group})=>{
 let status=count(d)===4?'done':d===day()?'now':d>day()?'locked':'open';
 return `<div class="lineItem ${status}" id="day${d}"><div class="node">${status==='done'?icon('check'):status==='locked'?icon('lock',17):pad(d)}</div>${btn('detail '+d,`<div class="fill"><small>Day ${pad(d)} · ${group}</small><strong>${name}</strong></div><div class="dayend">${d===day()?pill('Today'):d>day()?dates(s.start+d-1):' '+count(d)+'/4'}<div class="stars" aria-label="${info(d).stars} stars">${range(3).map(n=>icon('star',14,n<info(d).stars)).join('')}</div></div>`+icon('right',18),'card dayRow')}</div>`
 }).join('')}`}).join('')}</div>`
}
function dayDetails(d){chosen=d;let t=syllabus[d-1];panel('Day '+pad(d)+' · '+stage(d),`<h2>${t.name}</h2><p>${t.task}</p>${d>day()?`<p class="notice">Opens ${dates(s.start+d-1)}. Explore early without marking this day complete.</p>`:''}${plan(d)}${btn('daily '+d,'Daily vocabulary & banking','soft wide')}`)}
function lessons(d,b,j=0){
 chosen=d;step=b;slide=j;
 let t=syllabus[d-1];
 if(b===2)return startQuiz('daily',d);
 if(b===3)return startQuiz('rev',d);
 let it=examples(d,s.lang)[j],steps=d===1&&s.lang!=='en'?s.lang==='te'?sqTe:sqHi:t.steps;
 let box=b===0?`<div class="formula">${t.rule}</div><p>${steps[j]}</p>${d===1&&j===0?'<div class="dotsquare">'+range(16).map(()=>'<i></i>').join('')+'</div><b>4 × 4 = 16</b>':''}`:`<small>${['Warm-up','Build up','Challenge'][j]}</small>${plot(it.d)}${it.table?gridTable(it.table):''}<h2>${it.p}</h2><div class="formula">${it.a}</div><p>${it.why}</p>`;
 panel(tasks[b],`<div class="between"><b>Day ${pad(d)} · ${t.name}</b><span class="muted">${j+1} / 3</span></div>${bar((j+1)*100/3)}<section class="learnbox" id="flash">${box}</section>
 <div class="between">${j>0?btn('slide -1','Previous','soft'):ico('settings','lang','Language settings')}${btn(j===2?'finishStep':'slide 1',j===2?(b?'Start practice':'View examples'):'Next','primary')}</div>`)
}
function daily(d){
 let [root,word,sy,ant,idiom,mean]=words[d-1],item=banking[(d-1)%10];
 panel('Daily cards · Day '+pad(d),`<div class="learnbox left"><small>Root · ${root}</small><h2>${word}</h2><p>Similar meaning · ${sy}<br>Opposite · ${ant}</p><b>${idiom}</b><p>${mean}</p></div><details class="card"><summary>${item[0]}</summary><p><b>${item[1]}</b> · ${item[3]}</p></details><h3>Current affairs notebook</h3><details class="card"><summary>Archive · June 2026 policy</summary><p>The MPC retained the 5.25% repo rate at its 3–5 June 2026 meeting. Treat this as a historical decision. Check the latest release for today’s rate.</p><a target="_blank" rel="noopener" href="https://www.rbi.org.in/scripts/BS_ViewBulletin.aspx?Id=24239">RBI Bulletin · 22 June 2026</a></details><p>Check a dated release from <a target="_blank" rel="noopener" href="https://www.rbi.org.in/">RBI</a> or <a target="_blank" rel="noopener" href="https://www.pib.gov.in/">PIB</a>. Summarise who did what, when and why. These notes stay on this device.</p><textarea id="note" rows="4" maxlength="900" placeholder="Date, source and one key fact" aria-label="Current affairs notes">${esc(s.notes[d]||'')}</textarea>${btn('note '+d,'Save note','primary wide')}`)
}
function settings(){
 panel('Study preferences',`<p>${badge()} · ${s.xp} XP</p><label>First name (optional)<input id="nickname" maxlength="18" placeholder="Your name" value="${esc(s.nick||'')}" autocomplete="off"></label><label>Exam goal<select id="exam">${['All bank exams','IBPS PO','IBPS Clerk (CSA)','SBI PO','SBI Clerk','RRB PO','RRB Clerk','RBI Assistant'].map(x=>`<option ${s.exam===x?'selected':''}>${x}</option>`).join('')}</select></label><p class="micro">Your goal labels the practice screen. The 30-day core is shared across exams.</p>
 <label>Maths explanations<select id="language">${[['en','English'],['te','తెలుగు · Telugu'],['hi','हिन्दी · Hindi']].map(([k,x])=>`<option value="${k}" ${s.lang===k?'selected':''}>${x}</option>`).join('')}</select></label><p class="micro">Includes the first lesson and explanations for squares and cubes. Other topics use English.</p>
 <div class="between"><b>AMOLED dark mode</b>${btn('theme',s.dark?'On':'Off','soft')}</div>
 <h3>Weekly streak freeze</h3><p>${streak().available?'Available':'Used this week'} · One missed day per Monday–Sunday week is covered automatically. Study days count once per date.</p><p class="micro">Progress stays in this browser or app. Clearing its data removes your records.</p>${btn('saveSettings','Save preferences','primary wide')}`
)
}
let practiceGroup='All',vaultType='Formulas',chartType='Squares',tableNum=12,flashIndex=0,fShown=false;
function practice(){
 let groups=['All','Speed maths','Quant','Reasoning','English','Banking'];
 return heading('Practice',s.exam+' · Choose a topic or a timed test.',btn('arena',icon('flash',19,true)+'Speed Math Arena','violetbtn'))+resume()+`<div class="grid2"><section class="card shortcuts">${linkRow('errors','notebook','Mistake notebook',Object.keys(s.errors).length+' to retry','rose') }${linkRow('flash','layers','Speed flashcards','Squares, cubes & fractions','green')}</section><section class="card shortcuts">${linkRow('mock','timer','Mock tests','Sectional or full · Learn or exam','purple') }${linkRow('daily '+day(),'book','Daily cards','Vocabulary & banking','orange')}</section></div><div class="card more">${linkRow('extendMenu','target','Extended practice','30 extra questions · Puzzles, charts, English & more','blue')}</div><div class="between subheading"><h2>Topic drills</h2>${pill('30 topics')}</div>${tabs(groups,practiceGroup,'group')}<div class="grid2">${syllabus.filter(t=>practiceGroup==='All'||t.group===practiceGroup).map(t=>btn('drill '+t.id,ic('Practice',colors[(t.id-1)%4])+`<span class="fill"><strong>${t.name}</strong><small>${t.group} · ${Math.min(10,sizeFor(t.id))} questions</small></span>`+icon('right',17),'card task')).join('')}</div>`
}
function tabs(items,val,cmd){return `<div class="tabs">${items.map((x,i)=>btn(cmd+' '+i,x,x===val?'selected':'',`aria-pressed="${x===val}"`)).join('')}</div>`}
function vault(){
 return heading('Formula vault','Find a trick, save a formula or look up a number.',btn('flash',icon('layers',18)+'Flashcards','soft'))+`<div class="search">${icon('search')}<input id="search" aria-label="Search formulas and charts" placeholder="Search topics, formulas or numbers" value="${esc(term)}" type="search"></div>${tabs(['Formulas','Quick charts','Bookmarks','My notes'],vaultType,'vaulttab')}<div id="vresults">${vaultResults()}</div>`
}
function vaultResults(){
 const match=t=>String(t).toLowerCase().includes(term.toLowerCase().trim());
 if(vaultType==='My notes'){let l=Object.entries(s.notes).filter(([d,t])=>t&&match(t));return l.map(([d,t])=>`<article class="card formulaCard"><div class="between"><strong>Day ${d} · Current affairs</strong>${btn('daily '+d,'Edit','soft')}</div><p class="break">${esc(t)}</p></article>`).join('')||empty('No matching notes','Add a dated current affairs note from Daily cards.',btn('daily '+day(),'Daily cards','soft'))}
 if(vaultType==='Quick charts'){
   let names=['Squares','Cubes','Tables','Fractions'],c=names.indexOf(chartType),rows=[50,20,20,19][c],k=range(rows,c===3?2:1).map(n=>c===0?[n+'²',n*n]:c===1?[n+'³',n**3]:c===2?[tableNum+' × '+n,tableNum*n]:['1/'+n,pct(n)]).filter(t=>match(t.join(' ')));
   return `<div class="card intro">${tabs(names,chartType,'chartType')}${c===2?`<label>Table<select id="tableNum">${range(30,1).map(n=>`<option ${n===tableNum?'selected':''}>${n}</option>`).join('')}</select></label>`:''}${c===3?'<p>Percentages rounded to two decimal places.</p>':''}<div class="chartRows">${k.map(([a,b])=>`<div><span>${a}</span><b>${b}</b></div>`).join('')||'No matching values'}</div></div>`
 }
 let data=[...syllabus,...extra.map(e=>({id:e.d,name:e.name,rule:e.rule,group:e.group,steps:[e.p,e.why]}))].filter(t=>(vaultType!=='Bookmarks'||s.bookmarks.includes(t.id))&&match([t.name,t.group,t.rule,...t.steps].join(' ')));
 return data.length?`<div class="grid2">${data.map(t=>`<article class="card formulaCard"><div class="between"><div><small class="muted">${t.id>30?'Extra':'Day '+pad(t.id)} · ${t.group}</small><h3>${t.name}</h3></div>${ico('bookmark '+t.id,'mark',s.bookmarks.includes(t.id)?'Remove bookmark':'Bookmark '+t.name,22,s.bookmarks.includes(t.id))}</div><div class="rule">${t.rule}</div><details><summary>How to use it</summary><p>${plot(t.id)}${t.steps.join(' ')}</p>${t.id>30?btn('drill '+t.id,'Try question','soft'):btn('lesson '+t.id+' 1','Solved examples','soft')}</details></article>`).join('')}</div>`:empty(term?'No results':'No bookmarks yet',term?'Try a shorter term or change the tab.':'Tap the ribbon on a formula to save it.')
}
function empty(title,msg,action=''){return `<div class="card empty">${ic('book')}<h3>${title}</h3><p>${msg}</p>${action}</div>`}
function flashcards(reset=false){
 if(reset){flashIndex=0;fShown=false}
 const it=make([1,2,31][room],flashIndex,s.lang);
 panel('Speed flashcards',tabs(['Squares','Cubes','Fractions'],['Squares','Cubes','Fractions'][room],'flashType')+btn('flip',`<small>${flashIndex+1} / ${[30,20,19][room]}</small><div class="big">${fShown?it.a:it.p}</div><span>${fShown?it.why:'Tap to reveal'}</span>`,'learnbox flip wide')+`<div class="between">${btn('nextFlash -1','Previous','soft') }${btn('nextFlash 1','Next card','primary')}</div>`)
}
function errkey(it){return it.d+'~'+it.p+'~'+JSON.stringify(it.table||[])}
function errors(){
 let list=Object.values(s.errors),ids=[...new Set(list.map(e=>e.item.d))];
 panel('Mistake notebook',!list.length?empty('You’re all caught up','Incorrect and skipped questions will appear here.',btn('drill 1','Practise squares','primary')):`<p>${list.length} to retry. A correct answer clears the item.</p>${btn('retry 0','Retry mistakes','primary wide')}${ids.map(d=>`<div class="between"><h3>${topic(d)}</h3>${btn('retry '+d,'Retry topic','soft')}</div>${list.filter(e=>e.item.d===d).map(({item:t,given})=>`<details class="card errorRow"><summary>${t.p} · ${given===null?'Skipped':'Incorrect'}</summary>${plot(t.d)}${t.table?gridTable(t.table):''}<p>Your answer · ${given??'Skipped'}<br>Correct answer · <b>${t.a}</b></p>${t.why}</details>`).join('')}`).join('')}`)
}
function arena(){
 let types=['Squares Sprint','Fraction Dash','Addition Blitz'],ids=[1,31,32];
 panel('Speed Math Arena',tabs(['Solo','Local 1v1'],mode==='solo'?'Solo':'Local 1v1','mode')+`<p>60 seconds per player. ${mode==='solo'?'Try for a new personal best.':'Take turns on this device with the same questions.'} Earn 10 points per hit. Every 3 correct answers raise your multiplier, up to ×5.</p><div class="card shortcuts">${types.map((x,i)=>linkRow('race '+ids[i],['flash','layers','timer'][i],x,['Squares 1–30','Fractions 1/2 to 1/20','Two-digit addition'][i],colors[i])).join('')}</div><h3>Personal bests · Solo</h3>${types.map((x,i)=>`<div class="between lrow"><span>${x}</span><b>${s.records[ids[i]]??'—'} pts</b></div>`).join('')}`)
}
function mock(){
 panel('Mock tests',`<label>Test length<select id="paper"><option value="0">Full prelims · 100 questions</option><option value="1">English · 30 questions</option><option value="2">Numerical ability · 35 questions</option><option value="3">Reasoning · 35 questions</option></select></label><label>Mode<select id="pacing"><option value="exam">Exam · 20 minutes per section</option><option value="learn">Learning · Untimed with hints</option></select></label><p>Clerk prelims practice using IBPS CSA XV and SBI Junior Associate timing. These original questions cover the starter syllabus.</p><p>+1 correct, −0.25 incorrect, 0 blank. In Exam mode the timer runs even when closed. Once a section ends, its answers are locked.</p>${btn('beginMock','Start test','primary wide')}`)
}
function sheet(which){
 let englishQ=shuffle(range(30)).map(i=>make(27,i)),quant=shuffle([14,15,16,17,18,19,20,21,22,23,29,10].flatMap((d,j)=>pack(d,j===11?2:3,s.lang))),reason=shuffle([24,25,26].flatMap((d,i)=>pack(d,i===2?11:12)));
 let qs=[englishQ,quant,reason].map((items,i)=>({items,name:['English','Numerical ability','Reasoning'][i]}));return which?[qs[which-1]]:qs
}
function analytics(){
 let log=s.log,answered=log.filter(a=>a.res!==0),correct=log.filter(a=>a.res===1).length,acc=answered.length?correct/answered.length*100:0,avg=l=>l.length?round(l.reduce((x,a)=>x+a.ms,0)/l.length/1000):0;
 let results=range(7,today-6).map(day=>{let a=answered.filter(t=>t.day===day);return {acc:a.length?100*a.filter(x=>x.res===1).length/a.length:0,t:avg(a),n:a.length,day}});
 let weak=[...new Set(log.map(x=>x.d))].map(d=>{let arr=log.filter(x=>x.d===d);return {d,n:arr.length,p:Math.round(100*arr.filter(x=>x.res===1).length/arr.length)}}).sort((a,b)=>a.p-b.p);
 let score=Math.round(.55*acc*Math.min(1,answered.length/100)+.35*100*all()/120+.10*Math.min(1,45/(avg(answered)||1))*Math.min(1,answered.length/100));
 return heading('Analytics','Based on up to 5,000 recent questions.')+`<div class="metricRow">${[['Accuracy',answered.length?Math.round(acc)+'%':'—'],['Time / answer',answered.length?avg(answered)+'s':'—'],['Attempted',answered.length],['Skipped',log.length-answered.length]].map(([x,y])=>`<div class="card metric"><small>${x}</small><h2>${y}</h2></div>`).join('')}</div><div class="grid2"><section class="card intro"><h2>Last 7 days</h2><div class="legend"><i></i>Accuracy (%) <i></i>Time (seconds)</div><div class="graph">${results.map(({acc,t,n,day})=>`<div><div class="cols"><i style="height:${acc}%"><b>${n?Math.round(acc):''}</b></i><i style="height:${100*t/Math.max(1,...results.map(x=>x.t))}%"><b>${n?Math.round(t):''}</b></i></div><small>${dates(day).split(' ')[0]}</small><div class="values">${n?Math.round(acc)+'%<br>'+Math.round(t)+'s':'—'}</div></div>`).join('')}</div><p class="micro">Each colour has its own scale. Skips are excluded.</p></section><section class="card intro"><h2>Readiness score</h2><div class="center">${ring(score,'Practice',120)}</div><p class="micro">55% accuracy, 35% course progress and 10% pace against 45 seconds per answer. Accuracy and pace build to full weight at 100 attempts. This is a study indicator.</p></section></div>
 <section class="card intro"><h2>Topics to revisit</h2><p>Lowest correct share first, including skips.</p>${weak.slice(0,5).map(x=>btn('drill '+x.d,`<div class="fill"><b>${topic(x.d)}</b>${bar(x.p)}</div><span>${x.p}% · ${plural(x.n,'item')}</span>`+icon('right',17),'task')).join('')||btn('drill 1','Try a first drill','primary')}</section><section class="card intro"><h2>Weekly rank · ${badge()}</h2><p>${xpWeek()} XP since Monday. Beginner 0 · Clerk Ready 150 · PO Level 350 · Speed Master 650.</p>${bar(xpWeek()/6.5)}</section>`
}
let pendingStart=null,autoNext,lastResult,focused=false;
const examLike=r=>r.kind==='exam'||r.kind==='learn';
function section(r){return r.sections?.[r.part]}
function startQuiz(kind,d,qs,sections,player=0){
 if(s.session){pendingStart=()=>startQuiz(kind,d,qs,sections,player);panel('Session in progress',`<p>Resume ${s.session.name} or finish it and save unanswered questions as skips.</p>${btn('resume','Resume session','primary wide') }${btn('replace','Finish and start new','soft wide')}`);return}
 if(modal.open)close();
 let seconds=0,name='';
 if(kind==='daily'||kind==='drill'){qs=pack(d,10,s.lang);seconds=300;name=topic(d)}
 if(kind==='rev'){
  let days=d===1?[1]:[1,3,7,14].filter(g=>d>g).map(g=>d-g),pool=shuffle(days.flatMap(k=>pack(k,5,s.lang)));
  qs=pool.slice(0,5);seconds=120;name='Quick revision'
 }
 if(kind==='extra'){name='Extended practice'}
 if(kind==='retry'){name='Retry mistakes';qs=shuffle(Object.values(s.errors).filter(e=>!d||e.item.d===d).map(e=>e.item));if(!qs.length){toast('All caught up');return}}
 if(kind==='arena'){seconds=60;name=(player?'Player '+player+' · ':'')+(d===1?'Squares Sprint':topic(d));if(!qs)qs=range(6).flatMap(()=>pack(d,60,s.lang));if(player===1)duel={qs,d}}
 if(sections){qs=sections.flatMap(a=>a.items);let n=0;sections=sections.map(a=>{let st=n;n+=a.items.length;return {name:a.name,start:st,end:n}});name=kind==='exam'?'Exam mode':'Learning mode';if(kind==='exam')seconds=1200}
 let now=Date.now();
 session=s.session={name,kind,d,index:0,qs,seconds,started:now,at:now,answers:{},visited:{0:true},flags:{},ms:{},sections,part:0,points:0,combo:0,top:0,player,deadline:seconds?now+seconds*1000:null,feedback:false,paused:0};
 view='quiz';save();window.scrollTo(0,0);quizUI();clockOn()
}
function timeLeft(r){return r.paused||Math.max(0,(r.deadline||0)-Date.now())}
function elapsed(r){return Math.max(0,(r.deadline&&!r.paused?Math.min(r.deadline,Date.now()):Date.now())-r.at)}
function bill(r){if(!r.feedback){r.ms[r.index]=(r.ms[r.index]||0)+elapsed(r)}r.at=Date.now()}
function clockOn(){clearInterval(quizTime);quizTime=setInterval(tick,150);tick()}
function tick(){
 let r=session;if(!r||view!=='quiz')return;
 let t=timeLeft(r);
 if(r.seconds&&t<=0){if(modal.open)close();if(r.kind==='exam'&&r.part<r.sections.length-1)nextSection(true);else finishQuiz(true);return}
 let el=$('#time');if(el&&r.seconds){el.textContent=fmt(Math.ceil(t/1000));el.classList.toggle('low',t<11000)}
 let a=$('#live');if(a)a.textContent=(((r.ms[r.index]||0)+(r.feedback?0:elapsed(r)))/1000).toFixed(1)+'s';
}
function quizUI(){
 let r=session,i=r.index,it=r.qs[i],exam=examLike(r),fast=r.kind==='arena',seg=section(r),a=r.answers[i],feedback=r.feedback,correct=a===it.a;
 let total=seg?seg.end-seg.start:r.qs.length,n=seg?i-seg.start:i;
 $('#header').innerHTML='';app.className='shell quizShell';
 let speed=Object.keys(r.answers).filter(k=>r.answers[k]!=null),avg=speed.length?round(speed.reduce((x,k)=>x+(r.ms[k]||0),0)/speed.length/1000)+'s':'—';
 let status=fast?`<b>${r.points} pts · ×${Math.min(5,1+Math.floor(r.combo/3))}</b>`:`<b>Question ${n+1} / ${total}</b>`;
 app.innerHTML=`<div class="between quiztop">${ico('exit','close','Leave session')}<strong>${r.name}</strong><div class="countdown">${icon('timer',19)}<span id="time">${r.seconds?fmt(Math.ceil(timeLeft(r)/1000)):'Untimed'}</span></div></div>
 <section class="card quiz"><div class="between">${status}<span class="row streakLabel">${exam?icon('flag',16)+' '+Object.values(r.flags).filter(Boolean).length+' marked':flame+r.combo+' streak'}</span></div>${bar(fast?Math.min(100,100*r.combo/15):(n+1)/total*100)}
 <div class="between muted qmeta"><span>${seg?seg.name:topic(it.d)}</span><span id="live">0.0s</span><span>Avg ${avg}</span></div>
 <div id="question" class="question">${plot(it.d)}${it.table?gridTable(it.table):''}<div class="${it.p.length<=10?'big':'wordQ'}">${it.p}</div></div>
 ${r.kind==='learn'?`<details><summary>Show hint</summary><p>${it.d===27?'Read for meaning. Remove the options that fail the grammar or contradict the passage.':syllabus[it.d-1].rule}</p></details>`:''}
 <div class="choices ${it.o.some(o=>o.length>15)?'longchoices':''}">${it.o.map((o,j)=>btn('answer '+j,`<small>${'ABCD'[j]}</small><b>${o}</b>${feedback&&o===it.a?icon('check',18):''}`,`choice ${feedback&&o===it.a?'correct':a===o?feedback?'incorrect':'chosen':''}`,feedback?'disabled':'')).join('')}</div>
 ${feedback&&!fast?`<section role="status" class="explain ${correct?'yes':''}"><strong>${correct?'Correct':a===null?'Skipped':'Incorrect'} · ${it.a}</strong><p>${it.why}</p></section>`:''}
 <div class="quizBtns">${exam?`${btn('flag',icon('flag',16,!!r.flags[i])+(r.flags[i]?'Unmark':'Mark for review'),'soft') }${btn('clear','Clear','plain')}${btn('move 1',n===total-1?'Review section':'Save & next','primary')}`:feedback?fast?'':btn('next',i===r.qs.length-1?'View results':'Next question','primary wide'):btn('skip','Skip question','soft wide')}</div>
 ${exam?`<div class="palette" id="palette"><div class="between"><h3>${seg.name}</h3><span>${Object.keys(r.answers).filter(k=>+k>=seg.start&&+k<seg.end&&r.answers[k]!=null).length} answered</span></div><div class="numbers">${range(total,seg.start).map(k=>btn('jump '+k,k-seg.start+1,(i===k?'here ':'')+(r.flags[k]?'flagged':r.answers[k]!=null?'answered':r.visited[k]?'seen':''),'aria-label="Question '+(k-seg.start+1)+(r.flags[k]?' marked':'')+(r.answers[k]!=null?' answered':'')+'"')).join('')}</div><div class="legend keys"><span>Not visited</span><span class="seen">Visited</span><span class="answered">Answered</span><span class="flagged">Marked</span></div>${btn('submit',r.part===r.sections.length-1?'Submit test':'Finish section','primary wide')}</div>`:''}</section>`;
 if(feedback&&!fast)requestAnimationFrame(()=>$('.quizBtns')?.scrollIntoView({block:'nearest',behavior:'smooth'}))
}
function answer(j){
 let r=session;if(!r||r.feedback)return;if(r.seconds&&!timeLeft(r)){tick();return}
 let i=r.index,t=r.qs[i],a=j===-1?null:t.o[j];bill(r);r.answers[i]=a;
 if(!examLike(r)){r.feedback=true;let hit=a===t.a;if(!r.player&&!hit)s.errors[errkey(t)]={item:t,given:a};
 r.combo=hit?r.combo+1:0;r.top=Math.max(r.top,r.combo);if(hit)r.points+=10*Math.min(5,1+Math.floor((r.combo-1)/3))}
 save();quizUI();if(r.kind==='arena'){clearTimeout(autoNext);autoNext=setTimeout(()=>{if(view==='quiz'&&session===r)advance()},r.answers[i]===t.a?220:420)}
}
function advance(){let r=session;if(!r||!r.feedback)return;if(r.index===r.qs.length-1){finishQuiz();return}jump(r.index+1)}
function jump(idx){let r=session;bill(r);r.index=idx;r.visited[idx]=true;r.feedback=false;save();quizUI();window.scrollTo(0,0)}
function nextSection(auto=false){let r=session;bill(r);r.part++;r.deadline=r.seconds?(auto?r.deadline:Date.now())+r.seconds*1000:null;r.index=section(r).start;r.visited[r.index]=true;r.at=auto?r.deadline-r.seconds*1000:Date.now();save();quizUI();window.scrollTo(0,0);toast(section(r).name+' section')}
function submitCheck(){let r=session,seg=section(r);let left=range(seg.end-seg.start,seg.start).filter(i=>r.answers[i]==null).length;
 panel('Finish '+seg.name+'?',`<p>${plural(left,'question')} unanswered. Marked answers count if selected. You cannot return to this section.</p>${btn('confirmSubmit',r.part===r.sections.length-1?'Submit test':'Start next section','primary wide')}${btn('close','Keep working','soft wide')}`)}
function leave(){
 if(!session)return;let r=session;
 panel('Leave this session?',`<p>${['exam','arena'].includes(r.kind)?'The clock keeps running if you leave.':'You can pause and resume from Home.'} Finishing now saves remaining items as skips${r.kind==='arena'?' only for the current question':''}.</p>${btn('close','Keep going','primary wide')}${btn('pause',['exam','arena'].includes(r.kind)?'Leave with timer running':'Pause & save','soft wide')}${btn('end','Finish now','plain wide')}`)
}
function pauseSession(){
 let r=session;bill(r);if(!['exam','arena'].includes(r.kind)&&r.seconds){r.paused=Math.max(1,timeLeft(r));r.deadline=null}
 r.suspended=true;save();clearInterval(quizTime);clearTimeout(autoNext);go(0)
}
function resumeSession(){
 close();let r=session=s.session;if(!r)return go(0);
 if(r.paused){r.deadline=Date.now()+r.paused;r.paused=0}
 if(r.suspended&&!['exam','arena'].includes(r.kind)||!r.seconds)r.at=Date.now();
 r.suspended=false;save();view='quiz';if(r.kind==='arena'&&r.feedback&&timeLeft(r)>0)advance();else quizUI();clockOn();window.scrollTo(0,0)
}
function finishQuiz(timed=false,quiet=false,early=false){
 clearInterval(quizTime);clearTimeout(autoNext);if(modal.open)close();let r=session;if(!r)return;
 bill(r);let c=0,w=0,skip=0,n=0,tm=0,fast=r.kind==='arena',duo=!!r.player;
 let qs=fast?r.qs.slice(0,r.index+1):r.qs;
 qs.forEach((t,i)=>{
 let a=r.answers[i]??null,res=a===null?0:a===t.a?1:-1,ms=r.ms[i]||0;
 if(res===1)c++;else if(res===0)skip++;else w++;
 if(res!==0){n++;tm+=ms}
 if(!duo){
 s.log.push({d:t.d,day:today,res,ms});
 if(res===1)delete s.errors[errkey(t)];else s.errors[errkey(t)]={item:t,given:a}
 }
 });
 s.log=s.log.slice(-5000);let rate=qs.length?Math.round(100*c/qs.length):0,xp=duo?0:2*c;
 if(fast&&!duo)s.records[r.d]=Math.max(s.records[r.d]||0,r.points);
 session=s.session=null;view='page';active=0;
 let prior=s.xp;
 if(n&&!duo){earn(xp);if(!early&&(r.kind==='daily'||r.kind==='rev')&&(timed||r.index===qs.length-1))mark(r.d,r.kind==='rev'?3:2,rate)}
 save();if(quiet)return;
 if(r.player===1){duel={d:r.d,qs:r.qs,score:r.points};render();panel('Pass the phone',`<p>Player 1 scored ${r.points} points. Player 2 gets the same deck and a fresh minute.</p>${btn('second','Start player 2','primary wide')}`);return}
 let resTitle=fast?r.points+' points':examLike(r)?(c-.25*w)+' / '+qs.length+' marks':c+' / '+qs.length+' correct';
 let other=r.opponent??duel?.score;
 let next=!early&&r.kind==='daily'&&n?btn('lesson '+r.d+' 3','Start quick revision','primary wide'):!early&&r.kind==='rev'&&n?btn('nav 1','View roadmap','primary wide'):btn('again','Try again','primary wide');
 lastResult=r;header();app.className='shell';view='results';
 app.innerHTML=`<div class="results"><section class="card intro center"><div class="center">${pill(timed?'Time’s up':r.name)}</div><h1>${resTitle}</h1>${duo?`<h2>${other===r.points?'Draw':other>r.points?'Player 1 wins':'Player 2 wins'}</h2><p>Player 1 · ${other} &nbsp; Player 2 · ${r.points}</p>`:`<p>+${s.xp-prior} XP · ${plural(streak().c,'day')} in your study streak</p>`}<div class="metricRow">${[['Correct',c],['Wrong',w],['Skipped',skip],['Avg time',n?round(tm/n/1000)+'s':'—']].map(([l,v])=>`<div><b>${v}</b><small>${l}</small></div>`).join('')}</div><p>${n?Math.round(c/n*100)+'% accuracy on attempts'+(examLike(r)?'':' · Best combo '+r.top):'Answer at least one question to earn progress.'}</p>${next}${btn('nav 0','Back home','soft wide')}</section>
 <h2>Solutions</h2>${qs.map((t,i)=>`<details class="card errorRow"><summary><span class="${r.answers[i]===t.a?'good':'bad'}">${r.answers[i]===t.a?'✓':r.answers[i]==null?'Skip':'×'}</span> &nbsp;${t.p}</summary>${plot(t.d)}${t.table?gridTable(t.table):''}<p>Your answer · ${r.answers[i]??'Skipped'}<br>Correct · <b>${t.a}</b></p>${t.why}</details>`).join('')}</div>`;
 window.scrollTo(0,0);if(rate>=90&&n>0)confetti()
}

function showFocus(){
 panel('Focus timer',`<div class="center">${tabs(['25 / 5','50 / 10'],s.focus===25?'25 / 5':'50 / 10','focusLen')}<p>${focusBreak?'Take a break':'Focus session'} · ${focusBreak?s.focus/5:s.focus} minutes</p><div class="big" id="pom">${fmt(focusLeft)}</div><div class="row center">${btn('focusPlay',icon(focusRun?'pause':'play',16,true)+(focusRun?'Pause':'Start'),'primary') }${btn('focusReset','Reset','soft')}</div>${btn('sound',icon('audio',18)+(focusSound?'Ambient sound on':'Ambient sound off'),'soft wide')}<p class="micro">You can close this panel and keep studying. Leave the app open for alerts.</p></div>`)
}
function toggleNoise(){
 if(focusSound){focusSound.close();focusSound=null;return}
 try{let ctx=new AudioContext(),buf=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate),a=buf.getChannelData(0);let v=0;for(let j=0;j<a.length;j++){v=v*.965+.024*(Math.random()-.5);a[j]=v*.5}let src=ctx.createBufferSource();src.buffer=buf;src.loop=true;src.connect(ctx.destination);src.start();focusSound=ctx}catch{toast('Sound is unavailable on this device')}
}
function focusTick(){
 if(!focusRun)return;focusLeft=Math.max(0,Math.ceil((focusUntil-Date.now())/1000));
 for(const q of ['#miniFocus','#pom'])if($(q))$(q).textContent=fmt(focusLeft);
 if(!focusLeft){focusRun=false;focusBreak=!focusBreak;focusLeft=s.focus*(focusBreak?12:60);if(focusSound)toggleNoise();clearInterval(focusTimer);if($('#pom'))showFocus();else toast(focusBreak?'Focus complete. Start your break.':'Break complete. Ready to study.');if($('#miniFocus'))$('#miniFocus').textContent=focusBreak?'Break ready':'Focus timer'}
}
function focusReset(){clearInterval(focusTimer);focusBreak=focusRun=false;focusLeft=s.focus*60;if($('#miniFocus'))$('#miniFocus').textContent='Focus timer';showFocus()}
function act(cmd){
 let [op,val,b]=cmd.split(' '),a=Number(val);
 switch(op){
 case 'nav':return go(a);
 case 'close':return close();
 case 'settings':return settings();
 case 'theme':s.dark=!s.dark;save();header();if(modal.open&&$('#language')){let el=modal.querySelector('[data-do=theme]');if(el)el.textContent=s.dark?'On':'Off'}break;
 case 'saveSettings':s.nick=$('#nickname').value.trim().slice(0,18);s.lang=$('#language').value;s.exam=$('#exam').value;save();close();render();toast('Preferences saved');break;
 case 'shift':{let n=firstMissed();if(n){s.start=today-n+1;let last=Math.max(...Object.keys(s.activity).map(Number));if(last>0&&last<today-1&&!s.bridges.includes(last))s.bridges.push(last);save();render(true);toast('Day '+n+' moved to today. Your work is saved.')}break}
 case 'scrollDay':$('#day'+day()).scrollIntoView({behavior:'smooth',block:'center'});break;
 case 'detail':return dayDetails(a);
 case 'daily':return daily(a);
 case 'note':s.notes[a]=$('#note').value.trim();save();close();render();toast('Saved in Vault · My notes');break;
 case 'start':return lessons(a,Math.max(0,info(a).bits.indexOf(false)));
 case 'lesson':return lessons(a,+b);
 case 'slide':if(slide+a>=0&&slide+a<=2)lessons(chosen,step,slide+a);break;
 case 'finishStep':mark(chosen,step);render();lessons(chosen,step+1);break;
 case 'group':practiceGroup=['All','Speed maths','Quant','Reasoning','English','Banking'][a];render();break;
 case 'extendMenu':return extensionMenu();
 case 'extend':return extension(a);
 case 'drill':if(a>=33){let e=extra[a-33];return startQuiz('extra',a,[{...e,o:shuffle([e.a,...e.w])}])}return startQuiz('drill',a);
 case 'errors':return errors();
 case 'retry':return startQuiz('retry',a);
 case 'flash':room=0;return flashcards(true);
 case 'flashType':room=a;return flashcards(true);
 case 'flip':fShown=!fShown;return flashcards();
 case 'nextFlash':{let n=[30,20,19][room];flashIndex=(flashIndex+a+n)%n;fShown=false;return flashcards()}
 case 'vaulttab':vaultType=['Formulas','Quick charts','Bookmarks','My notes'][a];term='';render();break;
 case 'chartType':chartType=['Squares','Cubes','Tables','Fractions'][a];$('#vresults').innerHTML=vaultResults();break;
 case 'bookmark':if(s.bookmarks.includes(a)){s.bookmarks=s.bookmarks.filter(v=>v!==a);toast('Bookmark removed')}else{s.bookmarks.push(a);toast('Saved to bookmarks')}save();$('#vresults').innerHTML=vaultResults();break;
 case 'arena':return arena();
 case 'mode':mode=a?'duel':'solo';return arena();
 case 'race':return startQuiz('arena',a,null,null,mode==='solo'?0:1);
 case 'second':startQuiz('arena',duel.d,duel.qs,null,2);session.opponent=duel.score;save();break;
 case 'mock':return mock();
 case 'beginMock':return startQuiz($('#pacing').value,0,null,sheet(+$('#paper').value));
 case 'answer':return answer(a);
 case 'skip':return answer(-1);
 case 'next':return advance();
 case 'exit':return leave();
 case 'pause':return pauseSession();
 case 'resume':return resumeSession();
 case 'end':return finishQuiz(false,false,true);
 case 'replace':finishQuiz(false,true,true);pendingStart();break;
 case 'jump':return jump(a);
 case 'move':if(session.index+1<section(session).end)jump(session.index+1);else $('#palette').scrollIntoView({block:'center'});break;
 case 'flag':session.flags[session.index]=!session.flags[session.index];save();quizUI();break;
 case 'clear':delete session.answers[session.index];save();quizUI();break;
 case 'submit':return submitCheck();
 case 'confirmSubmit':close();if(session.part===session.sections.length-1)finishQuiz();else nextSection();break;
 case 'again':if(lastResult.kind==='extra')return extensionMenu();if(lastResult.player)return arena();if(examLike(lastResult))return mock();if(lastResult.kind==='retry')return errors();return startQuiz(lastResult.kind,lastResult.d);
 case 'focus':showFocus();break;
 case 'focusLen':s.focus=a?50:25;save();focusReset();break;
 case 'focusPlay':focusRun=!focusRun;clearInterval(focusTimer);if(focusRun){focusUntil=Date.now()+focusLeft*1000;focusTimer=setInterval(focusTick,250);focusTick()}else if($('#miniFocus'))$('#miniFocus').textContent='Paused';showFocus();break;
 case 'focusReset':focusReset();break;
 case 'sound':toggleNoise();showFocus();break;
 }
}
document.addEventListener('click',e=>{let b=e.target.closest('[data-do]');if(b&&!b.disabled)act(b.dataset.do)});
document.addEventListener('input',e=>{if(e.target.id==='search'){term=e.target.value;$('#vresults').innerHTML=vaultResults()}});
document.addEventListener('change',e=>{if(e.target.id==='tableNum'){tableNum=+e.target.value;$('#vresults').innerHTML=vaultResults()}});
document.addEventListener('keydown',e=>{if(view!=='quiz'||modal.open||e.repeat||!session)return;
 if('1234'.includes(e.key)&&e.key.length===1){e.preventDefault();answer(+e.key-1)}
 else if(e.key==='Enter'&&session.feedback&&session.kind!=='arena'){e.preventDefault();advance()}
 else if(e.key==='Escape'){e.preventDefault();leave()}
});
let touch;
document.addEventListener('touchstart',e=>{let f=e.target.closest('#question,#flash,.flip,.explain');touch=f?[e.touches[0].clientX,e.touches[0].clientY,f]:null},{passive:true});
document.addEventListener('touchend',e=>{if(!touch)return;let [x,y,f]=touch;touch=null;let dx=e.changedTouches[0].clientX-x;if(Math.abs(dx)<65||Math.abs(e.changedTouches[0].clientY-y)>50)return;
 let dir=dx<0?1:-1;if(f.id==='flash')act('slide '+dir);else if(f.classList.contains('flip'))act('nextFlash '+dir);else if(session&&session.kind!=='arena'){if(examLike(session)){let n=session.index+dir;if(n>=section(session).start&&n<section(session).end)jump(n)}else if(dir>0&&session.feedback)advance();else if(dir>0&&!session.feedback)answer(-1)}
},{passive:true});
window.appBack=()=>{if(modal.open)close();else if(view==='quiz')leave();else if(active!==0||view!=='page')go(0);else return false;return true};
function syncDate(){if(utcday()!==today){today=utcday();if(view==='page'&&!modal.open)render()}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden){syncDate();tick();focusTick()}});
setInterval(syncDate,20000);
save();render();
if('serviceWorker' in navigator&&location.hostname!=='appassets.bankstride.local')navigator.serviceWorker.register('./sw.js').catch(()=>{});


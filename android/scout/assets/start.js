'use strict';
const roots=['home','deals','phone','saved'];
function go(x,root=false){
 if(root){stack=[];}else{S.y=window.scrollY;stack.push(S);if(stack.length>20)stack.shift();}
 S=typeof x==='string'?{p:x}:x;draw();
 if(S.p==='results'&&!S.loaded&&!S.waiting)loadResults(S);
}
function draw(keep=false){
 let y=keep?window.scrollY:0;
 const pages={home,deals,results,calc,plans,topic,unknown,offer:directory,free:directory,picks:directory,help:directory,guide:guidePage,phone,saved:savedPage,recent:savedPage,prefs:prefsPage,notices};
 $('main').innerHTML=pages[S.p]();
 if(S.p==='notices')Promise.all(['OFL','Lucide','Apache','jsoup'].map(name=>fetch(name+'.txt').then(r=>r.text()))).then(arr=>{if($('#license'))$('#license').textContent=arr.join('\n\n');}).catch(()=>{});
 const cat=roots.includes(S.p)?S.p:['results','calc'].includes(S.p)?'deals':S.p==='guide'&&stack.some(x=>x.p==='phone')?'phone':'home';
 $('nav').innerHTML=[['home','compass','Explore'],['deals','shopping-bag','Deals'],['phone','smartphone','Phone'],['saved','bookmark','Saved']].map(([a,i,t])=>btn('root',a,'<span>'+ic(i,22)+'</span>'+t,cat===a?'current':'')).join('');
 if(window.Phone)Phone.sky(S.p==='home');
 window.scrollTo(0,y);
}
window.scoutBack=()=>{
 if($('#suggest')&&$('#suggest').innerHTML){$('#suggest').innerHTML='';$('#q').blur();return true;}
 if(stack.length){S=stack.pop();draw();window.scrollTo(0,S.y||0);return true;}
 if(S.p!=='home'){go('home',true);return true;}return false;
};
window.resumeScout=()=>{if(S.p==='phone'||S.p==='guide')draw(true);};
window.receive=text=>{
 const url=text.match(/https?:\/\/[^\s]+/i);
 const q=url?domain(url[0]):text.trim().slice(0,110);
 go('home',true);
 if(q){$('#q').value=q;showSuggestions(q);toast('Review your search, then tap the arrow.');}
 else toast('Enter a public website name.');
};
function submit(raw,mode='all'){
 const q=domain(raw)||raw.trim().slice(0,112);
 if(!q){if($('#q'))$('#q').focus();return;}
 if(/@|:\/\/|[?=#]|^(?:\w+:|file\.|localhost)|\.(?:onion|i2p|local|lan|test|internal)\b/i.test(q)){toast('Use a public site name or product name only.');return;}
 if(q.length<2){toast('Please enter at least two characters.');return;}
 const dest=route(q,mode);
 if(dest.p==='results'&&dest.q.length<2){toast('Type a longer product name.');return;}
 if(prefs.history){recent=[{q,mode}].concat(recent.filter(r=>r.q.toLowerCase()!==q.toLowerCase())).slice(0,15);put('recent',recent);}
 if($('#q'))$('#q').blur();
 go(dest);
}
function showSuggestions(val){
 let box=$('#suggest');if(!box)return;
 const q=domain(val)||val.trim().slice(0,80),n=norm(q),mode=$('#search').dataset.mode;
 let choices=[];
 if(q&&n&&!/:\/\/|@|[?=#]/.test(q)){
  if(mode!=='deals')for(const id of ids.filter(id=>C[id].keys.some(k=>norm(k).startsWith(n))||id===match(q)).slice(0,3)){
    const c=C[id];if(mode!=='help')choices.push(row('topic',id+'|'+(mode==='offer'||(mode==='all'&&id==='yt')?'offer':'free')+'|'+q,brand(id),c.title));
  }
  if(mode==='help'||mode==='all')for(const g of Object.values(G).filter(g=>g.regex.test(n)||norm(g.title).includes(n)).slice(0,2))choices.push(issue(g.id));
  if(!domain(q)&&q.length>1&&(mode==='all'||mode==='deals')&&!q.includes('://'))choices.push(row('shop',q,'tag','Compare prices for “'+q.slice(0,32)+'”'));
 }
 box.innerHTML=choices.length?list(choices):'';
}
document.addEventListener('submit',ev=>{ev.preventDefault();if(ev.target.id==='search')submit($('#q').value,ev.target.dataset.mode);});
document.addEventListener('input',ev=>{
 const t=ev.target;if(t.id==='q')showSuggestions(t.value);
 if(S.p==='plans'&&t.dataset.plan){S.data[t.dataset.plan]=t.value;$('#annual').innerHTML=annualResult(S.data);}
 if(S.p==='calc'&&t.dataset.k){S.rows[+t.dataset.i][t.dataset.k]=t.value;$('#summary').innerHTML=calcSummary(S.rows);}
});
document.addEventListener('keydown',ev=>{if(ev.key==='Escape')window.scoutBack();});
document.addEventListener('click',ev=>{
 const b=ev.target.closest('[data-a]');
 if(!ev.target.closest('#suggest,#search')&&$('#suggest'))$('#suggest').innerHTML='';
 if(!b)return;
 const a=b.dataset.a,v=b.dataset.v,n=Number(v);
 switch(a){
  case 'back':window.scoutBack();break;
  case 'root':go(v,true);break;
  case 'open':go(v,roots.includes(v));break;
  case 'recent':go('recent');break;
  case 'guide':go({p:'guide',id:v});break;
  case 'topic':{const [id,tab,...rest]=v.split('|');const q=rest.join('|');
   if(q&&prefs.history&&!q.includes('://')&&!/[?@=#]/.test(q)){
     recent=[{q,mode:tab}].concat(recent.filter(r=>r.q.toLowerCase()!==q.toLowerCase())).slice(0,15);
     put('recent',recent);
   }
   go({p:'topic',id,tab,q});break;}
  case 'category':go({p:'topic',id:v,q:S.q,tab:'free'});break;
  case 'alt':go({p:'unknown',q:S.q});break;
  case 'tab':S.tab=v;draw();break;
  case 'identify':identify();break;
  case 'save':save(v);break;
  case 'remove':if(S.p==='recent'){recent.splice(n,1);put('recent',recent);}else{saved.splice(n,1);put('saved',saved);}draw(true);break;
  case 'reopen':if(S.p==='recent')submit(recent[n].q,recent[n].mode);else go({...saved[n]});break;
  case 'clear':recent=[];put('recent',recent);draw();toast('Search history cleared');break;
  case 'toggle':prefs.history=!prefs.history;put('prefs',prefs);if(!prefs.history){recent=[];put('recent',recent);}draw(true);break;
  case 'refresh':draw(true);toast('Readings refreshed');break;
  case 'setting':if(window.Phone)Phone.open(v);else toast('Open Scout on Android to use Settings.');break;
  case 'step':S.done=S.done||[];S.done=S.done.includes(n)?S.done.filter(i=>i!==n):S.done.concat(n);draw(true);break;
  case 'shop':submit(v,'deals');break;
  case 'store':case 'sort':case 'more':case 'reload':
    if(S.waiting){toast('Finishing the current search');break;}
    if(a==='sort'||a==='store')S[a]=v;
    S.partial=false;loadResults(S,a==='more');break;
  case 'extra':S.extra=!S.extra;draw(true);break;
  case 'addPrice':{
   const d=S.visible[n];S.cart=S.cart||[];
   if(!S.cart.some(i=>i.url===d.url)){
    S.cart.push({name:d.store,price:d.price,was:d.was.replace(/[^\d.]/g,''),title:d.title,url:d.url});draw(true);toast('Added to comparison · '+S.cart.length+' selected');
   }else openCalc();break;}
  case 'plans':go({p:'plans',data:{}});break;
  case 'resetPlan':S.data={};draw();break;
  case 'calc':openCalc();break;
  case 'addRow':S.rows.push({name:storeNames[S.rows.length]||'Other'});draw(true);window.scrollTo(0,document.body.scrollHeight);break;
  case 'drop':S.rows.splice(n,1);draw(true);break;
  case 'summary':window.scrollTo(0,0);break;
 }
});
function openCalc(){
 const rows=S.cart||(S.cart=[]);
 if(!rows.length)rows.push({name:'Amazon'},{name:'Flipkart'});
 else if(rows.length===1)rows.push({name:rows[0].name==='Amazon'?'Flipkart':'Amazon'});
 go({p:'calc',rows});
}
draw();

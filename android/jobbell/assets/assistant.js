
'use strict';
// Binary TF-IDF features and one-vs-rest SVM weights from tools/train.py.
function classify(query){
 const model=intentModel,t=' '+query.toLowerCase().replace(/[^a-z0-9ఀ-౿]+/g,' ').trim()+' ';
 const features=new Set(t.trim().split(' ').map(x=>'#'+x));
 for(let n=2;n<=4;n++)for(let i=0;i<=t.length-n;i++)features.add(t.slice(i,i+n));
 let norm=0,sums=model.labels.map(()=>0);
 features.forEach(f=>{
  const w=model.weights[f];if(!Array.isArray(w))return;
  norm+=w[0]*w[0];for(let k=0;k<sums.length;k++)sums[k]+=w[0]*w[k+1]/1000;
 });
 let score=sums.map((x,k)=>model.intercept[k]+x/Math.sqrt(norm||1));
 const best=Math.max(...score);return {intent:model.labels[score.indexOf(best)],score:best};
}
const intentCats=[
 [/railway|\brail\b|\brr[bc]\b|group[ -]?d|రైల్వే|ఆర్ఆర్‌బి/,'Railways'],
 [/\bbanks?\b|banking|ibps|బ్యాంక|బాంక్/,'Banking'],
 [/\bupsc\b|\bias\b|\bcivil services|యూపీఎస్సీ/,'UPSC'],
 [/\bssc\b|ఎస్సెస్సీ/,'SSC'],
 [/\bap\b|andhra|appsc|ఆంధ్ర|ఏపీలో/,'Andhra Pradesh'],
 [/private|corporate|software|ప్రైవేట్/,'Private'],
 [/engineer|b[. ]?tech|\bece\b|ఇంజనీ|బీటెక్/,'Engineering']
];
function respond(query){
 let t=query.trim().toLowerCase(),te=lang==='తెలుగు'||/[ఀ-౿]/.test(t);
 const L=(a,b)=>te?b:a;
 let {intent,score}=classify(t);
 const out=(text,rows=[],tool='',kind='')=>({text,ids:rows.map(r=>r.id),tool,kind,te});
 const category=intentCats.find(([re])=>re.test(t))?.[1];
 const specific=byId[context];
 const dateWord=/deadline|last date|close|closing|when|date|గడువు|తేదీ|ఎప్పుడు/.test(t);
 const tokens=t.replace(/b[. ]tech/g,'btech').replace(/[^a-z0-9]+/g,' ').trim().split(/ +/);
 const stop=new Set(('hi i there current all what how can my give is the in an be days day week weeks this next from to do we should could you any for about find close closes jobs opportunities job positions tell posts make of show are today tomorrow apply list alerts me and please when remind view latest new no exams test exam help which did these qualifications month more will have want need companies open start date available starting ending before soon less graduates upcoming freshers company under next private best last dates openings due now application apps form forms selection ending recruitment send only 2026 2027 notice posts posts details links applications eligibility vacancies vacancy engineering with currently registration free indians india govt government study plan employment some who on a by your work it i am please bank banks banking ap andhra pradesh railway railways rail telugu english ka naku unnaya eppudu chese unda enti one give role roles').split(' '));
 let rows=specific?[specific]:db.filter(j=>!j.unlisted&&(valid(j)||saved(j)||days(j.exam)<99999));
 let mentioned=false;
 
 if(!specific){
   if(category){rows=rows.filter(j=>matchCat(j,category));mentioned=true}
   if(/government|\bgovt\b|ప్రభుత్వ/.test(t))rows=rows.filter(j=>j.cat!=='Private');
   if(/\bibps\b/.test(t))rows=rows.filter(j=>['ibps','notice'].includes(j.src)||j.org==='IBPS');
   if(/group[ -]?d|గ్రూప్ డి/.test(t)){rows=rows.filter(j=>/group[ -]?d/i.test(j.title));mentioned=true}
   if(/civil services|\bias\b|\bcse\b|సివిల్స్/.test(t)){rows=rows.filter(j=>/civil services/i.test(j.title));mentioned=true}
   if(/b[. ]?tech|బీటెక్/.test(t))rows=rows.filter(j=>/b[. ]?tech|\bb\.e\b/i.test(j.qual||''));
   if(/10th|12th|diploma|graduate/.test(t)){let tag=t.match(/10th|12th|diploma|graduate/)[0];rows=rows.filter(j=>(j.qual||'').toLowerCase().includes(tag))}
   const substitutions=[['నాబార్డ్','nabard'],['ఎస్బీఐ','sbi'],['గ్రూప్ డి','group d'],['హైదరాబాద్','hyderabad'],['బెంగళూరు','bengaluru']];
   for(let [a,b] of substitutions)if(t.includes(a))tokens.push(b);
   const orgs=new Set(db.map(j=>j.org.toLowerCase()));
   let strict=new Set(['electronics','electronic','mechanical','electrical','nursing','teacher','police','marketing','developer','assistant','stenographer','security','finance','cybersecurity','railways','civil','management','coordinator','associate','officer','specialist','training','technician','apprenticeship','intern','operator','manager','executive','defence','defense','programmer','accountant','analyst','engineer','data','scientist','navy','naval','army','kurnool','tirupati','visakhapatnam','guntur','nuzvid','kakinada','medical','consultant','faculty','ssc','upsc','nabard','sbi','rbi','ntpc','rrb','appsc','cgl','chsl','clerk','probationary','po','barc','dsc','india post','sebi','canara','insurance','isro','drdo','hyderabad','bengaluru','kakinada','vijayawada','vizag','chennai','remote','pune','mumbai','delhi','stripe','groww','okta','rubrik','apprentice','internship','recruiter','engineering','ece','hr','btech','java','software','constable','police','nurse','graduate']);
   for(let word of new Set(tokens)){
     if(word.length<2||stop.has(word)||/^\d+$/.test(word)||word==='ibps'||word==='btech'||word==='civil'&&t.includes('civil services'))continue;
     let clean=word==='vizag'?'visakhapatnam':word==='ece'||word==='electronics'?'electronic':word==='apprenticeship'?'apprentice':word;
     const match=j=>word==='po'?/\bpo\b|probationary officer/.test(indexed(j)):word==='hr'?/\bhr\b|talent acquisition|recruiter|human resources/.test(indexed(j)):['bangalore','bengaluru'].includes(word)?/bengaluru|bangalore/.test(indexed(j)):new RegExp('\\b'+clean+(orgs.has(clean)?'\\b':'')).test(indexed(j));
     if(strict.has(word)||orgs.has(word)||(/[a-z]{4,}/.test(word)&&!['exam','study','registration','fees','salary','document','training','applications','preparation','closing','opening','service','services'].includes(word)&&db.some(j=>j.org.toLowerCase().split(/\s/).includes(word)))){
        rows=rows.filter(match);mentioned=true;
     }
   }
   if(/saved|bookmarks|సేవ్|applied/i.test(t))rows=rows.filter(saved);
   if(/applied|అప్లై చేసిన/.test(t))rows=rows.filter(applied);
 }
 if(/bank of maharashtra/.test(t)&&!specific){rows=rows.filter(j=>j.org==='Bank of Maharashtra');mentioned=true}
 if(/fees?\b|\bpay\b|salary|stipend|జీతం|ఫీజు/.test(t))intent='fee';
 else if(/document|checklist|పత్రాలు/.test(t))intent='docs';
 else if(/remind|notify me|గుర్తు|రిమైండర్/.test(t))intent='remind';
 else if(/exam date|exam schedule|test date|పరీక్ష ఎప్పుడు|పరీక్ష తేదీ/.test(t))intent='when';
 else if(/closing|closes?|last date|deadline|due (?:this|today|tomorrow)|చివరి|గడువు|ముగిసే/.test(t))intent='close';
 else if(/open now|apply today/.test(t))intent='find';
 else if(/start date|start applying|open date|opens|opening soon|upcoming|ప్రారంభ|ఎప్పటి నుంచి/.test(t))intent='open';
 else if(/eligib|qualified|age limit|అర్హ/.test(t))intent='elig';
 else if(/how to apply|apply online|where to apply|apply link|దరఖాస్తు ఎలా/.test(t))intent='how';
 else if(!dateWord&&(/show|job|vacanc|ఉద్యోగా|find/.test(t)||score<-.43&&mentioned)&&!['saved','prep','interview'].includes(intent))intent='find';
 if(/^(?:hi|hello|hey|thanks|హలో|నమస్తే|help)\s*[!.?]*$/i.test(t)&&t.split(' ').length<2)intent='help';
 if(!specific&&!mentioned&&!/[ఀ-౿]/.test(t)&&!(/job|exam|apply|date|when|where|open|register|close|form|new|stud|vacan|notif|help|remind|eligib|salary|fee|pay|docu|applied|saved|certific|appli|interview|shortlist|prep|resume|practic|personal|strategy|age|paper|bookmark|hi\b|thanks|hello/i.test(t)))intent='help';
 if(!specific&&score<-.54&&!mentioned&&!/saved|job|exam|ఉద్యోగ|deadline|remind|help/.test(t)&&intent!=='fee')intent='help';
 rows.sort((a,b)=>rank(b)-rank(a)||byDeadline(a,b));
 const first=rows[0];
 const emptyHint=L('I couldn’t find a match in the current listings. Check the source or try a shorter job name.','ప్రస్తుత జాబితాలో సరిపోలే ఉద్యోగం కనిపించలేదు. సంస్థ పేరు లేదా సంక్షిప్త పేరు ప్రయత్నించండి.');
 const label=first?.org+' · '+first?.title;
 const short=(specific||mentioned&&rows.length===1)?rows.slice(0,1):[];
 const important=L('Check the original notice before applying.','దరఖాస్తు చేసే ముందు అధికారిక ప్రకటన చూడండి.');
 if(!specific&&/^.*(?:saved|bookmarks|సేవ్ చేసిన).*$/.test(t)&&!dateWord)intent='saved';
 if(intent==='help')return out(L('I can find jobs, check deadlines, list documents and build a study plan. Try “NABARD last date” or open a job and tap Ask AI. I work from the listings on this phone.','నేను ఉద్యోగాలు, చివరి తేదీలు, అవసరమైన పత్రాలు, చదువు ప్రణాళిక గురించి చెప్పగలను. ఉదాహరణకు “బ్యాంక్ ఉద్యోగాలు” అని అడగండి.'));
 if(intent==='saved'){
  let list=Object.keys(cfg.saved).map(k=>byId[k]).filter(Boolean).sort(byDeadline);
  if(/applied|అప్లై చేసిన/.test(t))list=list.filter(applied);
  else if(/pending/.test(t))list=list.filter(j=>!applied(j));
  return out(list.length?L(`You have ${list.length} matching jobs in Saved.`, `సేవ్ చేసిన జాబితాలో ${list.length} ఉద్యోగాలు ఉన్నాయి.`):L('No matching saved jobs yet. Tap the bookmark on a job to track it.','ఉద్యోగాన్ని సేవ్ చేయడానికి బుక్‌మార్క్‌పై నొక్కండి.'),list,'saved');
 }
 if(intent==='prep'){
   const n=Math.min(90,+(t.match(/(\d+)[ -]*(?:days?|రోజు)/)?.[1]||7))||7;
   const type=specific?.cat||category;
   const focus=type==='Banking'?L('quantitative aptitude, reasoning and English','గణితం, రీజనింగ్, ఇంగ్లీష్'):type==='Railways'?L('arithmetic, reasoning and general awareness','గణితం, రీజనింగ్, సాధారణ అవగాహన'):type==='UPSC'?L('current affairs, core subjects and aptitude','కరెంట్ అఫైర్స్, ప్రధాన సబ్జెక్టులు, ఆప్టిట్యూడ్'):L('the highest-weight topics from the official syllabus','అధికారిక సిలబస్‌లో ఎక్కువ మార్కులు ఉన్న అంశాలు');
   return out(L(`${n}-day practice plan${type?' for '+type:''}\n\nStart with a timed paper and check the official syllabus. Focus on ${focus}.\n\nDaily · 30 min on your weakest topic, 30 min of timed questions and 15 min reviewing mistakes.\n\n${n>1?'On the last day, redo':'Finish by redoing'} missed questions and check your exam instructions.`,`${n} రోజుల చదువు ప్రణాళిక\n\nమొదట సమయం పెట్టుకొని ఒక మాక్ టెస్ట్ రాయండి. అధికారిక సిలబస్ చూసి ${focus} పై దృష్టి పెట్టండి.\n\nరోజూ 30 నిమిషాలు కష్టమైన అంశం, 30 నిమిషాలు ప్రశ్నల సాధన, 15 నిమిషాలు తప్పుల సమీక్ష చేయండి. చివర్లో తప్పిన ప్రశ్నలు మళ్లీ చేయండి.`),short);
 }
 if(intent==='interview')return out(L('Prepare a 45-second introduction around one project, your contribution and the result. Match two examples from your experience to the job description.\n\nPractice answering “Tell me about a difficult problem you solved. What did you do, and how did you measure the result?”', '45 సెకన్లలో మీ పరిచయం, ఒక ప్రాజెక్ట్‌లో మీ పాత్ర, వచ్చిన ఫలితం చెప్పడం సాధన చేయండి. ఉద్యోగానికి సరిపోయే రెండు ఉదాహరణలు సిద్ధం చేసుకోండి.\n\nమీరు ఎదుర్కొన్న కష్టమైన సమస్యను ఎలా పరిష్కరించారు? ఫలితాన్ని ఎలా కొలిచారు?'),short);
 if(intent==='docs')return out(L('Suggested checklist\n\n• ID and date-of-birth proof\n• Education certificates and marksheets\n• Photo and signature in the required size\n• Applicable category, disability or experience certificates\n• Active email and mobile number\n\nCheck the notice for the exact list. Keep the final form and receipt. Never share OTPs here.','సాధారణంగా సిద్ధం చేసుకోవాల్సినవి\n\n• గుర్తింపు, పుట్టిన తేదీ రుజువు\n• విద్యార్హత పత్రాలు, మార్కుల జాబితా\n• ఫొటో, సంతకం\n• వర్తిస్తే కేటగిరీ, దివ్యాంగత్వం లేదా అనుభవ ధ్రువపత్రాలు\n• ఈమెయిల్, మొబైల్ నంబర్\n\nఖచ్చితమైన జాబితా కోసం ప్రకటన చూడండి. దరఖాస్తు కాపీ, రసీదు భద్రపరచండి.'),short);
 if(intent==='remind'){
  return out(short.length?L('Track this listing to include it in your daily reminders. You can change the timing under Alerts.','ఈ ఉద్యోగాన్ని సేవ్ చేసి రిమైండర్లు పొందండి. సమయం మార్చడానికి Alerts తెరవండి.'):L('Bookmark a job for reminders or choose which categories you want under Alerts. You can also add a job with the + button.','రిమైండర్ల కోసం ఉద్యోగాన్ని సేవ్ చేయండి లేదా Alerts లో కావలసిన విభాగాలను ఎంచుకోండి.'),short,'remind');
 }
 if(intent==='fee')return out(L('Fees and pay can vary by post and category. I don’t have verified amounts for this question. Open the notice and look for “Application fee” or “Pay scale”.','ఫీజు, జీతం పోస్ట్‌ను బట్టి మారుతాయి. సరైన మొత్తం కోసం అధికారిక ప్రకటనలో Application fee లేదా Pay scale చూడండి.'),short);
 if(intent==='how'){
   const steps=L('Open the job below and follow the link to the recruiting organisation. Read the original notice, confirm eligibility and check whether submission is online or offline. Complete the form, verify your details and save the receipt. Then tap Mark applied.','ఉద్యోగం వివరాలు తెరిచి సంస్థ వెబ్‌సైట్‌కు వెళ్లండి. అధికారిక ప్రకటనలో అర్హత, దరఖాస్తు విధానం చూడండి. వివరాలు తనిఖీ చేసి దరఖాస్తు పంపండి. రసీదు దాచుకొని Mark applied నొక్కండి.');
   if(!first)return out(emptyHint);
   return out((short.length&&first.open&&days(first.open)>0?L(`Expected start · ${fdate(first.open,true)}\n\n`,`ప్రారంభం · ${fdate(first.open,true)}\n\n`):'')+steps,rows.slice(0,mentioned?5:1));
 }
 if(intent==='elig'){
   if(mentioned&&!first)return out(emptyHint);
   const qualifiers=first?.qual&&short.length?L(`Listed qualifications for ${label}\n${first.qual}\n\n`,`${label} అర్హతల జాబితా\n${first.qual}\n\n`):'';
   return out(qualifiers+L('I can’t confirm eligibility from a listing alone. Check your degree and branch, marks, age on the cutoff date, category rules and work experience in the full notice.','జాబితా ఆధారంగా అర్హతను ఖచ్చితంగా చెప్పలేను. డిగ్రీ, బ్రాంచ్, మార్కులు, నిర్ణీత తేదీకి వయసు, కేటగిరీ నిబంధనలు, అనుభవం అధికారిక ప్రకటనలో చూడండి.'),short.length?short:rows.slice(0,4));
 }
 if(['when','close','open'].includes(intent)){
  const k={when:'exam',close:'close',open:'open'}[intent];
  const word=L({open:'Application start',close:'Last date',exam:'Exam date'}[k],{open:'ప్రారంభ తేదీ',close:'చివరి తేదీ',exam:'పరీక్ష తేదీ'}[k]);
  if(short.length){
   return out(`${label}\n${word} · ${first[k]?fdate(first[k],true)+(first.time&&k==='close'?' · '+first.time+' IST':''):L('Not listed','వివరాలు లేవు')}${plan(first)||(k==='exam'&&first.examPlan)?L(' (tentative)',' (తాత్కాలికం)'):''}\n${important}`,short,'',k);
  }
  const n=+(t.match(/(\d+)\s*days?/)?.[1]||7);
  rows=rows.filter(j=>{
    let d=days(j[k]);if(!j[k]||d<0||applied(j)&&k!=='exam')return false;
    if(/tomorrow|రేపు/.test(t))return d===1;
    if(/today|ఈరోజు/.test(t))return d===0;
    if(/week|days|soon|ఈ వారం/.test(t))return d<n;
    if(/this month/.test(t))return j[k].slice(0,7)===today.slice(0,7);
    if(/next month/.test(t))return j[k].slice(0,7)===add(today.slice(0,8)+'28',5).slice(0,7);
    return true;
  }).sort((a,b)=>days(a[k])-days(b[k])||rank(b)-rank(a));
  return out(rows.length?L(`${word} · ${rows.length} matches, earliest first. ${important}`,`${word} · ${rows.length} ఫలితాలు. ${important}`):L('No matching dates are listed for that period. Check the recruiting organisation’s notice.','ఆ కాలానికి సరిపోలే తేదీలు కనిపించలేదు. అధికారిక ప్రకటన చూడండి.'),rows,'',k);
 }
 rows=rows.filter(j=>valid(j)&&!applied(j));
 if(/open now|apply today/.test(t))rows=rows.filter(j=>j.open&&days(j.open)<=0&&!plan(j));
 if(/freshers?/.test(t))rows=rows.filter(j=>!j.note&&!/senior|manager/i.test(j.title)&&/junior|entry|trainee|apprentice|intern|associate|assistant/i.test(j.title));
 return out(rows.length?L(`${rows.length} matching ${rows.length===1?'listing':'listings'}${category?' · '+category:''}. ${important}`,`${rows.length} ఉద్యోగాలు కనిపించాయి. ${important}`):emptyHint,rows);
}
function messageMarkup(m,i){
 if(m.mine)return `<div class="msg me">${esc(m.text)}</div>`;
 const jobs=m.ids.map(id=>byId[id]).filter(Boolean);let te=m.te;
 const display=j=>(m.kind&&j[m.kind]?fdate(j[m.kind],true)+(m.kind==='close'&&j.time?' · '+j.time+' IST':'')+(plan(j)||(m.kind==='exam'&&j.examPlan)?' · Tentative':''):summary(j));
 return `<div class="msg"><div class="tag" style="margin-bottom:5px">${ic('ai',16)}JobBell AI</div>${esc(m.text)}${jobs.slice(0,4).map(j=>mini(j,display(j))).join('')}${jobs.length>4?link((te?'అన్నీ చూడండి':'View all')+' ('+jobs.length+')','matches',i,'right'):''}${m.tool==='remind'?`<div class="sp"></div><div class="row wrap">${jobs[0]&&!saved(jobs[0])?button(te?'సేవ్ చేయి':'Save job','track-ai','saved','small',jobs[0].id):''}${button(te?'అలర్ట్స్':'Alert settings','jump-alerts','bell','small light')}</div>`:''}</div>`;
}
function chatPage(){
 const j=byId[context];const te=lang==='తెలుగు';
 const samples=j?(te?['చివరి తేదీ ఎప్పుడు?','అర్హత ఏమిటి?','దరఖాస్తు ఎలా చేయాలి?','గుర్తు చేయి']:['When is the last date?','Am I eligible?','How do I apply?','Remind me']):(te?['బ్యాంక్ ఉద్యోగాలు చూపించు','ఈ వారం ముగిసే ఉద్యోగాలు','రైల్వే ఉద్యోగాలు','అవసరమైన పత్రాలు ఏవి?']:['Show me banking jobs','What closes in the next 7 days?','Find B.Tech jobs in AP','Make a 7-day railway study plan']);
 main.innerHTML=header('JobBell AI',te?'ఫోన్‌లోనే పనిచేస్తుంది':'Offline job assistant',`<div class="row tight">${chip(te?'English':'తెలుగు','lang',false,te?'English':'తెలుగు')}${conversations.length?iconBtn('trash','clearChat','Clear conversation','min'):''}</div>`)+
 `<div id="thread">${!conversations.length?`<div class="intro"><div class="box">${ic('ai',32)}</div><h1>${te?'ఏం తెలుసుకోవాలి?':'What can I help with?'}</h1><p>${te?'ఉద్యోగాలు, చివరి తేదీలు, పరీక్షల గురించి అడగండి.':'Ask about jobs, dates and preparation. I use the listings saved on this phone.'}</p></div><div class="stack" style="margin-top:16px">${samples.map(t=>`<button class="question" data-act="prompt" data-key="${esc(t)}">${esc(t)}${ic('external',17)}</button>`).join('')}</div>`:conversations.map(messageMarkup).join('')}</div>
 <form id="chatForm" class="askbar">
 ${j?`<div class="context between"><span class="ellipsis">${esc(j.org+' · '+j.title)}</span>${iconBtn('x','clearContext','Clear selected job','min')}</div>`:''}
 <div class="field"><input id="question" value="${esc(chatTyping)}" placeholder="${te?'ఉద్యోగాల గురించి అడగండి':'Ask about a job or exam…'}" aria-label="Ask JobBell" maxlength="480" enterkeyhint="send" autocomplete="off"><button class="icon" aria-label="Send" type="submit">${ic('send',21)}</button></div></form>`;
 $('#thread').scrollTop=conversations.length?$('#thread').scrollHeight:0;
}
function sendQuestion(q){
 q=q.trim();if(!q)return;
 const resp=respond(q);
 conversations.push({mine:true,text:q},resp);
 if(conversations.length>36)conversations.splice(0,2);
 chatTyping='';chatPage();const thread=$('#thread'),last=thread.querySelectorAll('.me');
 thread.scrollTop=Math.max(0,last[last.length-1].offsetTop-thread.offsetTop-7);
}


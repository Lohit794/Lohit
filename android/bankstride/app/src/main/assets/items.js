'use strict';
const pick=a=>a[Math.floor(Math.random()*a.length)];
function shuffle(a){let b=[...a]; for(let i=b.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]]} return b}
const range=(n,s=0)=>Array.from({length:n},(_,i)=>s+i);
const plural=(n,w)=>n+' '+w+(n===1?'':'s');
const round=n=>+n.toFixed(2);
const pct=n=>round(100/n)+'%';
const english=`
Each of the branches ___ a manager.|has|have,are,were|Each is singular even though branches is plural.
The results of the test ___ ready now.|are|is,was,has|The plural head noun results takes are.
Neither the clerks nor the officer ___ here today.|is|are,were,have|With neither … nor, the nearer subject officer is singular.
A pair of keys ___ missing today.|is|are,have,were|The subject is one pair.
The manager and the cashier ___ the records daily.|check|checks,checking,has checked|Two distinct people form a plural subject.
The number of forms ___ risen this year.|has|have,are,were|The number is one quantity.
A number of customers ___ waiting now.|are|is,was,has|A number of means several here.
One of my friends ___ at a bank.|works|work,working,have worked|One is the singular head of the subject.
Every receipt and voucher ___ a date.|needs|need,needing,have needed|Every makes the coordinated subject singular.
The information in these files ___ useful.|is|are,have,were|Information is an uncountable singular noun.
Choose a synonym for prudent.|cautious|reckless,noisy,late|A prudent person takes care before acting.
Choose the opposite of scarce.|abundant|rare,limited,meagre|Something abundant is available in large quantities.
A loan that is overdue is ___.|past its due date|newly issued,interest free,fully repaid|Overdue means the scheduled payment date has passed.
She has worked here ___ 2021.|since|for,from,during|Since introduces the starting point of an ongoing period.
The officer insisted ___ checking the signature.|on|at,from,to|Insist on is followed by a noun or an -ing form.
If I ___ you, I would keep a copy.|were|am,will be,have been|Were is the standard hypothetical form here.
Select the correct phrase.|fewer errors|less errors,much errors,few error|Use fewer with a countable plural noun.
The form must ___ before Friday.|be submitted|be submit,submitted,submitting|The passive after a modal uses be plus the past participle.
The branch was closed, ___ we used the ATM.|so|although,unless,whereas|The second clause gives the consequence.
An applicant who is eligible is ___.|qualified to apply|already selected,late to apply,unable to apply|Eligibility means meeting the conditions for consideration.
Which expression means to postpone a decision?|put it off|put it out,bring it up,turn it in|To put something off is to delay it.
Choose the error in “She / do not / need / help.”|do not|She,need,help|Use does not with she and keep need in the base form.
Arrange these events. P. A receipt was printed. Q. The visitor arrived. R. She paid the fee.|Q R P|P R Q,R P Q,Q P R|Arrival comes before payment. The receipt follows payment.
They agreed to ___ the fee for students.|waive|wave,waiver,wave off|Waive means to give up the right to collect a fee.
The manager asked me ___ I had brought my ID.|whether|that,what,which|A reported yes or no question can start with whether.
Read “A second counter opened at noon. The queue then shortened.” What happened first?|A counter opened|The queue shortened,The branch closed,The fee rose|Then signals the second event.
Read “Most requests were digital, but some clients preferred paper.” What follows?|Some preferred paper|All chose paper,None used paper,All chose digital|Some is explicitly stated. Neither extreme follows.
The bank will ___ the amount to your account.|credit|credible,creditor,credibly|Will requires the base form of a verb.
No sooner had the doors opened ___ the crowd entered.|than|when,then,as|No sooner pairs with than.
The auditor found a discrepancy. What did she find?|a mismatch|a discount,a deposit,a signature|A discrepancy is a difference between things expected to agree.
`.trim().split('\n').map(r=>r.split('|'));
const banking=`
Which institution conducts monetary policy in India?|RBI|SEBI,IRDAI,NABARD|The Reserve Bank of India implements monetary policy.
What does CRR stand for?|Cash Reserve Ratio|Credit Reserve Rate,Cash Repo Rate,Current Reserve Ratio|It describes a required cash reserve relative to net demand and time liabilities.
Which is the rate for RBI lending against eligible collateral under repo?|Repo rate|CRR,SLR,Savings rate|Repo is a collateralised liquidity operation. CRR and SLR are ratios.
Which organisation operates UPI?|NPCI|SEBI,IRDAI,IMF|NPCI operates the Unified Payments Interface.
Which code identifies a bank branch for NEFT transfers?|IFSC|PAN,CVV,GSTIN|IFSC stands for Indian Financial System Code.
Which system settles transfers individually in real time?|RTGS|NEFT,NACH,Cheque clearing|RTGS means Real Time Gross Settlement.
What does KYC stand for?|Know Your Customer|Keep Your Cash,Know Your Credit,Key Yield Cost|KYC is used to identify and verify customers.
A fixed deposit normally has which feature?|Agreed term|Unlimited cheques,Equity ownership,No maturity date|The deposit is placed for an agreed duration.
What does NPA mean in lending?|Non-performing asset|National payment account,Net profit adjustment,New personal advance|NPA is an asset classification relating to repayment performance.
Where are CRR cash balances maintained?|With RBI|With SEBI,With merchants,With NPCI|CRR is maintained as a cash balance with the central bank.
`.trim().split('\n').map(r=>r.split('|'));
const words=`cred · believe|credible|believable|implausible|in good faith|honestly
solv · loosen|solvent|able to pay|insolvent|in the red|in debt
port · carry|portable|movable|fixed|carry the day|succeed
dict · say|predict|forecast|retrodict|on the record|officially stated
vis · see|visible|apparent|hidden|in plain sight|clearly visible
bene · good|beneficial|helpful|harmful|a blessing in disguise|a hidden benefit
aud · hear|audible|hearable|inaudible|play it by ear|adapt as you go
tract · pull|attract|draw|repel|draw the line|set a limit
leg · read|legible|readable|illegible|in black and white|in writing
rupt · break|disrupt|interrupt|maintain|break the ice|start a friendly exchange
form · shape|uniform|consistent|varied|by the book|according to the rules
mit · send|transmit|send|withhold|get the message|understand
equ · equal|equitable|fair|unfair|on equal footing|with the same standing
act · do|active|busy|idle|take the plunge|make a bold decision
flex · bend|flexible|adaptable|rigid|bend over backwards|make a great effort
min · small|minimal|slight|substantial|a drop in the ocean|a very small amount
magn · great|magnify|enlarge|shrink|the big picture|the overall situation
fin · end|finite|limited|infinite|at the eleventh hour|at the last moment
struct · build|construct|build|demolish|lay the groundwork|prepare the basics
duc · lead|reduce|decrease|increase|cut corners|skip necessary steps
fac · make|manufacture|produce|destroy|make ends meet|cover basic expenses
clar · clear|clarify|explain|confuse|clear the air|resolve tension
cert · sure|certain|sure|doubtful|beyond doubt|without uncertainty
mov · move|mobile|movable|stationary|get the ball rolling|start an activity
grad · step|gradual|steady|abrupt|step by step|in small stages
val · strength|valid|sound|invalid|hold water|stand up to scrutiny
plic · fold|complicate|entangle|simplify|a tough nut to crack|a difficult problem
pac · peace|pacify|calm|provoke|bury the hatchet|end a dispute
dur · last|durable|lasting|fragile|stand the test of time|remain useful
nov · new|novel|original|familiar|turn over a new leaf|make a fresh start`.split('\n').map(s=>s.split('|'));
function make(d,i=0,lang='en'){
 const k=i%10, v=1+i%9, w=2+(i*7)%13, t=(en,te,hi)=>lang==='te'?te:lang==='hi'?hi:en;
 function item(prompt,ans,why,wrong=[],unit=''){
   const a=String(ans)+unit,opts=new Set([a]);
   for(let x of wrong)if(opts.size<4)opts.add(String(x)+unit);
   if(opts.size<4&&Number.isFinite(+ans)){
     let n=+ans,inc=Math.max(1,Math.floor(Math.abs(n)/15));
     for(let x of shuffle([1,-1,2,-2,inc,-inc,inc+1,-inc-1,10,-10,5,3])){if(opts.size>=4)break;if(n+x>=0||n<0)opts.add(round(n+x)+unit)}
   }
   return {d,p:prompt,a,o:shuffle([...opts]),why};
 }
 function bankrow(row){return item(row[0],row[1],row[3],row[2].split(','))}
 if(d===1||d===5){
   let n=d===1?i%30+1:31+i%20,b=Math.round(n/10)*10,u=Math.abs(b-n),m=b>n?'−':'+';
   const expr=n<11||u===0?`${n} × ${n} = ${n*n}`:n%10===5?`${Math.floor(n/10)} × ${Math.floor(n/10)+1} = ${Math.floor(n/10)*(Math.floor(n/10)+1)}  ·  ${n}² = ${n*n}`:`(${b} ${m} ${u})² = ${b*b} ${m} ${2*b*u} + ${u*u} = ${n*n}`;
   let lead=n<11||!u?t('Multiply the number by itself.','సంఖ్యను అదే సంఖ్యతో గుణించండి.','संख्या को उसी से गुणा करें।'):n%10===5?t('Multiply the tens digit by the next number, then append 25.','పదుల అంకెను దాని తర్వాతి సంఖ్యతో గుణించి చివర 25 చేర్చండి.','दहाई के अंक को अगले अंक से गुणा करके अंत में 25 लिखें।'):t('Use the nearest ten and include the double product.','దగ్గరలోని పదిని తీసుకుని మధ్య పదాన్ని రెండింతలు చేయండి.','निकटतम दहाई लें और बीच में दुगुना गुणनफल रखें।');
   return item(n+'²',n*n,lead+' '+expr,[...shuffle([(n+1)**2,(n-1)**2,n*n+10,n*n+(n>4?-10:2),n*(n+1)]).filter(x=>x>0)]);
 }
 if(d===2){let n=i%20+1;return item(n+'³',n**3,t('Square first, then multiply again.','ముందు వర్గాన్ని కనుగొని మళ్లీ అదే సంఖ్యతో గుణించండి.','पहले वर्ग निकालें, फिर उसी संख्या से गुणा करें।')+` ${n}² × ${n} = ${n*n} × ${n} = ${n**3}`,[(n+1)**3,n**3+10,n**3+Math.max(1,n*3)])}
 if(d===3||d===4){let a=(d===3?1:16)+i%15,b=2+(i*7)%9,h=Math.round(a/10)*10;return item(`${a} × ${b}`,a*b,`${h} × ${b} ${a>=h?'+':'−'} ${Math.abs(a-h)} × ${b} = ${h*b} ${a>=h?'+':'−'} ${Math.abs((a-h)*b)} = ${a*b}`,[a*b+b,a*b+a,a*b+2*b,a*b-1])}
 if(d===6||d===7){let n=(i%(d===6?50:20))+1;return item((d===6?'√':'∛')+(n**(d===6?2:3)),n,d===6?`${n} × ${n} = ${n*n}, so √${n*n} = ${n}.`:`${n} × ${n} × ${n} = ${n**3}, so ∛${n**3} = ${n}.`)}
 if(d===8||d===9||d===31){let n=d===8?2+i%9:d===9?11+i%10:2+i%19;let wrong=shuffle(range(19,2).filter(x=>x!==n)).slice(0,3);return i%2?item(`${pct(n)} ≈ ?`,'1/'+n,`100 ÷ ${n} ≈ ${round(100/n)}.  1/${n} ≈ ${pct(n)}.`,wrong.map(x=>'1/'+x)):item(`1/${n} ≈ ?%`,pct(n),`(1 ÷ ${n}) × 100% ≈ ${pct(n)}.`,wrong.map(pct))}
 if(d===10||d===11){
   let x=12+i*2,b=(d===10?[5,25,125]:[11,15,99])[i%3],z=x*b;
   const parts={5:[10,2],25:[100,4],125:[1000,8],11:[10,1],15:[10,5],99:[100,-1]}[b];
   let [a,y]=parts;
   let way=d===10?`${x} × ${a} ÷ ${y}`:`${x} × ${a} ${y<0?'−':'+'} ${x*Math.abs(y)}`;
   return i%2?item(`${z} ÷ ${b}`,x,(d===10?`${z} × ${y} ÷ ${a} = ${x}. `:'')+`Check by multiplication. ${way} = ${z}.`):item(`${x} × ${b}`,z,way+' = '+z)
 }
 if(d===12){let a=v,b=w;return item(`${100-a} × ${100-b}`,(100-a)*(100-b),`Shortfalls are ${a} and ${b}. 100 × (100 − ${a} − ${b}) + ${a*b} = ${(100-a)*(100-b)}.`)}
 if(d===13){let n=358+i*347,s=n,steps=[n];while(s>9){s=[...String(s)].reduce((a,b)=>a+ +b,0);steps.push(s)}return item('Digital root of '+n+'?',s,'Sum the digits until one remains. '+steps.join(' → '),shuffle(range(9,1).filter(x=>x!==s)))}
 if(d===14){let a=10+v,b=2+i%4;return item(`${a} + ${b*8} ÷ 4 × 3 − 2²`,a+b*6-4,`Square 2 first. Divide ${b*8} by 4, then multiply by 3. ${a} + ${b*6} − 4 = ${a+b*6-4}.`)}
 if(d===15){let a=20+10*v,b=(i%4+2)*10;return item(`Nearest hundred to ${a-0.2} × ${b+0.1}?`,a*b,`Round to ${a} × ${b} = ${a*b}. The exact product is ${round((a-0.2)*(b+0.1))}.`,[a*b-100,a*b+200,a*b+100])}
 if(d===16){let a=v,b=v+1,c=30+5*i;return item(`A and B split ₹${(a+b)*c} in the ratio ${a} : ${b}. How many rupees does ${i%2?'B':'A'} get?`,c*(i%2?b:a),`One part = ${(a+b)*c} ÷ ${a+b} = ${c}. Multiply by ${i%2?b:a} to get ₹${c*(i%2?b:a)}.`)}
 if(d===17){let b=200*(1+i%6),r=5*(1+k),z=b*r/100;return item(`A fee rises from ₹${b} to ₹${b+z}. Find the percentage increase.`,r,`Increase = ₹${z}. Divide by the old fee. ${z} × 100 ÷ ${b} = ${r}%.`,[],'%')}
 if(d===18){let b=1000*(1+i%4),m=b*(120+10*(i%3))/100,ds=5*(1+i%5),z=m*(100-ds)/100,r=round(100*(z-b)/b);return item(`Cost ₹${b}, tag ₹${m}, discount ${ds}%. Find the signed return on cost (− means loss).`,r,`Selling price = ${m} × ${100-ds}/100 = ₹${z}. Return = (${z} − ${b}) × 100 ÷ ${b} = ${r}%.`,[r-5,r+5,-r||10,r+15],'%')}
 if(d===19){let p=(v+1)*10000,r=5+i%11,l=p*r*r/10000;return item(`On ₹${p} at ${r}% p.a. for 2 years, how many rupees more is annual CI than SI?`,l,`Year one interest = ₹${p*r/100}. Interest on that in year two = ${p*r/100} × ${r}/100 = ₹${l}.`)}
 if(d===20){let a=3*(i+2);return item(`Two workers take ${a} and ${2*a} days alone. How many days together?`,2*a/3,`With ${2*a} units of work, their rates are 2 and 1 units per day. ${2*a} ÷ 3 = ${2*a/3} days.`)}
 if(d===21){let a=5*(i+3),b=2*a;return item(`A rider goes out at ${a} km/h and returns over the same route at ${b} km/h. Average in km/h to 2 decimals?`,round(2*a*b/(a+b)),`Equal distances give 2uv/(u+v) = ${2*a*b} ÷ ${a+b} ≈ ${round(2*a*b/(a+b))} km/h.`)}
 if(d===22){let ar=range(6).map(j=>i+2+j*v+j*(j-1)),z=ar[3];ar[3]=i%2?z+3:'?';return item(`${i%2?'Identify the wrong term':'Fill the gap'}. Gaps should grow by 2.\n${ar.join(', ')}`,i%2?z+3:z,`Gaps are ${range(5).map(j=>v+2*j).join(', ')}. The fourth term should be ${ar[2]} + ${v+4} = ${z}.`,i%2?[ar[1],ar[2],ar[4]]:[])}
 if(d===23){let a=v,b=v+2+i%7;return item(`${i%2?'Smaller':'Larger'} root of x² − ${a+b}x + ${a*b} = 0?`,i%2?a:b,`${a} + ${b} = ${a+b}, and ${a} × ${b} = ${a*b}. Factor as (x − ${a})(x − ${b}) = 0. The roots are ${a} and ${b}.`,[i%2?b:a,-b,-a])}
 if(d===24){let [a,b,c]=[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].slice(i%20,i%20+3),r=['>','<','=','Cannot tell'],s=[['>','≥',0],['≤','<',1],['>','<',3],['=','=',2],['≥','≤',3],['=','>',0]][i%6];return item(`${a} ${s[0]} ${b} ${s[1]} ${c}. Compare ${a} with ${c}.`,r[s[2]],['A strict greater sign carries through a same-direction or equal link.','The second link is strictly smaller, so the first value is below the last.','Both links are equal.','The middle value bounds both ends from the same side. Either end could be larger.'][s[2]],r)}
 if(d===25){
   let [a,b,c]=[['pens','tools','gifts'],['cats','pets','animals'],['cars','toys','models'],['books','files','records'],['apples','fruits','snacks']][Math.floor(i/3)%5],r=['Yes','No, contradicted','Not certain','Invalid premises'],j=i%3;
   return item(`Only a few ${a} are ${b}. All ${b} are ${c}. Must this follow?\n${[`Some ${a} are ${c}.`,`All ${a} are ${b}.`,`All ${a} are ${c}.`][j]}`,r[j],['Some of the first group belong to the second, and all of the second belong to the third.','Only a few guarantees that at least one member is outside the second group.','Members outside the second group may or may not be in the third group.'][j],r)
 }
 if(d===26){let n=14+i,x=v+1,y=2+i%4,b=n+1-y;return item(`In a row of ${n} facing north, A is ${x} from the left and B is ${y} from the right. How many sit between?`,b-x-1,`B is at ${n} − ${y} + 1 = ${b} from the left. The gap excludes both people, so ${b} − ${x} − 1 = ${b-x-1}.`)}
 if(d===27)return bankrow(english[i%30]);
 if(d===28)return bankrow(banking[i%10]);
 if(d===29){let n=10+i,a=n*3,b=n*2,c=n*4,z=n*v;let it=item(`By how many accounts does the ${i%2?'larger row total exceed the smaller':'savings total exceed the current total in A alone'}?`,i%2?Math.abs(a+b-c-z):a-b,i%2?`Totals are ${a+b} and ${c+z}. Subtract the smaller from the larger to get ${Math.abs(a+b-c-z)}.`:`For branch A, savings minus current = ${a} − ${b} = ${a-b}.`);it.table=[['Branch','Savings','Current'],['A',a,b],['B',c,z]];return it}
 if(d===30)return make([1,8,14,17,20,22,24,25,27,29][k],i+2,lang);
 if(d===32){let a=15+(i*19)%80,b=11+(i*31)%85;return item(`${a} + ${b}`,a+b,`${a} + ${b-b%10} + ${b%10} = ${a+b}.`)}
 throw Error('Unknown topic '+d)
}
const topic=d=>d>=33?extra[d-33].name:d===31?'Fraction Dash':d===32?'Addition Blitz':syllabus[d-1].name;
const sizeFor=d=>({1:30,2:20,3:15,4:15,5:20,6:50,7:20,8:9,9:10,12:30,13:35,15:25,17:30,24:20,25:15,26:30,27:10,28:10,30:10,31:19,32:60}[d]||20);
function pack(d,len=10,l='en'){return shuffle(range(sizeFor(d))).slice(0,len).map(i=>make(d,i,l))}
const examples=(d,l)=> (d===1?[3,11,28]:d===2?[2,9,16]:d===5?[0,4,17]:d===6?[8,17,27]:d===7?[4,11,16]:d===25?[0,1,2]:d===30?[0,5,9]:d===27?[0,4,2]:[0,3,8]).map(i=>make(d,i,l));


'use strict';
const $=id=>document.getElementById(id),music=$('music'),dataKey="vows.lohit.v1";
let state={step:0,gift:'',verse:'',vow:'',song:'',learned:'',age:0,streak:0},saved=false;
try{let o=JSON.parse(localStorage.getItem(dataKey));if(o&&Number.isInteger(o.step)&&o.step>=0&&o.step<=9){for(let k in state)if(typeof state[k]===typeof o[k])state[k]=typeof o[k]==='string'?o[k].replace(/[<>]/g,''):o[k];saved=state.step>0}}catch{}
if(saved)$('begin').textContent='Continue →'
let playing=false,muted=false,cinema=false,cinTime=0,review=false,clock=0,taskDist=0,near=false,way=[],padX=0,padZ=0,pointer=-1,jump=0,vJump=0,keys={},ctx,soundBuffer,session=0,toasttm,notices=[],idlet=0;
const jobs=[
 [1,'Wake the chip','Switchyard','Connect'],
 [2,'Write the invitation','Poet’s terrace','Write'],
 [3,'Learn the duet','Bell garden','Play duet'],
 [4,'Teach a tiny poet','Sky school','Teach'],
 [5,'Find a wedding gift','Ribbon pier','Pick a gift'],
 [0,'Seat the guests','Cake plaza','Seat guests'],
 [6,'Bring the rings','Vow arch','Exchange vows'],
 [6,'Finish the chip job','Vow arch','Run final test'],
 [6,'Lead the first dance','Vow arch','Dance'],
 [6,'Wedding complete','Vow arch','View memories']
]
let nameGoal=()=>jobs[state.step],dst=()=>pads[nameGoal()[0]],pos=you.pl.position
function save(){try{localStorage.setItem(dataKey,JSON.stringify(state))}catch{}}
function unlock(){
 try{if(!ctx){ctx=new AudioContext();let raw=atob(music.src.split(',')[1]),buf=Uint8Array.from(raw,c=>c.charCodeAt(0));ctx.decodeAudioData(buf.buffer).then(a=>soundBuffer=a).catch(()=>{})}if(ctx.state==='suspended')ctx.resume()}catch{}
}
function playMusic(start=0){if(muted)return;music.currentTime=start;music.volume=.54;music.play().catch(()=>{})}
function padSound(n){if(muted||!ctx||!soundBuffer)return;let p=ctx.createBufferSource(),g=ctx.createGain(),t=ctx.currentTime;p.buffer=soundBuffer;p.connect(g);g.connect(ctx.destination);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.85,t+.014);g.gain.exponentialRampToValueAtTime(.001,t+.45);p.start(t,[2.93,3.4,3.93,4.43][n%4],.48)}
function toast(s){$('toast').textContent=s;$('toast').hidden=false;clearTimeout(toasttm);toasttm=setTimeout(()=>$('toast').hidden=true,2530)}
function resetMove(){pointer=-1;padX=padZ=walking=0;keys={};$('thumb').style.transform='';way=[]}
function closeBox(){$('modal').hidden=true;$('actions').replaceChildren();session++;$('close').hidden=false}
function dialog(tag,title,txt,lock=false){closeBox();resetMove();$('tag').textContent=tag;$('heading').textContent=title;$('copy').innerHTML=txt;$('modal').hidden=false;$('paper').scrollTop=0;$('close').hidden=lock;$('toast').hidden=true;return session}
function el(kind,txt,parent=$('actions'),cls=''){let b=document.createElement(kind);b.textContent=txt;b.className=cls;parent.appendChild(b);return b}
function btn(txt,fn,main=false,parent=$('actions')){let b=el('button',txt,parent,main?'main':'');b.onclick=fn;return b}
const note=()=>{let b=el('div','');b.id='note';return b}
function about(){dialog('Lohit Studios','How to play','You’re Pip, a courier bot. Help Luma and Orbit get married while your team finishes a chip test.<br><br>Drag the stick or use WASD / arrow keys. Tap <strong>Guide me</strong> to walk to the next station. Use the action button or E when you arrive. Tap the ground to jump. Tap your task for a hint.<br><br>A fictional single-player adventure inspired by the EIM-1 report. All dialogue and characters are original.');btn(playing?'Back to the gardens':'Got it',closeBox,true)}
function pause(){dialog('Session paused','Festival menu',state.step+' of 9 tasks complete.');btn('Resume',closeBox,true);btn('How to play',about);btn(eco?'Graphics · Battery saver':'Graphics · Full detail',()=>{eco=!eco;size();pause()});btn('Restart adventure',()=>{dialog('Restart','Start over?','Your current wedding progress will be cleared.');btn('Keep playing',closeBox,true);btn('Start over',()=>{state={step:0,gift:'',verse:'',vow:'',song:'',learned:'',age:0,streak:0};save();music.pause();closeBox();startGame()})})}
function updateQuest(){let [i,title,location,action]=nameGoal();$('at').textContent=state.step<9?'Task '+(state.step+1)+' of 9   /   '+location:'Free roam';$('quest').textContent=title;$('gauge').innerHTML=Array.from({length:9},(_,k)=>'<i class="'+(k<state.step?'done':'')+'"></i>').join('');$('dance').hidden=state.step!==9;
 target.position.set(pads[i][0],.003,pads[i][1]);target.visible=state.step<9;wedding=state.step>=7;party=state.step>=8;pair=wedding?.57:.15}
function finish(msg){closeBox();state.step=min(9,state.step+1);save();updateQuest();padSound(1);toast(msg);idlet=0}
function startGame(){resetMove();$('start').hidden=true;$('hud').hidden=false;playing=true;cinema=false;gameFrames=0;spin=jump=vJump=0;you.pl.rotation.y=pi;let [x,z]=dst(),i=nameGoal()[0];pos.set(x,.047,z);if(i===1)pos.z+=3.49;else if(i===6)pos.z+=2.93;else if(!i)pos.z+=3.6;else {pos.x-=x*.21;pos.z-=z*.21}
 updateQuest();unlock();if(!state.step){dialog('Incoming message  /  Luma','A small change of plans','“Pip, we have one chip test left. Also… Orbit and I are getting married! Can you help us do both? Start at the blinking console.”');btn('Count me in',()=>{closeBox();guide()},true)}
 else toast('Progress restored')}
function hint(){dialog($('at').textContent,nameGoal()[1],['Select the blocks from smallest to largest.','Choose a line for the invitation. Your words will return at the ceremony.','Watch the four lights, then tap the same order. Replay as often as you like.','Teach a small word predictor, then ask it for a line of poetry.','Open a box and choose a gift for the couple.','The agents belong in three groups of five. Match each group to its table.','Choose the promise the couple will make.','Run two independent operations together. Finish the job before the first dance.','Copy the four dance steps to start the party.','You can explore, dance or replay the wedding.'][state.step]);btn(near?nameGoal()[3]:'Guide me',()=>{closeBox();if(near)interact();else guide()},true)}
function sequence(final=false){
 let order=final?[3,1,4,2]:[2,4,1,3],index=1;
 dialog(final?'Kernel • Final check':'Agent Bits  /  Switchyard',final?'Clear the queue':'Route four packets',final?'The guests are dancing in the test logs. Run jobs in numerical order, then choose the fastest schedule.':'“Read the packets in order from <strong>1 to 4</strong>. Our chip can’t send invitations until the buffer is clear.”')
 let row=el('div','',undefined,'row'),tiles=order.map(n=>btn(n,()=>{if(index!==n){msg.textContent='Next packet is '+index+'. Try again.';return}let b=tiles[order.indexOf(n)];b.disabled=true;b.classList.add('on');padSound(n-1);index++;msg.textContent=index===5?'All four packets arrived.':(index-1)+' / 4 delivered';if(index===5){if(!final)finish('Console online · Find the poet');else schedule()}},false,row)),msg=note()
}
function schedule(){dialog('Parallel processing','Two lanes, one test','Read A takes 3 ticks. Read B takes 2. They use separate lanes. Add a 1-tick check after both finish. Which plan is fastest?');btn('A, then B, then check  ·  6 ticks',()=>m.textContent='Can the two reads overlap?');btn('A and B together, then check  ·  4 ticks',()=>finish('Chip test passed in 4 ticks'));btn('Check first, then read  ·  4 ticks',()=>m.textContent='The check needs both results.');let m=note()}
function poetry(){dialog('Agent Quill  /  Poet’s terrace','Finish the invitation','“Meet us where the bridges touch the sky…”<br><br>Choose your second line.');for(let s of ['Bring a spark to light the night.','Leave a seat beside the moon.','Two little stars are sharing one address.'])btn(s,()=>{state.verse=s;finish('Invitations written')})}
function rhythm(dance=false){
 let id=dialog(dance?'Luma & Orbit  /  Finale':'Agent Tempo  /  Bell garden',dance?'Lead the first dance':'Remember the lights',dance?'Mirror the four moves. The guests will follow your lead.':'Watch the pads, then play the same four notes. You can also use keys 1 to 4.')
 let seq=dance?[0,3,1,2]:[2,0,3,1],idx=0,locked=true,seqId=0,row=el('div','',undefined,'row'),buttons=['#ff85a1','#ffe19c','#87efd5','#bbb2ff'].map((c,i)=>{let b=btn(dance?['←','↑','↓','→'][i]:i+1,()=>press(i),false,row);b.style.background=c;b.className='pad';return b})
 let msg=note(),again=btn('Replay',show)
 function flash(n){padSound(n);let b=buttons[n];b.classList.add('hit');setTimeout(()=>b.classList.remove('hit'),335)}
 function show(){locked=true;idx=0;again.disabled=true;let f=++seqId;msg.textContent='Watch…';seq.forEach((n,i)=>setTimeout(()=>{if(id===session&&f===seqId)flash(n)},440+i*602));setTimeout(()=>{if(id===session&&f===seqId){locked=false;again.disabled=false;msg.textContent='Your turn  ·  0 / 4'}},2820)}
 function press(n){if(locked)return;flash(n);if(seq[idx]!==n){idx=0;msg.textContent='Try again · '+seq.map(j=>buttons[j].textContent).join('   ');return}
 idx++;msg.textContent='Your turn  ·  '+idx+' / 4';if(idx===4){if(dance){finish('First dance complete');startCinema(true)}else{state.song='3 1 4 2';finish('Duet recorded')}}}
 music.pause();show()
}
function school(){
 dialog('Agent Sprig  /  Sky school','A poem for tomorrow','“We built a tiny poet. Each lesson teaches it which words can come next. Give it our invitation and four festival poems.”')
 const corpus=[state.verse,'a spark becomes a star beside the moon','our little stars are dancing above the bridges','the moon keeps a seat beside the sky','a star keeps a spark for tomorrow']
 let bars=el('div','',undefined,'row'),bs=corpus.map((_,i)=>el('button',i+1,bars)),msg=el('div','',undefined,'poem'),act=btn('Teach a line',teach,true);bs.forEach(b=>{b.disabled=true;b.style.pointerEvents='none'})
 function paint(){bs.forEach((b,i)=>b.classList.toggle('on',i<state.age));if(state.age)msg.textContent='“'+corpus[state.age-1]+'”';act.textContent=state.age===5?'Ask for a poem':'Teach line '+(state.age+1)+' of 5'}
 function teach(){if(state.age<5){padSound(state.age++);paint();save();return}
 let next={};for(let s of corpus){let arr=s.toLowerCase().replace(/[.,]/g,'').split(' ');arr.forEach((w,i)=>{(next[w]??=[]).push(arr[i+1]||'.')})}
 let words=['a','spark'];while(words.length<11){let l=next[words.at(-1)]||['.'],w=l[Math.floor(Math.random()*l.length)];if(w==='.')break;words.push(w)}
 state.learned=words.join(' ');dialog('Sky school  /  Lesson 5','Sprig’s little poem','The word predictor made this line from your lessons.');el('div','“'+state.learned+'”',$('actions'),'poem');btn('Put it in the guest book',()=>finish('Five lessons complete'),true);btn('Generate another line',teach)}
 paint()
}
function gifts(){dialog('Agent Bow  /  Ribbon pier','Choose a gift','“The rings are ready. What else should the couple unwrap after the dance?”');for(let gift of ['A pocket constellation','A clock with two hearts','A book of unwritten poems'])btn(gift,()=>{state.gift=gift;finish('Gift wrapped · Rings collected')})}
function tables(){dialog('Pip  /  Cake plaza','Set three tables','Fifteen guests need seats. Put the five artists by the stage, five coders by the console and five gardeners by the trees.')
 let choices=['Stage','Console','Trees'],groups=['Coders','Gardeners','Artists'],j=0;
 let msg=note(),bs=choices.map((s,i)=>btn(s,()=>{if(i!==[1,2,0][j]){msg.textContent=groups[j]+' need a different table.';return}bs[i].textContent=groups[j]+'  ·  '+s;bs[i].classList.add('on');bs[i].disabled=true;padSound(i);j++;if(j===3)finish('All 15 guests have seats');else tell()}))
 function tell(){msg.textContent='Where should the '+groups[j].toLowerCase()+' sit?'}tell()
}
function vows(){dialog('Luma & Orbit  /  Vow arch','A promise for two','Choose the line the couple will say together.');for(let vow of ['I’ll save you a seat in every sky.','Whatever changes, let’s keep making things.','I’ll find you after every restart.'])btn(vow,()=>{state.vow=vow;finish('Rings exchanged');startCinema(false)})}
function interact(){if(!playing||cinema||!$('modal').hidden)return;if(!near){if(way.length)resetMove();else guide();return}resetMove();[()=>sequence(),poetry,()=>rhythm(),school,gifts,tables,vows,()=>sequence(true),()=>rhythm(true),album][state.step]()}
function album(){dialog('9 of 9 complete  /  Guest book','Just married!', 'Luma and Orbit unwrapped your gift, <strong>'+state.gift.toLowerCase()+'</strong>. The chip test finished in four ticks.<br><br>“'+state.verse+'”<br>“'+state.vow+'”<br><br>Sprig wrote <strong>“'+state.learned+'”</strong>.');btn('Explore the gardens',closeBox,true);btn('Replay the wedding',()=>{closeBox();startCinema(false,true)});btn('Play again',()=>{pause();$('actions').lastChild.click()})}
let finale=false
function startCinema(isDance,isReview=false){resetMove();cinema=true;cinTime=0;finale=isDance;review=isReview;$('hud').hidden=$('toast').hidden=true;$('cin').hidden=false;you.pl.visible=false;playMusic(isDance?11.25:15.19);$('skip').textContent='Skip →';$('caption').textContent=''}
function stopCinema(){cinema=false;$('hud').hidden=false;$('cin').hidden=true;you.pl.visible=true;updateQuest();if(finale)album();else if(!review)toast('One last chip test before the dance!');else album()}
function sceneShot(dt){cinTime+=dt;let t=cinTime,m=width/height<.9,k=m?1.54:1;
 if(t>(finale?12:10.5)){stopCinema();return}
 let q=smooth(t/10);wedding=true;party=finale||t>7.18;pair=finale?.28:.19+.79*smooth((t-3.3)/2.9)-.72*smooth((t-6.91)/1.63);
 if(finale){shot(.33+sin(t*.59)*1.17,1.48+q*2.68,-18+(5.3+q*6.3)*k,0,1.59+q,-18,m?59:49);$('caption').textContent=t<4?'A first dance for Luma & Orbit':t<8?'“'+state.learned+'”':'Seventeen agents. One perfect night.'}
 else {let ds=7.1-2.89*sin(q*pi)+q*1.4;shot(-.72+1.44*q,1.62+.47*q,-18+ds*k,0,1.6,-18,m?59:46);$('caption').textContent=t<3.23?state.verse:t<7.21?'“'+state.vow+'”':'Luma & Orbit • Just married'}
}

function ground(x,z){
 if(hypot(x,z)<10.82)return true
 for(let [a,b,r] of pads.slice(1)){if(hypot(x-a,z-b)<r-.21)return true;let len=hypot(a,b),along=(a*x+b*z)/len;if(along>10.2&&along<len&&abs(x*b-z*a)/len<1.48)return true}
 return false}
function ok(x,z){if(!ground(x,z))return false;return !pads.slice(0,6).some(([a,b])=>hypot(x-a,z-b)<1.48)}
function guide(){
 let [x,z]=dst(),from=atan2(pos.x,pos.z),to=atan2(x,z),r=hypot(pos.x,pos.z),end=hypot(x,z),pts=[]
 let add=(a,b)=>pts.push([a,b]),polar=(a,r)=>add(sin(a)*r,cos(a)*r)
 if(end&&hypot(x-pos.x,z-pos.z)<6.1){let dx=pos.x-x,dz=pos.z-z,l=hypot(dx,dz);add(x+dx*2.55/l,z+dz*2.55/l)}
 else if(!end&&r<10.55){polar(from,2.47)}
 else if(!end||r>10.55&&abs(atan2(sin(to-from),cos(to-from)))<.38){
 let a=!end?atan2(...pads.slice(1).sort(([u,v],[c,d])=>hypot(pos.x-u,pos.z-v)-hypot(pos.x-c,pos.z-d))[0].slice(0,2)):to
 let I=pads.slice(1).find(([u,v])=>abs(atan2(u,v)-a)<.01),l=hypot(I[0],I[1])
 if(r>l-1.71){let adj=atan2(pos.x-I[0],pos.z-I[1]),diff=atan2(sin(a+pi-adj),cos(a+pi-adj));for(let j=1;j<=8;j++)add(I[0]+2.09*sin(adj+diff*j/8),I[1]+2.09*cos(adj+diff*j/8))}
 polar(a,!end?9.46:l-2.56);if(!end)polar(a,2.47)
 }else{
 if(r>10.42){let I=pads.slice(1).sort(([a,b],[c,d])=>hypot(pos.x-a,pos.z-b)-hypot(pos.x-c,pos.z-d))[0],a=atan2(I[0],I[1]),l=hypot(I[0],I[1])
 if(r>l-1.7){let adj=atan2(pos.x-I[0],pos.z-I[1]),diff=atan2(sin(a+pi-adj),cos(a+pi-adj));for(let j=1;j<=8;j++)add(I[0]+2.22*sin(adj+diff*j/8),I[1]+2.22*cos(adj+diff*j/8))}
 if(r>l-4.3)polar(a,l-3.49);polar(a,9.5);from=a}
 polar(from,5.22);let turn=atan2(sin(to-from),cos(to-from)),M=Math.ceil(abs(turn)/.6);for(let i=1;i<=M;i++)polar(from+turn*i/M,5.22);
 polar(to,10.15);polar(to,end-2.49)
 }
 way=pts
}
function move(dt){let u=padX+(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0),v=padZ+(keys.KeyS||keys.ArrowDown?1:0)-(keys.KeyW||keys.ArrowUp?1:0),power=hypot(u,v),dist=dt*5.72;
 if(power>.12){way=[];u/=max(1,power);v/=max(1,power)}
 else if(way.length){let [x,z]=way[0];u=x-pos.x;v=z-pos.z;let L=hypot(u,v);if(L<=dist+.008){way.shift();dist=L}u/=max(.0001,L);v/=max(.0001,L);power=1}
 else{u=v=power=0}
 if(power>.05){let x=pos.x+u*dist,z=pos.z+v*dist;if(way.length||ok(x,z)){pos.x=x;pos.z=z}else if(ok(x,pos.z))pos.x=x;else if(ok(pos.x,z))pos.z=z
 let d=atan2(u,v)-you.pl.rotation.y;you.pl.rotation.y+=atan2(sin(d),cos(d))*min(1,dt*16)}
 walking=lerp(walking,min(1,power),min(1,dt*15));vJump-=dt*15.5;jump=max(0,jump+vJump*dt);if(!jump)vJump=0;pos.y=.047+jump;spin=max(0,spin-dt);if(spin>0)you.pl.rotation.y+=dt*4;
 let [x,z]=dst();taskDist=hypot(x-pos.x,z-pos.z);near=taskDist<3.04;
 if(near&&way.length){way=[];you.pl.rotation.y=atan2(x-pos.x,z-pos.z)}
}
function tracking(){
 let phone=width/height<.96,cz=phone?7.03:6.21,cy=phone?6.91:5.77
 let [x,z]=dst(),w=phone?.42*(1-smooth((taskDist-2.9)/3.51)):0
 let X=lerp(pos.x,x,w),Z=lerp(pos.z,z,w)
 shot(X,cy,Z+cz,X,.71,Z-1.13,phone?58:48)
}
function worldUI(){
 let [x,z]=dst(),mobile=width/height<1.02;
 let v=V(x,2.69,z).project(cam),ax=(.5+v.x*.5)*width,ay=(.5-v.y*.5)*height
 if(v.z>1){ax=x>pos.x?width:0;ay=height}
 let marker=$('marker'),act=$('act'),off=ax<76||ax>width-76||ay<42||ay>height-90;
 marker.hidden=near||off&&height<500||state.step===9;marker.style.left=clip(ax,78,width-78)+'px';marker.style.top=clip(ay,145,height-127)+'px';let dist=Math.ceil(taskDist)+' m',dir=atan2(x-pos.x,-z+pos.z)
 let arrow=['↑','NE','→','SE','↓','SW','←','NW'][(Math.round(dir*4/pi)+8)%8]
 marker.textContent=(off?arrow+'  ':'')+nameGoal()[2];$('sub').textContent=near?'Ready  ·  '+nameGoal()[3]:arrow+'   '+dist+'   ·   '+(way.length?'Walking…':'Tap for hint')
 act.textContent=near?nameGoal()[3]:way.length?'Stop walking':'Guide me  →';act.className=near||!way.length?'main':''
}
$('begin').onclick=startGame;$('about').onclick=about;$('task').onclick=hint;$('menu').onclick=pause;$('skip').onclick=stopCinema;$('close').onclick=closeBox;$('act').onclick=interact;
$('dance').onclick=()=>{spin=3;playMusic(11.12)};$('sound').onclick=()=>{muted=!muted;music.muted=muted;$('sound').textContent=muted?'Off':'SFX';if(!muted){unlock();playMusic()}toast(muted?'Sound off':'Sound on')}
$('joy').onpointerdown=e=>{if(pointer!==-1)return;pointer=e.pointerId;$('joy').setPointerCapture(pointer);stick(e)}
function stick(e){if(pointer!==e.pointerId)return;let b=$('joy').getBoundingClientRect(),r=b.width*.39,x=e.clientX-b.x-b.width/2,z=e.clientY-b.y-b.height/2,len=max(r,hypot(x,z));padX=x/len;padZ=z/len;$('thumb').style.transform='translate('+padX*r+'px,'+padZ*r+'px)'}
$('joy').onpointermove=stick;$('joy').onlostpointercapture=$('joy').onpointerup=$('joy').onpointercancel=e=>{if(pointer===e.pointerId)resetMove()}
view.onpointerdown=()=>{if(!jump&&playing&&!cinema&&$('modal').hidden)vJump=5.61}
window.onkeydown=e=>{let k=e.code;if(e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;
 if(!playing&&$('modal').hidden){if(k==='Enter'){e.preventDefault();startGame()}return}
 if(!$('modal').hidden){if(k==='Escape')closeBox();else if(/^Digit[1-4]$/.test(k))document.querySelectorAll('button.pad')[+k[5]-1]?.click();return}
 if(cinema){if(k==='Escape')stopCinema();return}
 keys[k]=1;if(k==='KeyE')interact();if(k==='Escape')pause();if(k==='Space'){e.preventDefault();if(!jump)vJump=5.61}}
window.onkeyup=e=>delete keys[e.code];window.onblur=resetMove;window.onresize=()=>{size();gameFrames=0}
let last=performance.now(),fpsSum=0,numF=0,gameFrames=0;function loop(now){
 let real=(now-last)*.001;last=now;let dt=clip(real,0,.078);
 if(!document.hidden&&($('modal').hidden||!gameFrames)){
 if(!playing){clock+=dt;cover(clock);gameFrames++}else{
 clock+=dt;gameFrames++;
 phase.value=lerp(phase.value,cinema?.47:state.step*.046,.038)
 if(cinema)sceneShot(dt);
 if(!cinema){move(dt);tracking()}
 animate(clock);draw();if(!cinema)worldUI()
 }
 if(real<.31&&real>0&&numF<90){fpsSum+=real;numF++;if(numF===90&&fpsSum>3.43&&!eco){eco=true;size()}}
 }
 requestAnimationFrame(loop)
}
if(!capture)requestAnimationFrame(loop)


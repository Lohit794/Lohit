const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const files=['course','items','extra','icons','app'].map(x=>fs.readFileSync('app/src/main/assets/'+x+'.js','utf8')).join('\n');
const node={classList:{toggle(){},add(){},remove(){}},addEventListener(){},close(){},scrollIntoView(){}};
const sandbox={assert,console,location:{hostname:"test"},navigator:{},window:{scrollTo(){}},setInterval(){},clearInterval(){},setTimeout(){},clearTimeout(){},localStorage:{getItem(){},setItem(){}},document:{documentElement:node,body:node,addEventListener(){},querySelector(){return node}},requestAnimationFrame(){},matchMedia(){return {matches:true}}};
vm.runInNewContext(files+`
assert.equal(syllabus.length,30)
assert.equal(extra.length,30)
assert.equal(words.length,30)
for(let d=1;d<=32;d++)for(let l of ['en','hi','te']){
 for(let q of [...pack(d,100,l),...examples(d,l)]){
 assert.equal(new Set(q.o).size,4)
 assert.ok(q.o.includes(q.a)&&q.p&&q.why)
 }
}
for(let n=1;n<=30;n++)assert.equal(make(1,n-1).a,String(n*n))
for(let e of extra)assert.equal(new Set([e.a,...e.w]).size,4)
assert.deepEqual(sheet(0).map(x=>x.items.length),[30,35,35])
startQuiz('daily',1)
for(let i=0;i<10;i++){let t=session.qs[i];answer(i===0?-1:t.o.indexOf(t.a));advance()}
assert.equal(Object.keys(s.errors).length,1)
assert.equal(count(1),1)
assert.equal(s.days[1].stars,3)
startQuiz('retry',0)
answer(session.qs[0].o.indexOf(session.qs[0].a));advance()
assert.equal(Object.keys(s.errors).length,0)
startQuiz('rev',10)
assert.equal(session.seconds,120)
assert.equal(session.qs.length,5)
assert.ok(session.qs.every(x=>[9,7,3].includes(x.d)))
finishQuiz(false,true)
startQuiz('exam',0,null,sheet(0))
assert.equal(session.seconds,1200)
answer(session.qs[0].o.indexOf(session.qs[0].a))
jump(1);answer((session.qs[1].o.indexOf(session.qs[1].a)+1)%4)
session.deadline=Date.now()-1;tick();assert.equal(session.index,30)
nextSection();assert.equal(session.index,65)
finishQuiz()
assert.ok(app.innerHTML.includes('0.75 / 100 marks'))
s.start=today-3;assert.equal(firstMissed(),1);act('shift');assert.equal(day(),1);
s.activity={[today-2]:10,[today]:20};assert.equal(streak().c,2)
console.log('PASS: course, answers, square set, sections, revision, skips, retry, scoring, rescheduling and streak')
`,sandbox);

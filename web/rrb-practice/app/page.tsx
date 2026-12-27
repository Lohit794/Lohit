"use client";
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { BookOpen, Check, ChevronLeft, ChevronRight, Clock3, FileText, Languages, LockKeyhole, Maximize2, RotateCcw, X } from 'lucide-react';

const sample = [
  {
    topic:["Percentages","శాతాలు"],
    q:["A price rises by 25% and then falls by 20%. What is the net percentage change?","ధర 25% పెరిగి, ఆ తర్వాత 20% తగ్గింది. మొదటి ధరతో పోలిస్తే మార్పు ఎంత శాతం?"],
    options: ["+5%", "0%", "−1%", "−5%"], answer:1,
    calc:"₹100 × 1.25 × 0.80 = ₹100",
    why:["Start at ₹100. After the rise, the price is ₹125. A 20% discount on ₹125 takes off ₹25, bringing you back to ₹100.","మొదటి ధర ₹100 అనుకోండి. పెరిగిన ధర ₹125లో 20% అంటే ₹25. దాన్ని తీసేస్తే మళ్లీ ₹100 అవుతుంది."],
  },
  {
    topic:["Speed & trains","రైళ్ల వేగం"],
    q:["A 180 m train passes a pole in 12 seconds. What is its speed in km/h?","180 మీటర్ల పొడవున్న రైలు ఒక స్తంభాన్ని 12 సెకన్లలో దాటుతుంది. దాని వేగం గంటకు ఎన్ని కి.మీ.?"],
    options:["60", "45", "72", "54"],answer:3,
    calc:"180 ÷ 12 × 3.6 = 54 km/h",
    why:["The train travels its own length in 12 seconds. That gives 15 metres per second. Multiply by 3.6 to get km/h.","రైలు తన పొడవంత దూరం 12 సెకన్లలో వెళ్తుంది. సెకనుకు 15 మీటర్ల వేగాన్ని 3.6తో గుణిస్తే గంటకు 54 కి.మీ. వస్తుంది."],
  },
  {
    topic:["Reasoning & clocks","గడియారాలు"],
    q:["What is the smaller angle between the hands of a clock at 3:40?","గడియారంలో 3:40కు గంటల ముల్లు, నిమిషాల ముల్లు మధ్య చిన్న కోణం ఎంత?"],
    options:["130°","110°","120°","150°"],answer:0,
    calc:"240° − (90° + 20°) = 130°",
    why:["The minute hand is at 40 × 6° from 12. The hour hand has moved another 40 × 0.5° past the 3 mark. Subtract the two positions.","నిమిషాల ముల్లు 40 × 6° వద్ద ఉంటుంది. గంటల ముల్లు 3 దాటి 40 × 0.5° కదులుతుంది. రెండు స్థానాల తేడా 130°."],
  },
];
const pages = [
  {src:"/cover.png", label:["Contents","విషయ సూచిక"]},
  {src:"/questions.png", label:["Questions","ప్రశ్నలు"]},
  {src:"/solutions.png", label:["Solutions","పరిష్కారాలు"]},
];
const topics = [
 ["Percentages & profit","శాతాలు, లాభనష్టాలు"],
 ["Ratios & averages","నిష్పత్తులు, సగటులు"],
 ["Speed, trains & work","వేగం, రైళ్లు, పని"],
 ["Numbers & algebra","సంఖ్యలు, బీజగణితం"],
 ["Reasoning & clocks","తార్కిక ఆలోచన, గడియారాలు"],
];

function Tracks() {
  return <svg className="tracks" aria-hidden="true" viewBox="0 0 840 650" fill="none" preserveAspectRatio="xMidYMid slice">
    <g stroke="#3D8D85" strokeWidth="2" opacity=".47">
      <path d="M875 32H680a67 67 0 0 0-47 20L182 503a70 70 0 0 1-49 20H-20"/>
      <path d="M870 46H685a67 67 0 0 0-47 20L188 516a70 70 0 0 1-49 20H-20"/>
      <path d="M36 710v-78a53 53 0 0 1 15-37L251 395a45 45 0 0 0 13-32V190a43 43 0 0 1 13-31L488-52"/>
      <path d="M370 708V555a64 64 0 0 1 19-45l59-59a60 60 0 0 1 43-18h155a70 70 0 0 0 50-20l174-174"/>
      <path d="M410 715V590a63 63 0 0 1 18-45l58-58a64 64 0 0 1 45-18h122a70 70 0 0 0 50-20l190-190" strokeDasharray="4 8"/>
      <path d="M-65 15H88a67 67 0 0 1 47 19l429 429a59 59 0 0 0 42 17h240" opacity=".55"/>
    </g>
    <g fill="#0E3743" stroke="#74C7A7" strokeWidth="3"><circle cx="229" cy="417" r="6"/><circle cx="665" cy="431" r="6"/><circle cx="709" cy="39" r="8"/><circle cx="98" cy="529" r="8"/></g>
  </svg>;
}
function Preview({te}:{te:boolean}) {
  const [p,setP]=useState(0);
  const modal=useRef<HTMLDialogElement>(null);
  const loc=te?1:0;
  const title=te?"పేజీలు చూడండి":"Preview pages";
  const go=(direction:number)=>setP(old=>(old+direction+pages.length)%pages.length);
  return <>
    <div className="book-display">
      <Tracks/>
      <button className="book-button" type="button" onClick={()=>{setP(0);modal.current?.showModal()}} aria-label={title}>
        <span className="papers">
          <span className="sheet rear"><img src="/questions.png" width="703" height="1200" alt=""/></span>
          <span className="sheet front"><img src="/cover.png" width="779" height="1330" alt={te?"తెలుగు, ఇంగ్లీష్ పీడీఎఫ్ ముఖచిత్రం":"Cover of the bilingual railway exam practice PDF"} fetchPriority="high"/></span>
        </span>
        <span className="preview-chip"><Maximize2 size={16}/>{title}</span>
      </button>
    </div>
    <dialog ref={modal} aria-label={title} onClick={e=>{if(e.target===modal.current) modal.current.close()}} onKeyDown={e=>{if(e.key==="ArrowLeft")go(-1);if(e.key==="ArrowRight")go(1)}}>
      <div className="dialog-content">
        <div className="dialog-top"><b>{title}</b><button type="button" aria-label={te?"మూసివేయి":"Close preview"} onClick={()=>modal.current?.close()}><X/></button></div>
        <img src={pages[p].src} alt={pages[p].label[loc]}/>
        <div className="pager"><button aria-label={te?"మునుపటి పేజీ":"Previous page"} type="button" onClick={()=>go(-1)}><ChevronLeft/></button>
          <span aria-live="polite">{pages[p].label[loc]} &nbsp; {p+1} / 3</span>
          <button aria-label={te?"తర్వాతి పేజీ":"Next page"} type="button" onClick={()=>go(1)}><ChevronRight/></button>
        </div>
      </div>
    </dialog>
  </>;
}
function Quiz({te}:{te:boolean}) {
  const [i,setI]=useState(0);
  const [answers,setAnswers]=useState<number[]>([]);
  const loc=te?1:0;
  const frame=useRef<HTMLDivElement>(null);
  function move(to:number){
    if(to===0)setAnswers([]);
    setI(to);
    requestAnimationFrame(()=>{frame.current?.focus({preventScroll:true});frame.current?.scrollIntoView({block:'nearest'})});
  }
  const q=sample[i],picked=answers[i],finished=i===3;
  const score=answers.filter((x,j)=>x===sample[j].answer).length;
  return <div className="quiz-box" tabIndex={-1} ref={frame}>
    {finished ? <div className="complete">
      <div className="eyebrow">{te?"మీ ఫలితం":"Your result"}</div>
      <h3>{te?"సరైన జవాబులు":"Correct answers"} &nbsp;{score}/3</h3>
      <div className="result-list">{sample.map((item,j)=><div key={j}>
        {answers[j]===item.answer?<Check size={19} color="#006250"/>:<X size={19} color="#9C3D21"/>}
        <span>{item.topic[loc]}</span><b>{item.options[item.answer]}</b>
      </div>)}</div>
      <button className="reset" type="button" onClick={()=>move(0)}><RotateCcw size={17}/>{te?"మళ్లీ ప్రయత్నించండి":"Try again"}</button>
    </div> : <>
      <div className="quiz-meta"><span>{te?"ప్రశ్న":"Question"} {i+1} / 3</span>
        <div className="progress" aria-hidden="true">{sample.map((_,j)=><i key={j} className={j<=i?"past":""}/>)}</div>
      </div>
      <h3>{q.q[loc]}</h3><p lang={te?"en":"te"} className="second-lang">{q.q[1-loc]}</p>
      <div className="choices">{q.options.map((opt,j)=>{
        const right=picked!==undefined && j===q.answer;
        const wrong=picked===j && !right;
        return <button type="button" key={opt} disabled={picked!==undefined} className={right?'right':wrong?'wrong':''} onClick={()=>setAnswers([...answers,j])}>
          <span>{"ABCD"[j]}</span>{opt}{right?<Check size={20}/>:wrong?<X size={20}/>:null}
        </button>
      })}</div>
      <div aria-live="polite">{picked!==undefined && <div className="feedback">
        <strong>{picked===q.answer?(te?"సరైన జవాబు!":"Correct!"):(te?"సరైన జవాబు "+q.options[q.answer]:"The answer is "+q.options[q.answer]+".")}</strong>
        <div className="calc">{q.calc}</div><p>{q.why[loc]}</p>
        <button className="dark-button" type="button" onClick={()=>move(i+1)}>{i===2?(te?'ఫలితం చూడండి':'See my score'):(te?'తర్వాతి ప్రశ్న':'Next question')}</button>
      </div>}</div>
    </>}
  </div>
}

function Interest({te}:{te:boolean}) {
  const [state,setState] = useState<"ready"|"sending"|"done"|"invalid"|"limit"|"failed">("ready");
  async function send(e:FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if(state==='sending'||state==='done')return;
    const values=new FormData(e.currentTarget);
    setState("sending");
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),18000);
    try {
      const r=await fetch('/api/interest',{
        method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({email:values.get('email'), consent:values.get('consent')==='yes', website:values.get('website')}),
        signal:controller.signal,
      });
      if(r.ok && (await r.json() as {ok?:boolean}).ok) setState('done');
      else if(r.status===400)setState('invalid');
      else if(r.status===429)setState('limit');
      else setState('failed');
    } catch {setState('failed')} finally {clearTimeout(timer)}
  }
  return <section className="interest" id="request">
    <div className="wrap form-wrap">
      <div><div className="eyebrow"><FileText size={18}/>{te?"పూర్తి పీడీఎఫ్":"Full PDF"} &nbsp; / &nbsp; ₹29</div>
        <h2>{te?"పూర్తి పీడీఎఫ్ కావాలా?":"Want all 50 questions?"}</h2>
        <p>{te?"కొనుగోలు వివరాల కోసం మీ ఇమెయిల్ ఇవ్వండి. ఇక్కడ చెల్లింపు ఉండదు. పీడీఎఫ్ ఆటోమేటిక్‌గా రాదు.":"Leave your email to request purchase details for the ₹29 PDF. No payment is taken here. The PDF won’t be sent automatically."}</p>
      </div>
      <div aria-live="polite">
        {state==='done'?<div className="thanks"><Check size={30}/><h3>{te?"మీ అభ్యర్థన నమోదైంది":"Request received"}</h3>
        <p>{te?"విక్రేత మీకు కొనుగోలు వివరాలను ఇమెయిల్ ద్వారా పంపవచ్చు. మీరు ఎలాంటి చెల్లింపూ చేయలేదు.":"The seller can now reply by email with purchase details. You haven’t been charged."}</p></div>:
        <form onSubmit={send} method="post" action="/api/interest">
          <label className="email-label" htmlFor="email">{te?"ఇమెయిల్ చిరునామా":"Email address"}</label>
          <input id="email" type="email" autoComplete="email" inputMode="email" placeholder="you@example.com" name="email" required maxLength={254}/>
          <input name="website" aria-hidden="true" type="text" tabIndex={-1} autoComplete="off" className="hidden-input"/>
          <label className="consent"><input type="checkbox" name="consent" value="yes" required/><span>{te?"ఈ పీడీఎఫ్ గురించి విక్రేత నాకు ఇమెయిల్ పంపవచ్చు.":"The seller may email me about this PDF."}</span></label>
          <button className="dark-button" type="submit" disabled={state==='sending'}>{state==='sending'?(te?"పంపుతున్నాం…":"Sending…"):(te?"కొనుగోలు వివరాలు కోరండి":"Request purchase details")}</button>
          {state==='invalid'&&<p className="error" role="alert">{te?"సరైన ఇమెయిల్ చిరునామా ఇవ్వండి.":"Enter a valid email address and confirm we may contact you."}</p>}
          {state==='failed'&&<p className="error" role="alert">{te?"అభ్యర్థన అందిందని నిర్ధారించలేకపోయాం. మళ్లీ ప్రయత్నించండి.":"We couldn’t confirm your request. Please try again."}</p>}
          {state==='limit'&&<p className="error" role="alert">{te?"పది నిమిషాల తర్వాత మళ్లీ ప్రయత్నించండి.":"The form is busy. Please try again in ten minutes."}</p>}
          <div className="privacy"><LockKeyhole size={15}/><span>{te?"మీ ఇమెయిల్, అభ్యర్థన సమయం మాత్రమే భద్రపరుస్తాం. ఇవి ఇతరులకు కనిపించవు.":"Your email and request time stay private. No mailing list."}</span></div>
        </form>}
      </div>
    </div>
  </section>
}

export default function Home(){
  const [te,setTe]=useState(false);
  useEffect(()=>{document.documentElement.lang=te?'te':'en'},[te]);
  return <main id="top">
    <section className="hero" aria-labelledby="hero-title">
      <header className="wrap mast">
        <a className="brand" href="#top" lang="en"><img width={40} height={40} src="/favicon.svg" alt=""/>RRB Practice <span>50</span></a>
        <nav>
          <a href="#sample">{te?"నమూనా పరీక్ష":"Free quiz"}</a>
          <a href="#request">{te?"పూర్తి పీడీఎఫ్":"Get the PDF"}</a>
          <button type="button" className="lang" onClick={()=>setTe(old=>!old)} lang={te?"en":"te"} aria-label={te?"Switch to English":"తెలుగులో చూడండి"}><Languages size={18}/>{te?"English":"తెలుగు"}</button>
        </nav>
      </header>
      <div className="wrap hero-inner">
        <div className="intro">
          <div className="eyebrow"><span className="rail-line" aria-hidden="true"/>{te?"RRB NTPC, గ్రూప్ డి సాధన":"RRB NTPC & Group D practice"}</div>
          <h1 id="hero-title">{te?<>గణితం <span>&amp;</span><br/>రీజనింగ్</>:<>Maths <span>&amp;</span><br/>Reasoning</>}</h1>
          <p>{te?"తెలుగు, ఇంగ్లీషులో 50 ప్రశ్నలు. ఐదు సెట్లలో ప్రతి ప్రశ్నకూ దశలవారీగా పరిష్కారం చూడండి.":<>Practise 50 questions in <strong>Telugu and English</strong> with step-by-step solutions for every answer.</>}</p>
          <div className="actions">
            <a className="primary" href="#sample"><BookOpen size={21}/>{te?"3 ప్రశ్నలు ఉచితంగా":"Try 3 free questions"}</a>
            <a className="outline" href="#request">{te?"పూర్తి పీడీఎఫ్":"Full PDF"} <span>₹29</span></a>
          </div>
        </div>
        <Preview te={te}/>
      </div>
    </section>

    <section className="wrap practice" id="sample">
      <div className="practice-caption">
        <div className="eyebrow"><span className="rail-line"/>{te?"ఉచిత నమూనా":"Free sample"}</div>
        <h2>{te?"మీరు ప్రయత్నించండి":"Test yourself"}</h2>
        <p>{te?"ఒక జవాబు ఎంచుకుంటే వెంటనే పరిష్కారం చూడవచ్చు.":"Choose an answer to see the method. Try all three to get your score."}</p>
        <div className="syllabus">
          <h3>{te?"పూర్తి పీడీఎఫ్‌లో ఐదు సెట్లు":"Inside the full PDF"}</h3>
          <div className="timing"><Clock3 size={17}/>{te?"ఒక్కో సెట్లో 10 ప్రశ్నలు, 10 నిమిషాలు":"10 questions per set, 10 minutes each"}</div>
          <ul>{topics.map((pair,i)=><li key={pair[0]}><span>{pair[te?1:0]}</span><span>{i*10+1}–{i*10+10}</span></li>)}</ul>
        </div>
      </div>
      <Quiz te={te}/>
    </section>
    <Interest te={te}/>
    <footer className="wrap">
      <span>{te?"స్వతంత్రంగా రూపొందించిన సాధన పుస్తకం. రైల్వే రిక్రూట్‌మెంట్ బోర్డులతో అనుబంధం లేదు.":"Independent practice material. No affiliation with the Railway Recruitment Boards."}</span>
      <a href="#top">{te?"పైకి":"Back to top"}</a>
    </footer>
  </main>
}

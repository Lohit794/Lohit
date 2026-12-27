"use client";

import { useState } from "react";
import { Volume2, VolumeX, AudioLines, BellRing, Radio } from "lucide-react";

export function Commands() {
  const [telugu, setTelugu] = useState(false);
  const [chosen,setChosen]=useState(0);
  const [when,setWhen]=useState(()=>new Date());
  const english = ["What time is it?", "What day is it?", "What’s 12 × 8?"];
  const tel = ["సమయం ఎంత?", "ఈ రోజు ఏ రోజు?", "12 × 8 ఎంత?"];
  const questions = telugu?tel:english;
  const locale = telugu?"te-IN":"en-IN";
  const zone = {timeZone:"Asia/Kolkata"};
  const answers = [
    new Intl.DateTimeFormat(locale,{...zone,hour:'numeric',minute:'2-digit',second:'2-digit',hour12:true}).format(when)+" IST",
    new Intl.DateTimeFormat(locale,{...zone,weekday:'long',day:"numeric",month:"long",year:"numeric"}).format(when),
    "12 × 8 = "+(12*8)
  ];
  return <div className="experiment commands">
    <div className="row"><h4>Sample commands</h4><div className="language" role="group" aria-label="Command language">
      <button type="button" aria-pressed={!telugu} onClick={()=>{setTelugu(false);setWhen(new Date());}}>English</button>
      <button type="button" lang="te" aria-pressed={telugu} onClick={()=>{setTelugu(true);setWhen(new Date());}}>తెలుగు</button>
    </div></div>
    <div lang={telugu?"te":"en"} className="questions">
      {questions.map((q,i)=><button type="button" key={q} aria-pressed={chosen===i} onClick={()=>{setChosen(i);setWhen(new Date());}}>{q}</button>)}
    </div>
    <div className="reply" aria-live="polite"><AudioLines aria-hidden/><span lang={telugu?"te":"en"}>{answers[chosen]}</span></div>
  </div>;
}

export function Gesture() {
  const [volume,setVolume] = useState(52);
  const v=volume/100;
  const bones = [
    [[72,147],[38,119],[32,87],[46,62],[63,53]],
    [[72,147],[66,84],[65+v*16,54-v*10],[61+v*30,47-v*23],[65+v*39,51-v*41]],
    [[72,147],[92,80],[108,46],[118,26],[125,11]],
    [[72,147],[110,87],[131,60],[144,42],[155,30]],
    [[72,147],[124,100],[145,84],[161,71],[174,59]]
  ];
  return <div className="experiment pinch">
    <div className="row"><h4>Pinch distance</h4><span className="live-output" aria-live="polite">{volume===0?<VolumeX size={19}/>:<Volume2 size={19}/>} {volume}%</span></div>
    <div className="gesture-display">
      <svg viewBox="0 0 200 162" aria-hidden="true">
        <path d="M66 84 L92 80 L110 87 L124 100" fill="none" stroke="currentColor" strokeWidth="1.5"/>
        {bones.map((points,i)=><g key={i}>
          <polyline points={points.map(([x,y])=>x+","+y).join(' ')} fill="none" stroke="currentColor" strokeWidth="1.5"/>
          {points.map(([x,y],j)=><circle key={j} cx={x} cy={y} r={j===4&&i<2?5:2.7} fill={j===4&&i<2?"white":"currentColor"}/>)}
        </g>)}
        <line x1={63} y1={53} x2={bones[1][4][0]} y2={bones[1][4][1]} stroke="white" strokeWidth="1.5" strokeDasharray="3 3"/>
      </svg>
      <div aria-hidden="true" className="volume-bars">{Array.from({length:16},(_,i)=><i key={i} style={{opacity:i*100/16<volume?1:.16}}/>)}</div>
    </div>
    <input aria-label="Pinch distance" type="range" min={0} max={100} value={volume} onChange={e=>setVolume(+e.target.value)}/>
    <div className="legend"><span>Fingers together</span><span>Fingers apart</span></div>
  </div>;
}

export function Sensor() {
  const [level,setLevel] = useState(28);
  const alarm=level>=70;
  return <div className="experiment sensor">
    <div className="row"><h4>Simulated sensor reading</h4><span className="live-output">{level}%</span></div>
    <div className={'alarm '+(alarm?'triggered':'')} role="status">
      {alarm?<BellRing size={29}/>:<Radio size={29}/>}
      <div><strong>{alarm?"Test alert triggered":"Monitoring"}</strong>
      <span>{alarm?"A notification would go to the phone.":"The reading is below the test threshold."}</span></div>
    </div>
    <input aria-label="Simulated sensor reading" type="range" min={0} max={100} value={level} onChange={e=>setLevel(+e.target.value)}/>
    <div className="legend"><span>0%</span><span>Test threshold at 70%</span><span>100%</span></div>
    <p className="fine">These values are for the demo only.</p>
  </div>;
}


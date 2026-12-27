"use client";

import {useEffect,useRef,useState,type ReactNode} from "react";
import {Ban, Camera, Check, ChevronDown, CircleHelp, Copy, Eye, Flag, Globe2, Link2, LoaderCircle, LockKeyhole, Maximize, MessageCircle, Mic, MicOff, Minimize, PhoneOff, Settings, ShieldCheck, Shuffle, SkipForward, SwitchCamera, UserPlus, Video, VideoOff, Volume2, X} from "lucide-react";
import {type Flags,type Phase, VideoCall,browserKey} from "@/lib/call";
import {lanes,reasons,uuid,type Mode} from "@/lib/rules";
import {Chat,type Line} from "./Chat";
import {Dialog,Rules,Toggle} from "./Dialog";
import {mediaError,useCamera} from "./useCamera";

type Modal="safety"|"consent"|"settings"|"languages"|"report"|"invite"|"install"|"permission"|null;
type InstallPrompt=Event & {prompt:()=>Promise<void>};
const seconds=(time:number)=>String(Math.floor(time/60)).padStart(2,"0")+":"+String(time%60).padStart(2,"0");

function IconButton({label,icon,click,cls="",disabled=false}:{label:string;icon:ReactNode;click:()=>void;cls?:string;disabled?:boolean}){
  return <button className={"round "+cls} title={label} aria-label={label} onClick={click} disabled={disabled}>{icon}</button>
}
export default function Home(){
  const [phase,setPhase]=useState<Phase>("idle");
  const [mode,setMode]=useState<Mode>("random");
  const [lane,setLane]=useState(lanes[0]);
  const [room,setRoom]=useState("");
  const [modal,setModal]=useState<Modal>(null);
  const [online,setOnline]=useState(true);
  const [consent,setConsent]=useState(false);
  const [reason,setReason]=useState("");
  const [sending,setSending]=useState(false);
  const [problem,setProblem]=useState("");
  const [endText,setEndText]=useState("");
  const [toast,setToast]=useState("");
  const [lines,setLines]=useState<Line[]>([]);
  const [small,setSmall]=useState(false);
  const [chatOpen,setChatOpen]=useState(true);
  const [unread,setUnread]=useState(0);
  const [focus,setFocus]=useState(false);
  const [duration,setDuration]=useState(0);
  const [audioLocked,setAudioLocked]=useState(false);
  const [remoteFlags,setRemoteFlags]=useState<Flags>({video:true,audio:true});
  const [hideFirst,setHideFirst]=useState(true);
  const [hidden,setHidden]=useState(true);
  const [canReport,setCanReport]=useState(false);
  const [copied,setCopied]=useState(false);
  const [install,setInstall]=useState<InstallPrompt|null>(null);
  const [dataOpen,setDataOpen]=useState(false);
  const me=useRef("");
  const call=useRef<VideoCall|null>(null);
  const last=useRef<VideoCall|null>(null);
  const token=useRef(0);
  const remote=useRef<HTMLVideoElement>(null);
  const reminder=useRef<ReturnType<typeof setTimeout>|null>(null);
  const copiedTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
  const chatVisible=useRef(true);
  const startTime=useRef(0);

  const awake=useRef<WakeLockSentinel|null>(null);
  const notify=(message:string)=>{
    setToast(message);
    if(reminder.current)clearTimeout(reminder.current);
    reminder.current=setTimeout(()=>setToast(""),4500);
  };
  const cam=useCamera(call,notify);
  const inCall=phase==="live" || phase==="reconnecting";
  const active=phase!=="ended" && phase!=="idle";
  const matched=inCall || phase==="linking";
  const privateRoom=mode!=="random";
  const incoming=mode==="guest" && phase==="idle";
  const link=room && typeof window!=="undefined"?location.origin+"/#room="+room:"";
  function visibility(open:boolean){
    setChatOpen(open);chatVisible.current=open;
    if(open)setUnread(0);
  }
  function addLine(mine:boolean,text:string){
    setLines(old=>[...old.slice(-149),{mine,text,time:Date.now()}]);
    if(!mine && !chatVisible.current)setUnread(n=>n+1);
  }
  function send(text:string){
    if(!call.current?.message(text)){notify("Message couldn’t be sent.");return false;}
    addLine(true,text);return true;
  }
  function resetRemote(){
    if(remote.current){remote.current.pause();remote.current.srcObject=null;}
    setRemoteFlags({video:true,audio:true});
    setAudioLocked(false);setLines([]);setUnread(0);
    startTime.current=0;setDuration(0);
  }
  function leave(message="",preserve=false){
    token.current++;
    if(call.current?.matched){last.current=call.current;setCanReport(true);}
    call.current?.close();call.current=null;
    resetRemote();
    if(!preserve)cam.stop();
    setModal(null);setEndText(message);setPhase(message?"ended":"idle");
    if(!preserve) {setMode("random");setRoom("");}
    if(location.hash)history.replaceState(null,"","/");
    if(window.matchMedia("(max-width: 850px)").matches)visibility(false);
  }
  function readRoom(){
    const fragment=new URLSearchParams(location.hash.slice(1));
    const roomId=fragment.get("room");
    if(call.current?.active)return;
    if(roomId && uuid.test(roomId)){
      setMode("guest");setRoom(roomId);setPhase("idle");setModal(null);
    }else if(roomId!==null){setEndText("This link is invalid. Ask for a new invitation.");setPhase("ended");}
    else{setMode("random");setRoom("");}
  }
  useEffect(()=>{
    me.current=browserKey();
    readRoom();
    const viewport=window.matchMedia("(max-width: 850px)");
    const adjust=()=>{setSmall(viewport.matches);visibility(!viewport.matches);};
    const network=()=>setOnline(navigator.onLine);
    function hide(){
      leave();
      if(reminder.current)clearTimeout(reminder.current);
      if(copiedTimer.current)clearTimeout(copiedTimer.current);
    }
    function ready(e:Event){e.preventDefault();setInstall(e as InstallPrompt);}
    function escape(e:KeyboardEvent){
      if(e.key==="Escape" && !document.querySelector("dialog[open]")){
        if(viewport.matches && chatVisible.current)visibility(false);
        else {setFocus(false);chatVisible.current=!viewport.matches;}
      }
    }
    adjust();network();
    window.addEventListener("hashchange",readRoom);
    window.addEventListener("beforeinstallprompt",ready);
    window.addEventListener("online",network);window.addEventListener("offline",network);
    window.addEventListener("keydown",escape);window.addEventListener("pagehide",hide);
    viewport.addEventListener("change",adjust);
    if("serviceWorker" in navigator && process.env.NODE_ENV==="production")
      void navigator.serviceWorker.register("/sw.js").catch(()=>{});
    return ()=>{
      window.removeEventListener("hashchange",readRoom);
      window.removeEventListener("beforeinstallprompt",ready);
      window.removeEventListener("online",network);window.removeEventListener("offline",network);
      window.removeEventListener("keydown",escape);window.removeEventListener("pagehide",hide);
      viewport.removeEventListener("change",adjust);
      token.current++;call.current?.close();call.current=null;
      cam.stream.current?.getTracks().forEach(t=>t.stop());
    };
  },[]);
  useEffect(()=>{
    if(!inCall && phase!=="waiting")return;
    const time=setInterval(()=>setDuration(startTime.current?Math.floor((Date.now()-startTime.current)/1000):0),1000);
    return ()=>clearInterval(time);
  },[phase,inCall]);
  useEffect(()=>{
    if(!active || !("wakeLock" in navigator))return;
    let cancelled=false;
    async function wake(){
      if(document.visibilityState!=="visible")return;
      try {
        const w=await navigator.wakeLock.request("screen");
        if(cancelled)await w.release();else awake.current=w;
      }catch{}
    }
    void wake();document.addEventListener("visibilitychange",wake);
    return ()=>{cancelled=true;void awake.current?.release();document.removeEventListener("visibilitychange",wake);};
  },[active]);
  function showRemote(stream:MediaStream){
    const v=remote.current;
    if(!v)return;
    v.srcObject=stream;
    v.play().then(()=>setAudioLocked(false)).catch(()=>setAudioLocked(true));
  }
  async function start(kind:Mode,previous?:string){
    if(!online){notify("You’re offline. Reconnect to start a call.");return;}
    const seq=++token.current;
    setMode(kind);setModal(null);setPhase("asking");setEndText("");setToast("");
    setCanReport(false);setDuration(0);setCopied(false);setProblem("");
    setHidden(kind==="random" && hideFirst);
    let stream:MediaStream|undefined;
    try{stream=await cam.start();}
    catch(e){
      if(seq!==token.current)return;
      setProblem(mediaError(e));setPhase("idle");setModal("permission");return;
    }
    if(!stream || seq!==token.current)return;
    const roomKey=kind==="host"?crypto.randomUUID():kind==="guest"?room:"";
    setRoom(roomKey);
    if(kind==="guest")history.replaceState(null,"","/");
    const current=new VideoCall({
      stream,mode:kind,lane,room:roomKey,previous,device:me.current,
      change(next){
        if(token.current!==seq)return;
        if(next==="waiting" && !startTime.current){
          startTime.current=Date.now();
          if(kind==="host")setModal("invite");
        }
        if(next==="linking"){
          startTime.current=0;setDuration(0);setCanReport(true);
          setModal(m=>m==="invite"?null:m);
        }
        if(next==="live" && !startTime.current)startTime.current=Date.now();
        setPhase(next);
      },
      onText:content=>addLine(false,content),onVideo:showRemote,onFlags:setRemoteFlags,
      onEnd:msg=>{if(token.current===seq)leave(msg);}
    });
    call.current=current;
    void current.start().catch(()=>{if(token.current===seq)leave("This call couldn’t start. Please try again.");});
  }
  function begin(kind:Mode){
    if(active || cam.busy)return;
    if(!online){notify("You’re offline. Reconnect to start a call.");return;}
    if(consent) void start(kind);
    else {setMode(kind);setModal("consent");}
  }
  function next(){
    const previous=call.current?.key;
    leave("",true);
    void start("random",previous);
  }
  function report(){
    if(call.current)leave("You left the call.");
    setReason("");setProblem("");setModal("report");
  }
  async function submitReport(blockOnly=false){
    if(!last.current || sending)return;
    setSending(true);setProblem("");
    try{
      const r=await last.current.flag(blockOnly?undefined:reason);
      if(r.state!=="ok"){setProblem("This call is too old to report.");return;}
      setCanReport(false);setModal(null);last.current=null;
      notify(blockOnly?"Blocked this browser.":"Report received. This browser is blocked.");
    }catch{setProblem("Couldn’t save your report. Check your connection and retry.");}
    finally{setSending(false);}
  }
  async function copy(){
    try{
      await navigator.clipboard.writeText(link);setCopied(true);
      if(copiedTimer.current)clearTimeout(copiedTimer.current);
      copiedTimer.current=setTimeout(()=>setCopied(false),2400);
    }catch{
      const el=document.getElementById("inviteUrl") as HTMLInputElement|null;
      if(el){el.focus();el.select();setProblem("Select and copy the link above.");}
    }
  }
  function closeModal(){
    if(sending)return;
    if((modal==="consent" || modal==="permission") && mode==="host")setMode("random");
    setProblem("");setModal(null);
  }
  const title=phase==="asking"?"Getting ready…":phase==="waiting"?(mode==="host"?"Waiting for your friend":"Finding someone…"):
    phase==="linking"?"Connecting…":phase==="ended"?"Call ended":incoming?"You’re invited":"Meet someone new";
  const sub=phase==="asking"?"Allow camera and microphone access in your browser.":
    phase==="waiting"?(mode==="host"?"Your link works while this screen is open.":(duration>12?"No match yet. Stay here or invite a friend.":(lane===lanes[0]?"Looking worldwide for another person.":"Looking for someone who speaks "+lane+"."))):
    phase==="linking"?"Setting up a direct video call.":phase==="ended"?endText:
    incoming?"Join your friend for a one-to-one video call.":"Free, one-on-one video chat with people worldwide.";
  const banner=phase==="reconnecting"?"Reconnecting…":hidden?"Your match’s video is hidden":!remoteFlags.video?"Camera is off":"";
  const locked=cam.busy || phase==="linking";
  const showChat=chatOpen && !focus;
  return <main className={["app",small?"mobileLayout":"",focus?"focus":"",showChat?"withChat":"",inCall?"duringCall":""].join(" ")}>
    <header>
      <div className="brand"><img src="/favicon.svg" alt="" width="44" height="44"/>Wavehop</div>
      <nav aria-label="Video chat tools">
        <span className={"presence"+(online?"":" offline")} title={online?"Your device is online":"Check your internet connection"}><i/>{online?"Online":"Offline"}</span>
        <span className="bar"/>
        <button className="safetyBtn" title="Safety" aria-label="Safety" onClick={()=>{setDataOpen(false);setModal("safety");}}><ShieldCheck size={20}/><span>Safety</span></button>
        {!matched && phase!=="asking" && !incoming && <button className="inviteBtn" aria-label="Invite a friend" disabled={cam.busy} onClick={()=>{
          if(active && mode==="host")setModal("invite");
          else if(active){const prev=call.current?.key;leave("",true);void start("host",prev);}
          else begin("host");
        }}><UserPlus size={19}/><span>Invite a friend</span></button>}
        <button className="gear" aria-label="Settings" title="Settings" onClick={()=>setModal("settings")}><Settings size={21}/></button>
      </nav>
    </header>
    <div className="workspace">
      <section aria-label="Video call" className={"stage "+(inCall?"live ":"")+(active?"active ":"")+(matched?"matched ":"")+phase}>
        {!inCall && <div className="art" aria-hidden="true"/>}
        <video ref={remote} autoPlay playsInline className={"remote "+(inCall && !banner?"visible":"")} aria-label="Partner’s camera"/>
        <div className="stageTop">
          {inCall ? <div className="chip clock"><i/>{seconds(duration)}{!remoteFlags.audio && <MicOff size={17}/>}</div>:
            privateRoom?<span className="chip"><LockKeyhole size={16}/>Invite only</span>:
            <button className="chip" onClick={()=>setModal("languages")} disabled={active} aria-label={"Matching preference, "+lane}>
              <Globe2 size={18}/>{lane}{!active && <ChevronDown size={15}/>}
            </button>}
          <div className="upperControls">
            {matched && <button className="chip report" onClick={report} title="Disconnect and report" aria-label="Disconnect and report"><Flag size={18}/><span>Report</span></button>}
            {(!showChat || small) && <button className="round mobileChat" aria-label="Open chat" title="Open chat" onClick={()=>{setFocus(false);visibility(true);}}><MessageCircle size={20}/>{unread>0 && <b>{Math.min(99,unread)}</b>}</button>}
            <IconButton label={focus?"Exit expanded view":"Expand video"} cls="expand" icon={focus?<Minimize size={19}/>:<Maximize size={19}/>} click={()=>{setFocus(!focus);chatVisible.current=focus&&chatOpen;}}/>
          </div>
        </div>
        {!inCall?<div className="intro">
          <h1 aria-live="polite">{title}</h1>
          <p>{sub}</p>
          {!active?<button className="primary start" onClick={()=>begin(incoming?"guest":"random")} disabled={cam.busy}>
            {incoming?<Video size={23}/>:<Shuffle size={22} strokeWidth={2.3}/>}
            {incoming?"Join video call":phase==="ended"?"Find someone new":"Start video chat"}</button>:
            <div className="pending">
              {mode==="host" && phase==="waiting"?<button className="primary" onClick={()=>setModal("invite")}><Link2 size={20}/>Share link</button>:
              <div role="status" className="progress"><LoaderCircle className="spin" size={20}/>{phase==="waiting"?seconds(duration):"Please wait"}</div>}
              {!matched && <button className="cancel" onClick={()=>leave()}><X size={18}/>Cancel</button>}
            </div>}
          {incoming && <button className="subAction" onClick={()=>leave()}>Back to random chat</button>}
          {phase==="ended" && canReport && <button className="subAction" onClick={report}><Flag size={15}/> Report last call</button>}
        </div>: <>
          {!!banner && <div className="cover">
            {phase==="reconnecting"?<LoaderCircle size={40} className="spin"/>:hidden?<ShieldCheck size={46}/>:<VideoOff size={46}/>}
            <h1>{banner}</h1>
            {hidden && phase==="live" && <button className="primary" onClick={()=>setHidden(false)}><Eye size={20}/>Show video</button>}
          </div>}
          {audioLocked && <button className="audioBtn chip" onClick={()=>remote.current?.play().then(()=>setAudioLocked(false)).catch(()=>notify("Check your sound permissions."))}><Volume2 size={18}/>Tap for sound</button>}
        </>}
        <div className={"self "+(cam.flags.video?"on":"")}>
          <video ref={cam.preview} autoPlay muted playsInline aria-label="Your camera preview" className={cam.mirror&&!cam.back?"mirror":""}/>
          {!cam.flags.video && <button disabled={locked} className="selfCamera" aria-label="Enable your camera" title="Enable your camera" onClick={()=>void cam.toggle("video")}><VideoOff size={25} strokeWidth={1.8}/></button>}
          <span className="you">You</span>
          {!cam.flags.audio && <MicOff aria-label="Microphone off" size={15} className="selfMic"/>}
        </div>
        <div className="dock">
          <IconButton label={cam.flags.audio?"Mute microphone":"Enable microphone"} disabled={locked} icon={cam.flags.audio?<Mic/>:<MicOff/>} click={()=>void cam.toggle("audio")} cls={cam.flags.audio?"enabled":""}/>
          <IconButton label={cam.flags.video?"Turn off camera":"Enable camera"} disabled={locked} icon={cam.flags.video?<Video/>:<VideoOff/>} click={()=>void cam.toggle("video")} cls={cam.flags.video?"enabled":""}/>
          <IconButton label="Switch camera" disabled={locked} icon={<SwitchCamera/>} click={()=>void cam.toggle("video",true)}/>
          {matched && <><span className="divider"/><IconButton label="End call" icon={<PhoneOff/>} click={()=>leave("You ended the call.")} cls="end"/>
          {mode==="random" && <button className="next" disabled={cam.busy} onClick={next}>Next <SkipForward size={18} fill="currentColor"/></button>}</>}
        </div>
      </section>
      {small && showChat && <button className="backdrop" aria-label="Dismiss chat" onClick={()=>visibility(false)}/>}
      <Chat lines={lines} ready={phase==="live"} open={showChat} onClose={()=>visibility(false)} send={send}/>
    </div>
    <footer><ShieldCheck size={17}/><strong>18+ only</strong><i/>Be kind and stay safe.<button aria-label="Community guidelines" onClick={()=>{setDataOpen(false);setModal("safety");}}>Community guidelines</button></footer>
    {toast && !modal && <div className="toast" role="status">{toast}</div>}
    {modal==="consent" && <Dialog title="Before you connect" icon={<ShieldCheck/>} close={closeModal}>
      <p>Wavehop is for adults. Calls aren’t monitored live. Don’t show sexual content, record others or share private information.</p>
      <p>{mode==="random"?"Your match":"The other person"} can see and hear you when you connect if your camera and microphone are on. Direct calls may reveal your IP address.</p>
      <form onSubmit={e=>{e.preventDefault();if(!e.currentTarget.reportValidity())return;setConsent(true);void start(mode);}}>
        <label className="check"><input type="checkbox" required/>I’m 18 or older and agree to these rules.</label>
        <button className="primary wide" type="submit"><Video size={21}/>{mode==="host"?"Create call link":mode==="guest"?"Join call":"Continue to video"}</button>
      </form>
      <small className="fine">Allow camera and microphone access when prompted. You can turn them off at any time.</small>
    </Dialog>}
    {modal==="permission" && <Dialog title="Check camera and microphone" icon={<Camera/>} close={closeModal}>
      <p role="alert">{problem}</p>
      <p>On Android, tap the site controls beside the address in Chrome, then open Permissions.</p>
      <button className="primary wide" onClick={()=>void start(mode)}>Try again</button>
    </Dialog>}
    {modal==="invite" && <Dialog title="Invite a friend" icon={<UserPlus/>} close={closeModal}>
      <p>Share this link with one adult you trust. The first person who joins will connect to you. Keep this screen open while you wait.</p>
      <div className="urlRow"><input readOnly id="inviteUrl" aria-label="One-time invitation link" value={link} onFocus={e=>e.currentTarget.select()}/></div>
      {problem && <p role="alert">{problem}</p>}
      <button className="primary wide" onClick={()=>void copy()}>{copied?<Check size={20}/>:<Copy size={20}/>}{copied?"Link copied":"Copy link"}</button>
      {typeof navigator!=="undefined" && !!navigator.share && <button className="subAction" onClick={()=>void navigator.share({title:"Wavehop",url:link}).catch(()=>{})}>Share using another app</button>}
      <small className="fine">Leaving the room closes the link. Waiting ends after 10 minutes.</small>
    </Dialog>}
    {modal==="settings" && <Dialog title="Settings" icon={<Settings/>} close={closeModal}>
      <Toggle title="Mirror my preview" detail="Only changes your own view." checked={cam.mirror} toggle={()=>cam.setMirror(!cam.mirror)}/>
      <Toggle title="Use less data" detail="Send lower-resolution video." checked={cam.lite} toggle={()=>void cam.quality(!cam.lite)}/>
      <Toggle title="Hide new matches" detail="Tap to reveal each stranger’s video. Audio still plays." checked={hideFirst} toggle={()=>setHideFirst(!hideFirst)}/>
      <button className="settingLink" onClick={()=>setModal("install")}><CircleHelp size={18}/>Add Wavehop to your home screen</button>
      {!active && !!cam.stream.current?.getTracks().length && <button className="settingLink" onClick={()=>{cam.stop();closeModal();}}><VideoOff size={18}/>Stop camera and microphone preview</button>}
      {!!toast && <p role="status">{toast}</p>}
      <button className="primary wide" onClick={closeModal}>Done</button>
    </Dialog>}
    {modal==="install" && <Dialog title="Add Wavehop" icon={<Video/>} close={closeModal}>
      <p><strong>Android</strong><br/>Open this page in Chrome. Tap the three-dot menu and choose Add to Home screen, then Install or Create shortcut.</p>
      <p><strong>iPhone</strong><br/>Open this page in Safari. Tap Share and choose Add to Home Screen.</p>
      <p>Calls and matching need an internet connection.</p>
      {install?<button className="primary wide" onClick={()=>{void install.prompt();setInstall(null);closeModal();}}>Install Wavehop</button>:
      <button className="primary wide" onClick={closeModal}>Got it</button>}
    </Dialog>}
    {modal==="languages" && <Dialog title="Who would you like to meet?" icon={<Globe2/>} close={closeModal}>
      <p>Choose Worldwide for anyone, or match only with people who select the same language. Language matches can take longer.</p>
      <div className="lanes">{lanes.map(l=><button key={l} aria-pressed={lane===l} onClick={()=>{setLane(l);closeModal();}}>{l}{lane===l && <Check size={17}/>}</button>)}</div>
    </Dialog>}
    {modal==="safety" && <Dialog title="Community guidelines" icon={<ShieldCheck/>} close={closeModal}>
      <Rules/>
      <button className="settingLink" aria-expanded={dataOpen} onClick={()=>setDataOpen(!dataOpen)}><LockKeyhole size={17}/>How Wavehop uses data<ChevronDown size={16}/></button>
      {dataOpen && <div className="privacy">
        <p>Audio, video and messages travel directly between browsers. Wavehop doesn’t record them. Messages clear when you leave.</p>
        <p>Your browser stores a random ID. The server keeps hashed IDs, matching times and temporary connection details, which can include IP addresses. Cloudflare and Google provide network discovery.</p>
        <p>We delete setup data on connection or departure. New joins clean up abandoned setup data older than two minutes and sessions inactive for 15 minutes. Blocks and reports retain browser ID hashes, time and any selected reason.</p>
      </div>}
      {canReport && <button className="dangerBtn" onClick={report}><Flag size={18}/>{active?"Leave and report":"Report last call"}</button>}
      <button className="primary wide" onClick={closeModal}>Got it</button>
    </Dialog>}
    {modal==="report" && <Dialog title="Report and block" icon={<Flag/>} close={closeModal}>
      <p>The call has ended. A report saves the selected reason, time and anonymous browser IDs. No video, audio or chat is included.</p>
      <div className="reasons">{reasons.map(r=><label key={r}><input type="radio" name="reason" checked={r===reason} onChange={()=>setReason(r)}/>{r}</label>)}</div>
      {problem && <p role="alert">{problem}</p>}
      <button disabled={!reason || sending} className="primary wide" onClick={()=>void submitReport()}><Flag size={18}/>Report and block</button>
      <button className="subAction" disabled={sending} onClick={()=>void submitReport(true)}><Ban size={16}/>Block without reporting</button>
    </Dialog>}
  </main>
}

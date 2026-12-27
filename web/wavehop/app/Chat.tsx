"use client";
import {useEffect, useRef, useState} from "react";
import {MessageCircle, PanelRightClose, Smile, Send, X} from "lucide-react";

export type Line = {mine:boolean; text:string;time:number};
const emojis=["👋","😊","😄","😂","😍","🤩","🙏","👍","🙌","🤝","❤️","💜","🔥","🎉","🌍","✨","😎","😅","🤔","🥳","😮","😉","🤣","👏"];
function Bubbles(){
  return <svg aria-hidden="true" className="bubbles" viewBox="0 0 122 99" fill="none">
    <defs>
      <linearGradient id="front" x1="26" y1="12" x2="72" y2="79" gradientUnits="userSpaceOnUse">
        <stop stopColor="#BEA7FF"/><stop offset=".58" stopColor="#9270FD"/><stop offset="1" stopColor="#6440DA"/>
      </linearGradient>
      <linearGradient id="shadow" x1="88" y1="36" x2="70" y2="89" gradientUnits="userSpaceOnUse"><stop stopColor="#8760F1"/><stop offset="1" stopColor="#452C9C"/></linearGradient>
      <radialGradient id="haze"><stop stopColor="#7E4EFF" stopOpacity=".23"/><stop offset="1" stopColor="#7E4EFF" stopOpacity="0"/></radialGradient>
    </defs>
    <ellipse cx="61" cy="50" rx="61" ry="49" fill="url(#haze)"/>
    <path d="M71 37C90 37 104 48 104 62C104 69 101 74 97 78L100 88Q101 91 98 90L85 85C81 87 77 87 73 87C56 87 43 77 43 62S55 37 71 37Z" fill="url(#shadow)" stroke="#AE8AFF" strokeOpacity=".4"/>
    <path d="M54 16C34 16 18 29 18 46C18 54 21 61 28 66L24 78Q23 81 26 80L41 74C45 75 49 76 54 76C74 76 90 63 90 46C90 29 74 16 54 16Z" fill="url(#front)" stroke="#D7C5FF" strokeOpacity=".5"/>
    <g fill="#F3EBFF"><circle cx="39" cy="46" r="4.2"/><circle cx="54" cy="46" r="4.2"/><circle cx="69" cy="46" r="4.2"/></g>
    <path d="M94 10Q95 19 102 20Q95 21 94 30Q93 21 86 20Q93 19 94 10Z" fill="#D4B9FF"/>
    <path d="M13 13Q14 19 19 20Q14 21 13 27Q12 21 7 20Q12 19 13 13ZM8 54Q9 59 13 60Q9 61 8 66Q7 61 3 60Q7 59 8 54Z" fill="#9778FF"/>
    <circle cx="111" cy="39" r="2.3" fill="#8864FA"/><circle cx="47" cy="89" r="1.6" fill="#8B66FF"/>
  </svg>;
}
export function Chat({lines,ready,open,onClose,send}:{lines:Line[];ready:boolean;open:boolean;onClose:()=>void;send:(text:string)=>boolean}){
  const [draft,setDraft]=useState("");
  const [picker,setPicker]=useState(false);
  const input=useRef<HTMLInputElement>(null);
  const scroll=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    if(scroll.current)scroll.current.scrollTop=scroll.current.scrollHeight;
  },[lines,open]);
  useEffect(()=>{if(!open || !ready){setPicker(false);if(!ready)setDraft("");}},[open,ready]);
  function submit(){
    if(ready && draft.trim() && send(draft.trim())){setDraft("");setPicker(false);input.current?.focus();}
  }
  return <aside aria-label="Chat" className={"chat "+(open?"open":"closed")}>
    <div className="chatHeader">
      <h2><MessageCircle size={22} strokeWidth={2.2}/>Chat</h2>
      <button className="plainIcon" aria-label="Close chat" title="Close chat" onClick={onClose}><PanelRightClose size={20} className="desktop"/><X size={22} className="mobile"/></button>
    </div>
    {lines.length===0 ? <div className="emptyChat">
      <Bubbles/>
      <h3>{ready?"Say hello!":"No messages yet"}</h3>
      <p>{ready?"Send a message to start the conversation.":"Your chat will appear here once you’re connected."}</p>
    </div> :
    <div ref={scroll} role="log" aria-live="polite" className="log">{lines.map((l,i)=><div className={l.mine?"line mine":"line"} key={l.time+"-"+i}>
      <span>{l.mine?"You":"Partner"} · {new Date(l.time).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})}</span>
      <p dir="auto">{l.text}</p></div>)}
    </div>}
    <div className="compose">
      {picker && <div className="picker" aria-label="Choose an emoji">{emojis.map(ch=><button key={ch} onClick={()=>{if(draft.length+ch.length<=800)setDraft(draft+ch);setPicker(false);input.current?.focus();}}>{ch}</button>)}</div>}
      <form onSubmit={e=>{e.preventDefault();submit();}}>
        <input placeholder="Type a message..." aria-label="Chat message" disabled={!ready} title={ready?"":"Start a video call to chat"} maxLength={800} ref={input} value={draft} onChange={e=>setDraft(e.target.value)} onFocus={()=>setPicker(false)}/>
        <button disabled={!ready} type="button" title="Emoji" aria-label="Emoji" aria-expanded={picker} className="plainIcon" onClick={()=>setPicker(!picker)}><Smile size={21}/></button>
        <button type="submit" disabled={!ready||!draft.trim()} title="Send message" aria-label="Send message" className="send"><Send size={18}/></button>
      </form>
    </div>
  </aside>;
}

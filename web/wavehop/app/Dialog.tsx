"use client";
import {useEffect,useRef,type ReactNode} from "react";
import {X} from "lucide-react";
export function Dialog({title,icon,close,children}:{title:string;icon:ReactNode;close:()=>void;children:ReactNode}){
  const box=useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    const el=box.current!;
    el.showModal();
    return ()=>el.close();
  },[]);
  return <dialog ref={box} aria-labelledby="modal-title" onCancel={e=>{e.preventDefault();close();}} onClick={e=>{if(e.target===box.current)close();}}>
    <div className="modalBody">
      <div className="modalTop"><div className="modalIcon">{icon}</div>
        <button type="button" aria-label="Close window" className="plainIcon" onClick={close}><X size={21}/></button>
      </div>
      <h2 id="modal-title">{title}</h2>
      {children}
    </div>
  </dialog>
}
export function Toggle({checked,title,detail,toggle,disabled=false}:{checked:boolean;title:string;detail:string;toggle:()=>void;disabled?:boolean}){
  return <button type="button" className="toggleRow" role="switch" aria-checked={checked} disabled={disabled} onClick={toggle}>
    <span><strong>{title}</strong><small>{detail}</small></span><i/>
  </button>
}
export function Rules(){
  return <div className="rules">
    <p><strong>Adults only.</strong> You must be 18 or older. We don’t verify ages or monitor live calls. End and report a call if someone appears underage.</p>
    <p><strong>Keep it respectful.</strong> No nudity, sexual content, hate, threats, harassment, spam or recording others.</p>
    <p><strong>Stay private.</strong> Don’t share your address, contact information or payment details. Others can record their screen. Direct calls may reveal your IP address to your partner.</p>
    <p><strong>You’re in control.</strong> Use End to leave or the flag to disconnect, block and report. Blocks use browser IDs and can’t stop someone using a new browser.</p>
  </div>
}

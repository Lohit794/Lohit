"use client";
import {useRef,useState,type RefObject} from "react";
import {type VideoCall,trackFlags} from "@/lib/call";

export function mediaError(e:unknown){
  const name=e instanceof Error?e.name:"";
  if(name==="NotAllowedError" || name==="SecurityError")return "Camera or microphone access is blocked. Allow it in your browser’s site settings, then try again.";
  if(name==="NotFoundError" || name==="OverconstrainedError")return "No matching camera or microphone was found. Check your devices and try again.";
  if(name==="NotReadableError" || name==="AbortError")return "The camera or microphone is busy. Close other apps using it and retry.";
  return "Camera access needs a supported browser. Open this link directly in Chrome, Safari, Edge or Firefox.";
}
export function useCamera(call:RefObject<VideoCall|null>, notify:(text:string)=>void){
  const preview=useRef<HTMLVideoElement>(null);
  const stream=useRef<MediaStream|null>(null);
  const [flags,setFlags]=useState({video:false,audio:false});
  const [busy,setBusy]=useState(false);
  const [back,setBack]=useState(false);
  const [mirror,setMirror]=useState(true);
  const [lite,setLite]=useState(false);
  const version=useRef(0);
  function show(){
    if(!stream.current)return;
    setFlags(trackFlags(stream.current));
    if(preview.current){
      preview.current.srcObject=stream.current;
      preview.current.muted=true;
      void preview.current.play().catch(()=>{});
    }
    call.current?.flags();
  }
  function stop(){
    version.current++;
    stream.current?.getTracks().forEach(t=>t.stop());
    stream.current=null;
    if(preview.current)preview.current.srcObject=null;
    setFlags({video:false,audio:false});
    setBusy(false);
    setBack(false);
  }
  function constraints(facing:boolean,exact=false,value=lite){
    return {facingMode:exact?{exact:facing?"environment":"user"}:{ideal:facing?"environment":"user"},
      width:{ideal:value?480:960,max:value?640:1280},height:{ideal:value?360:540,max:value?480:720},
      frameRate:{ideal:value?15:24,max:value?18:30}};
  }
  function watch(track:MediaStreamTrack){
    track.onended=()=>{
      const s=stream.current;
      if(s && s.getTrackById(track.id)){
        s.removeTrack(track);show();
        notify(track.kind==="video"?"Camera disconnected.":"Microphone disconnected.");
      }
    };
  }
  async function start(){
    if(!navigator.mediaDevices?.getUserMedia || typeof RTCPeerConnection==="undefined"){
      throw new Error("unavailable");
    }
    const v=++version.current;
    setBusy(true);
    try{
      const opts={video:!stream.current?.getVideoTracks().length && constraints(back),audio:!stream.current?.getAudioTracks().length && {echoCancellation:true,noiseSuppression:true,autoGainControl:true}};
      if(opts.video || opts.audio){
        const added=await navigator.mediaDevices.getUserMedia(opts);
        if(v!==version.current){added.getTracks().forEach(t=>t.stop());return;}
        const s=stream.current ||= new MediaStream();
        added.getTracks().forEach(t=>{watch(t);s.addTrack(t);});
      }
      show();
      return stream.current!;
    }finally{if(version.current===v)setBusy(false);}
  }
  async function toggle(kind:"video"|"audio",flip=false){
    if(busy)return;
    const v=++version.current;
    setBusy(true);
    const old=stream.current?.getTracks().find(t=>t.kind===kind);
    const freshFace=flip?!back:back;
    try{
      if(old && !flip){
        old.enabled=!old.enabled;
        show();return;
      }
      if(!navigator.mediaDevices?.getUserMedia)throw new Error("unsupported");
      if(flip && old){
        const cameras=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==="videoinput");
        if(cameras.length<=1){notify("Only one camera is available on this device.");return;}
      }
      const s=stream.current ||= new MediaStream();
      const acquire=(exact:boolean)=>navigator.mediaDevices.getUserMedia({
        audio:kind==="audio" && {echoCancellation:true,noiseSuppression:true,autoGainControl:true},
        video:kind==="video" && constraints(freshFace,exact)
      });
      let added:MediaStream;
      try{added=await acquire(flip);}
      catch(e){
        if(!flip || !old || version.current!==v || !(e instanceof Error) || !["NotReadableError","AbortError"].includes(e.name))throw e;
        // Mobile devices often cannot open both cameras at the same time.
        old.stop();s.removeTrack(old);show();
        try{added=await acquire(true);}catch{
          if(version.current!==v)return;
          added=await acquire(false);
        }
      }
      if(version.current!==v){added.getTracks().forEach(t=>t.stop());return;}
      const next=added.getTracks()[0];
      if(!next)throw new Error("unavailable");
      try{
        if(call.current)await call.current.replace(kind,next);
      }catch(e){next.stop();throw e;}
      if(version.current!==v){next.stop();return;}
      if(old){old.stop();s.removeTrack(old);}
      s.addTrack(next);watch(next);
      if(kind==="video")setBack(next.getSettings().facingMode==="environment");
      show();
    }catch(e){
      if(version.current===v)notify(flip && e instanceof Error && e.name==="OverconstrainedError"?"No second camera was found.":mediaError(e));
    }finally{if(version.current===v)setBusy(false);}
  }
  async function quality(value:boolean){
    try{
      const track=stream.current?.getVideoTracks()[0];
      if(track)await track.applyConstraints(constraints(back,false,value));
      setLite(value);
    }catch{notify("This camera can’t change resolution right now.");}
  }
  return {preview,stream,start,stop,flags,busy,back,mirror,setMirror,lite,quality,toggle};
}

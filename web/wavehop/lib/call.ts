import { uuid, type Mode, type EventPacket, type Reply } from "./rules.ts";

export type Flags = {audio:boolean;video:boolean};
export type Phase = "asking" | "waiting" | "linking" | "live" | "reconnecting" | "ended" | "idle";
export type CallOptions = {
  mode:Mode;
  room:string;
  lane:string;
  previous?:string;
  device:string;
  stream:MediaStream;
  change:(phase:Phase)=>void;
  onVideo:(stream:MediaStream)=>void;
  onFlags:(flags:Flags)=>void;
  onText:(content:string)=>void;
  onEnd:(message:string)=>void;
  // Used to run the same connection flow with two local WebRTC peers in tests.
  transport?:typeof request;
  ice?:RTCIceServer[];
};
const sleep=(ms:number)=>new Promise<void>(done=>setTimeout(done,ms));
const errors:Record<string,string>={
  expired:"This call link has expired or is already in use.",
  busy:"Another tab is already in a call. Close it or wait a few seconds.",
  limit:"Please wait a minute before starting another call.",
  paused:"Matching is paused for this browser after multiple reports.",
  invalid:"This session is invalid. Reload the page and try again.",
  ended:"The other person left the call."
};
export function browserKey(){
  try {
    const saved=localStorage.getItem("wavehop-device");
    if(saved && uuid.test(saved))return saved;
    const key=crypto.randomUUID();
    localStorage.setItem("wavehop-device",key);
    return key;
  } catch { return crypto.randomUUID(); }
}
export async function request(body:Record<string,unknown>,keepalive=false):Promise<Reply> {
  const ac=new AbortController();
  const timer=setTimeout(()=>ac.abort(),11000);
  try {
    const res=await fetch("/api/match",{
      method:"POST",headers:{"Content-Type":"application/json"},cache:"no-store",
      body:JSON.stringify(body),signal:ac.signal,keepalive
    });
    if(!res.ok) throw new Error("offline");
    return await res.json();
  }finally{clearTimeout(timer);}
}
export function trackFlags(stream:MediaStream):Flags {
  const live=(t:MediaStreamTrack)=>t.enabled && t.readyState==="live";
  return {video:stream.getVideoTracks().some(live), audio:stream.getAudioTracks().some(live)};
}
export class VideoCall {
  options:CallOptions;
  key=crypto.randomUUID();
  active=true;
  matched=false;
  connected=false;
  private pc:RTCPeerConnection|null=null;
  private pipe:RTCDataChannel|null=null;
  private cursor=0;
  private sequence=0;
  private pending:RTCIceCandidateInit[]=[];
  private sentDescription=false;
  private sendChain=Promise.resolve();
  private waitTimer?:ReturnType<typeof setTimeout>;
  private reconnectTimer?:ReturnType<typeof setTimeout>;
  private candidateTimer?:ReturnType<typeof setTimeout>;
  private recent:number[]=[];
  private senders:Partial<Record<"audio"|"video",RTCRtpSender>>={};
  constructor(opts:CallOptions){this.options=opts;}
  private api(data:Record<string,unknown>,keep=false){
    return (this.options.transport||request)({...data,key:this.key,device:this.options.device},keep);
  }
  private fail(message:string){
    if(!this.active)return;
    this.close();
    this.options.onEnd(message);
  }
  close() {
    if(!this.active)return;
    this.active=false;
    clearTimeout(this.waitTimer);
    clearTimeout(this.candidateTimer);
    clearTimeout(this.reconnectTimer);
    try{if(this.pipe?.readyState==="open")this.pipe.send('{"type":"bye"}');}catch{}
    this.pipe?.close();
    this.pc?.close();
    void this.api({op:"leave"},true).catch(()=>{});
  }
  async flag(reason?:string){
    return this.api({op:reason?"report":"block",reason});
  }
  async start(){
    const {mode,lane,room,previous}=this.options;
    let first=true,cleaned=false,errorsInRow=0;
    const born=Date.now();
    while(this.active){
      const live=this.connected;
      let res:Reply;
      try{
        res=await this.api(first?{op:"join",mode,lane,room,previous,adult:true}:
          live?{op:"live",clear:!cleaned}:{op:"poll",cursor:this.cursor,waiting:!this.matched && mode==="random"});
        if(!this.active){
          if(first) void this.api({op:"leave"},true).catch(()=>{});
          return;
        }
        if(live)cleaned=true;
        first=false;
        errorsInRow=0;
      }catch{
        if(!this.active)return;
        if(++errorsInRow>=3 && !this.connected){this.fail("Couldn’t reach the matching service. Check your internet and retry.");return;}
        await sleep(live?9000:1300);
        continue;
      }
      if(res.state==="waiting"){
        this.options.change("waiting");
        if(Date.now()-born>600000) { this.fail("The 10-minute wait ended. Start again when you’re ready.");return; }
      }else if(res.state==="matched"){
        try {
          if(!this.matched){
            this.matched=true;
            this.options.change("linking");
            await this.prepare(!!res.initiator);
          }
          for (const event of res.inbox || []){
            if(!this.active || this.connected)break;
            await this.receive(event.data,!!res.initiator);
            this.cursor=Math.max(this.cursor,event.seq);
          }
        }catch{this.fail("We couldn’t set up this call. Please try another connection.");return;}
      }else{
        if(this.connected && res.state==="expired" && this.pipe?.readyState==="open")return;
        this.fail(errors[res.state] || "This call is unavailable. Please try again.");
        return;
      }
      if(!this.active)return;
      await sleep(live?10000:this.matched?620:mode==="host"?1800:Date.now()-born>30000?3300:1700);
    }
  }
  private queue(packet:EventPacket){
    const serial=++this.sequence;
    this.sendChain=this.sendChain.then(async()=>{
      for(let tries=0;tries<3 && this.active && !this.connected;tries++){
        try{
          const res=await this.api({op:"signal",packet,serial});
          if(this.active && !this.connected && res.state!=="ok") this.fail(errors[res.state]||"Call setup ended.");
          return;
        }catch{await sleep(500);}
      }
      if(!this.connected)this.fail("Network interrupted while connecting. Please try again.");
    });
  }
  private flush(){
    if(this.sentDescription && this.pending.length && this.active && !this.connected){
      while(this.pending.length) this.queue({candidates:this.pending.splice(0,16)});
    }
  }
  private async publish(sdp:RTCSessionDescriptionInit){
    if(!this.active)return;
    await this.pc!.setLocalDescription(sdp);
    if(!this.active)return;
    this.queue({description:{type:sdp.type,sdp:sdp.sdp}});
    this.sentDescription=true;
    this.flush();
  }
  private async prepare(offerer:boolean){
    const {stream,onVideo,change,ice}=this.options;
    const pc=this.pc=new RTCPeerConnection({iceServers:ice??[
      {urls:"stun:stun.cloudflare.com:3478"},{urls:"stun:stun.l.google.com:19302"}
    ],bundlePolicy:"max-bundle"});
    const remote=new MediaStream();
    pc.ontrack=(e)=>{
      if(!this.active)return;
      if(!remote.getTrackById(e.track.id))remote.addTrack(e.track);
      onVideo(remote);
    };
    pc.onicecandidate=e=>{
      if(!this.active || this.connected)return;
      if(e.candidate?.candidate){
        this.pending.push(e.candidate.toJSON());
        clearTimeout(this.candidateTimer);
        this.candidateTimer=setTimeout(()=>this.flush(),100);
      }else this.flush();
    };
    const failed="These networks couldn’t connect directly. Try switching between Wi-Fi and mobile data.";
    this.waitTimer=setTimeout(()=>this.fail(failed),28000);
    pc.onconnectionstatechange=()=>{
      if(!this.active)return;
      if(pc.connectionState==="failed")this.fail(this.connected?"The connection was lost.":failed);
      else if(pc.connectionState==="disconnected" && this.connected){
        clearTimeout(this.reconnectTimer);
        change("reconnecting");
        this.reconnectTimer=setTimeout(()=>this.fail("The connection was lost."),11000);
      }else if(pc.connectionState==="connected"){
        clearTimeout(this.reconnectTimer);
        if(this.connected)change("live");
      }
    };
    // Reserve both media sections even if a local camera or microphone is currently off.
    if(offerer){
      for(const kind of ["audio","video"] as const){
        const track=stream.getTracks().find(t=>t.kind===kind);
        this.senders[kind]=pc.addTransceiver(track||kind,{direction:"sendrecv",streams:[stream]}).sender;
      }
      this.channel(pc.createDataChannel("wavehop",{ordered:true}));
      await this.publish(await pc.createOffer());
    }else pc.ondatachannel=e=>this.channel(e.channel);
  }
  private async receive(packet:EventPacket,offerer:boolean){
    const pc=this.pc!;
    if(packet.description){
      if(packet.description.type!==(offerer?"answer":"offer") || pc.remoteDescription) throw new Error("Unexpected negotiation");
      await pc.setRemoteDescription(packet.description);
      if(!offerer){
        for(const tr of pc.getTransceivers()){
          const kind=tr.receiver.track.kind as "audio"|"video";
          const track=this.options.stream.getTracks().find(t=>t.kind===kind);
          tr.direction="sendrecv";
          if(track)await tr.sender.replaceTrack(track);
          this.senders[kind]=tr.sender;
        }
        await this.publish(await pc.createAnswer());
      }
    }
    for(const candidate of packet.candidates||[]) {
      if(!this.active)break;
      try {await pc.addIceCandidate(candidate);}catch{/* Other network interfaces can still work. */}
    }
  }
  private channel(ch:RTCDataChannel){
    if(ch.label!=="wavehop" || this.pipe || !this.active){ch.close();return;}
    this.pipe=ch;
    ch.onopen=()=>{
      if(!this.active || this.connected)return;
      clearTimeout(this.waitTimer);
      this.connected=true;
      this.options.change("live");
      this.flags();
    };
    ch.onclose=()=>this.fail("The other person left the call.");
    ch.onerror=()=>this.fail("The call was interrupted.");
    ch.onmessage=e=>{
      if(!this.active || typeof e.data!=="string" || e.data.length>4500)return;
      const time=Date.now();
      this.recent=this.recent.filter(t=>time-t<4000);
      if(this.recent.length>45){this.fail("Call ended because too many messages were sent.");return;}
      this.recent.push(time);
      try{
        const msg=JSON.parse(e.data);
        if(msg.type==="bye")this.fail("The other person left the call.");
        else if(msg.type==="flags" && typeof msg.audio==="boolean" && typeof msg.video==="boolean")
          this.options.onFlags({audio:msg.audio,video:msg.video});
        else if(msg.type==="text" && typeof msg.content==="string" && msg.content.trim() && msg.content.length<=800)
          this.options.onText(msg.content);
      }catch{}
    };
    if(ch.readyState==="open")ch.onopen(new Event("open"));
  }
  private send(data:object){
    if(!this.active || this.pipe?.readyState!=="open" || this.pipe.bufferedAmount>65000)return false;
    try{this.pipe.send(JSON.stringify(data));return true;}catch{return false;}
  }
  message(content:string){return this.send({type:"text",content});}
  flags(){this.send({type:"flags",...trackFlags(this.options.stream)});}
  async replace(kind:"video"|"audio",track:MediaStreamTrack|null){
    if(this.senders[kind])await this.senders[kind]!.replaceTrack(track);
    this.flags();
  }
}

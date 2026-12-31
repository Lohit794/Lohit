'use strict';
var worker,lang,source,context,id=0;
function stopLine(){
 id=0;
 if(source){
   source.onended=null;
   try{source.stop()}catch(e){}
   source.disconnect();source=null
 }
}
function fail(n){
 if(n!==id)return;
 stopLine();
 if(worker){worker.terminate();worker=null}
 Narration.finish(n,false)
}
function readLine(n,locale,rate,text){
 stopLine();id=n;
 try{
  if(!context)context=new AudioContext();
  if(context.state==='suspended')context.resume().catch(function(){fail(n)});
  if(lang!==locale&&worker){worker.terminate();worker=null}
  lang=locale;
  if(!worker)worker=new Worker('/voice/reader.js');
  worker.onerror=function(){fail(n)};
  worker.onmessage=async function(msg){
    if(n!==id||msg.data.id!==n)return;
    try{
     if(msg.data.error)throw new Error();
     var output=await context.decodeAudioData(msg.data.buffer);
     if(n!==id)return;
     source=context.createBufferSource();source.buffer=output;source.connect(context.destination);
     source.onended=function(){
       if(n!==id)return;
       stopLine(); Narration.finish(n,true)
     };
     source.start();
    }catch(e){fail(n)}
  };
  worker.postMessage({id:n,speed:Math.round(rate*157),text:text});
 }catch(e){fail(n)}
}

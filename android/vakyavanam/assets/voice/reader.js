// Isolated speech engine running meSpeak (GPL). The source ships alongside this file.
var module={exports:{}}
importScripts('ESpeak.js')
var ESpeakEngine=module.exports
function require(name){ if(name==='./ESpeak.js')return ESpeakEngine;throw Error('Invalid voice module') }
module={exports:{}}
importScripts('index.js')
const synth=module.exports
const ready=Promise.all(['mespeak_config.json','en-us.json'].map(p=>fetch(p).then(res=>res.json()))).then(([config,voice])=>{
  synth.loadConfig(config)
  synth.loadVoice(voice)
})
onmessage=async({data})=>{
  try{
    await ready
    const bytes=Uint8Array.from(synth.speak(data.text,{rawdata:'array',pitch:51,amplitude:95,speed:data.speed}))
    if(bytes.length<48)throw Error('No speech')
    postMessage({id:data.id,buffer:bytes.buffer},[bytes.buffer])
  }catch{postMessage({id:data.id,error:true})}
}

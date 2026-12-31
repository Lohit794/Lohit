import vm from 'node:vm'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {fileURLToPath} from 'node:url'
const folder = 'assets/voice/'
const chapter = JSON.parse(fs.readFileSync('assets/text/GEN/1.json','utf8'))
const output = new Map()
function postMessage({id,buffer,error}){
  assert.equal(error,undefined)
  const raw=Buffer.from(buffer)
  assert(raw.length>10000)
  assert.equal(raw.toString('ascii',0,4),'RIFF')
  assert.equal(raw.toString('ascii',8,12),'WAVE')
  assert(raw.subarray(44).some(b=>b>80))
  output.set(id,raw.length)
}
const sandbox=vm.createContext({console, setTimeout, clearTimeout, postMessage,fetch: async p=>({json:()=>JSON.parse(fs.readFileSync(folder+p,'utf8'))})})
sandbox.self=sandbox
sandbox.importScripts=(name)=>vm.runInContext(fs.readFileSync(folder+name,'utf8'),sandbox,{filename:name})
sandbox.importScripts('reader.js')
for(const [id,text] of chapter.verses.slice(0,3)) await sandbox.onmessage({data:{id,text,speed:157}})
assert.equal(output.size,3)
console.log('Generated English speech samples in bytes', [...output.values()])

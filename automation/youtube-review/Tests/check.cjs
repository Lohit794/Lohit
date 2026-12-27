// Entirely offline. These are simulations, not Google integration tests.
'use strict';
const fs=require('node:fs'), crypto=require('node:crypto'), path=require('node:path'), vm=require('node:vm'), assert=require('node:assert/strict');
const read=p=>fs.readFileSync(path.join(__dirname,'..','Google',p),'utf8');
const src=read('Code.gs'), manifest=JSON.parse(read('appsscript.json'));
assert.equal(manifest.dependencies.enabledAdvancedServices.length,3);
assert(!manifest.oauthScopes.some(s=>/auth\/(gmail\.modify|drive|youtube)$/.test(s)));
assert.equal((src.match(/YouTube\.Videos\.insert\(/g)||[]).length,1);
const hash=v=>crypto.createHash('sha256').update(v).digest('hex');
const to64=s=>Buffer.from(s).toString('base64url'), owner='lohit@example.com';
const channel='UCA_N9ms_QZT3ojXB9Aczv0w';
let count=0;
function run(name,test) {test(); console.log('PASS',++count,name);}
function mock() {
 const s={now:1797573900000,rec:[],db:{},mail:[],triggers:[],channel,media:Buffer.from('sample MP4'),thread:null,held:false};
 const blob=x=>({getBytes:()=>Buffer.from(x),getDataAsString:()=>Buffer.from(x).toString(),setContentType:()=>blob(x)});
 const db={getProperty:k=>s.db[k]??null,setProperty:(k,v)=>s.db[k]=v,deleteProperty:k=>delete s.db[k]};
 s.f={id:'file1',name:'test.mp4',size:s.media.length,mimeType:'video/mp4',ownedByMe:true,shared:false,version:'5',modifiedTime:'2026-12-18T07:01:00Z',sha256Checksum:hash(s.media),parents:['folder']};
 s.folder={id:'folder',ownedByMe:true,shared:false,mimeType:'application/vnd.google-apps.folder'};
 const ctx={
   console:{log(){}},Date:class extends Date {static now(){return s.now;}},
   LockService:{getUserLock:()=>({tryLock:()=>!s.held,releaseLock(){}})},
   PropertiesService:{getUserProperties:()=>db},
   Utilities:{base64Encode:t=>Buffer.from(t).toString('base64'),base64EncodeWebSafe:to64,base64DecodeWebSafe:t=>Buffer.from(t,'base64url'),newBlob:blob,Charset:{UTF_8:'utf8'},DigestAlgorithm:{SHA_256:'sha256'},computeDigest:(alg,b)=>Array.from(crypto.createHash('sha256').update(b).digest()),getUuid:()=>crypto.randomUUID(),formatDate:()=>''},
   ScriptApp:{getProjectTriggers:()=>s.triggers,newTrigger:fn=>({timeBased:()=>({everyMinutes:n=>({create:()=>s.triggers.push({getHandlerFunction:()=>fn,minutes:n})})})}),deleteTrigger:t=>s.triggers.splice(s.triggers.indexOf(t),1)},
   Drive:{Files:{create:()=>s.folder,get:id=>id==='folder'?s.folder:(s.replaced||s.f),list:()=>({files:[s.f]})}},
   DriveApp:{getFileById:id=>({getBlob:()=>blob(s.media)})},
   Gmail:{Users:{getProfile:()=>({emailAddress:owner}),Messages:{send:(r,acct)=>{const raw=Buffer.from(r.raw,'base64url').toString();assert.equal(acct,'me');assert(raw.includes('To: '+owner+'\r\n'));s.mail.push(raw);return {id:'id'+s.mail.length,threadId:'thread'+s.mail.length}}},Threads:{get:()=>s.thread}}},
   YouTube:{Channels:{list:()=>({items:[{id:s.channel}]})},Videos:{insert:(o,p,b,opts)=>{assert.equal(o.status.privacyStatus,'private');assert.equal(opts.notifySubscribers,false);assert.equal(s.db['attempt:'+hash(b.getBytes())],'CHECK_STUDIO');s.rec.push(o); if(s.error)throw Error('timeout');return {id:'test',snippet:{channelId:channel},status:{privacyStatus:'private'}};}}}
 };
 vm.createContext(ctx);vm.runInContext(src,ctx);
 s.ctx=ctx; s.tick=()=>ctx.checkQueue();s.setup=()=>ctx.setup();
 s.job=()=>JSON.parse(s.db['job:file1']);
 s.prepare=()=>{s.setup();s.tick();s.now+=1000;let j=s.job();
    s.thread={id:j.thread,messages:[{id:j.id,threadId:j.thread,labelIds:['SENT','INBOX'],internalDate:String(j.sent),payload:{headers:[{name:'Subject',value:j.subject},{name:'From',value:owner},{name:'Message-Id',value:'<review@example.com>'}]}}]};return s};
 s.reply=(body='Allow')=>{s.now+=2000;const j=s.job();const m={id:'answer',threadId:j.thread,internalDate:String(s.now),labelIds:['SENT','INBOX'],payload:{mimeType:'text/plain',headers:[{name:'From',value:'Lohit <'+owner+'>'},{name:'To',value:owner},{name:'Subject',value:'Re: '+j.subject},{name:'In-Reply-To',value:'<review@example.com>'}],body:{data:to64(body)}}};s.thread.messages.push(m);return m};
 return s;
}
run('Setup checks the exact channel and creates only one timer',()=>{const s=mock();s.setup();s.setup();assert.equal(s.triggers.length,1);assert.equal(s.triggers[0].minutes,5);assert.equal(s.rec.length,0)});
run('No upload without a reply',()=>{const s=mock().prepare();s.tick();assert.equal(s.job().state,'WAIT');assert.equal(s.rec.length,0)});
run('Single matching Allow causes exactly one simulated private insert',()=>{const s=mock().prepare();s.reply();s.tick();s.tick();assert.equal(s.job().state,'DONE');assert.equal(s.rec.length,1)});
run('Android Gmail quoted original with matching nonce',()=>{const s=mock().prepare();s.reply('Allow\r\n\r\nOn Fri, 18 Dec 2026, Lohit <'+owner+'> wrote:\r\n\r\n> Review '+s.job().nonce+'\r\n> text');s.tick();assert.equal(s.rec.length,1)});
for (const [name,edit] of Object.entries({
 'Forwarded Allow':(s,m)=>m.payload.headers[0].value='forwarder@example.com',
 'Spoofed sender without SENT':(s,m)=>m.labelIds=['INBOX'],
 'Deleted response':(s,m)=>m.labelIds.push('TRASH'),
 'Draft reply':(s,m)=>m.labelIds=['DRAFT'],
 'Reply to a different video':(s,m)=>m.payload.headers[3].value='<other@example.com>',
 'Reply in another thread':(s,m)=>m.threadId='wrong',
 'Expired approval':s=>s.now+=86400000,
 'Conflicting answers':s=>s.reply('Cancel'),
 'File edits invalidate preview':s=>s.f.version='6',
 'Changed title':s=>s.f.name='Something new.mp4',
 'Changed metadata':s=>s.f.description='New description',
 'Snapshot changed between read and upload':s=>s.replaced={...s.f,version:'9'},
 'Different MP4 bytes':s=>s.media=Buffer.from('tampered'),
 'No other channel':s=>s.channel='other',
 'Shared file':s=>s.f.shared=true,
 'Shared folder':s=>s.folder.shared=true,
 'Run stopped':s=>s.ctx.stopAutomation(),
 'Paused then restarted':s=>{s.ctx.stopAutomation();s.setup()},
 'Overlapping check':s=>s.held=true,
 'No tag or title can enable publishing':s=>s.f.description='{"privacyStatus":"public"}',
 'Oversize input':s=>s.f.size=330000000,
 'Automated mail':(s,m)=>m.payload.headers.push({name:'Auto-Submitted',value:'auto-replied'}),
 'Not addressed to owner':(s,m)=>m.payload.headers[1].value='someone@example.com'
})) run(name,()=>{const s=mock().prepare(),m=s.reply();edit(s,m);try{s.tick()}catch(e){if(!/Stopped\. Select|queue must remain/.test(e.message))throw e}assert.equal(s.rec.length,0)});
for(const t of ['allow','ALLOW','Do not Allow','> Allow','No\n\n> Allow','Allow tomorrow','Allow\nno','Allow\n\nOn 18 Dec wrote:\n> Review different',''])run('Reject '+JSON.stringify(t),()=>{const s=mock().prepare();s.reply(t);s.tick();assert.equal(s.rec.length,0)});
run('No automatic retry after an ambiguous network failure',()=>{const s=mock().prepare();s.error=true;s.reply();s.tick();s.tick();assert.equal(s.job().state,'CHECK_STUDIO');assert.equal(s.rec.length,1)});
run('Do not duplicate a renamed or re-added upload',()=>{const s=mock().prepare();s.reply();s.tick();s.f.id='copy';s.f.name='Reupload.mp4';s.tick();assert.equal(s.rec.length,1);assert(!s.db['job:copy'])});
run('Both Telugu presets fit YouTube metadata limits',()=>{const s=mock();for (const k of ['METEOR','ASTRA']) {const sn=s.ctx.metadata_({name:'x.mp4',sha256Checksum:vm.runInContext(k,s.ctx)}).snippet;assert(sn.title.includes('Shorts'));assert.equal(sn.defaultLanguage,'te')}});
console.log('All '+count+' offline checks passed. No network calls were made.');

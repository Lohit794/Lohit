// Personal project. Never share editor access, publish as a web app, or paste tokens here.
// Run setup once. Run stopAutomation to stop and invalidate every pending approval.
const CHANNEL = 'UCA_N9ms_QZT3ojXB9Aczv0w';
const HANDLE = '@Lohit.Officiall';
const FOLDER = 'Lohit • YouTube previews';
const LIMIT = 32 * 1024 * 1024;
const VALID_MS = 24 * 3600 * 1000;
const FIELDS = 'id,name,description,mimeType,size,modifiedTime,version,sha256Checksum,ownedByMe,shared,trashed,parents';
const METEOR = '49caa8ebbca1fe3df774cb726d7637c1eee3cf592fd200b8b3e6df510c90494b';
const ASTRA = 'fb978417aaf640cd68054f1b26ae98b18b79d685aaa3bbfc4b7ee062d21939cc';

function setup() {
  return locked_(function() {
    const owner = owner_();
    checkChannel_();
    const db = PropertiesService.getUserProperties();
    let id = db.getProperty('folder');
    if (!id) {
      const f = Drive.Files.create({name:FOLDER, mimeType:'application/vnd.google-apps.folder'}, null, {fields:'id'});
      id = f.id;
      if (!id) throw Error('No queue folder was created.');
      db.setProperty('folder',id);
    }
    folder_(id);
    if (!db.getProperty('run')) db.setProperty('run',Utilities.getUuid());
    if (!ScriptApp.getProjectTriggers().some(t=>t.getHandlerFunction()==='checkQueue')) {
      ScriptApp.newTrigger('checkQueue').timeBased().everyMinutes(5).create();
    }
    const url = 'https://drive.google.com/drive/folders/'+id;
    console.log('Queue for '+HANDLE+' — '+url);
    sendSelf_(owner,'Lohit - private YouTube queue ready',
      ['మీ వీడియో ఇక్కడ పెట్టండి.','Add your finished MP4 to your private folder.',url,
       'Every five minutes the script looks for new videos. Keep each file under 32 MiB.',
       'Watch the preview, verify the details and reply Allow to that specific email within 24 hours.',
       'There is no public upload step. This welcome email cannot authorize anything.'].join('\n\n'));
    return url;
  });
}
function stopAutomation() {
  return locked_(function() {
    PropertiesService.getUserProperties().deleteProperty('run');
    ScriptApp.getProjectTriggers().filter(t=>t.getHandlerFunction()==='checkQueue').forEach(t=>ScriptApp.deleteTrigger(t));
    console.log('Stopped. All pending approvals are invalid. No Drive files or videos were deleted.');
  });
}
function locked_(action) {
  const lock=LockService.getUserLock();
  if (!lock.tryLock(1000)) return;
  try { return action(); } finally { lock.releaseLock(); }
}
function owner_() {
  const who=Gmail.Users.getProfile('me').emailAddress.toLowerCase();
  if (!/^[a-z0-9_.+-]+@[a-z0-9.-]+\.[a-z]+$/.test(who)) throw Error('A Gmail mailbox is required.');
  return who;
}
function checkChannel_() {
  const c = YouTube.Channels.list('id',{mine:true,maxResults:2});
  if (!c.items || c.items.length!==1 || c.items[0].id!==CHANNEL) {
    throw Error('Stopped. Select the exact YouTube channel '+HANDLE+' in the Google account. No upload was attempted.');
  }
}
function folder_(id) {
  const f=Drive.Files.get(id,{fields:'id,mimeType,trashed,ownedByMe,shared'});
  if (!f.ownedByMe || f.trashed || f.shared!==false || f.mimeType!=='application/vnd.google-apps.folder')
    throw Error('The queue must remain a private, unshared folder in your own My Drive.');
}
function sendSelf_(owner,subject,body) {
  if (!/^[\x20-\x7e]+$/.test(subject)) throw Error('Invalid subject');
  const raw=['From: '+owner,'To: '+owner,'Subject: '+subject,
    'MIME-Version: 1.0','Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: base64','',
    Utilities.base64Encode(body,Utilities.Charset.UTF_8).match(/.{1,76}/g).join('\r\n')].join('\r\n');
  const r=Gmail.Users.Messages.send({raw:Utilities.base64EncodeWebSafe(raw,Utilities.Charset.UTF_8)},'me');
  if (!r || !r.id || !r.threadId) throw Error('No Gmail receipt');
  return r;
}
function hash_(input) {
  const bytes=typeof input==='string'?Utilities.newBlob(input).getBytes():input;
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,bytes).map(v=>('0'+((v+256)%256).toString(16)).slice(-2)).join('');
}
function metadata_(f) {
  let title=f.name.replace(/\.mp4$/i,'').replace(/_/g,' ').trim();
  let description='',tags=[],categoryId='22';
  if (f.sha256Checksum===METEOR) {
    title='రాలే చుక్క నిజంగా నక్షత్రమేనా? ✨ | Geminids & Ursids in Telugu #Shorts';
    description='ఒక చిన్న ఇసుక రేణువు ఆకాశంలో అంత వెలుగుని ఎలా ఇస్తుంది? జెమినిడ్స్ కథ తెలుసుకుందాం. చివరి ఆటలో మీకెన్ని ఉల్కలు కనిపించాయో కామెంట్‌లో చెప్పండి!\n\nఇది యానిమేషన్. తెలుగు గాత్రం AI సహాయంతో రూపొందించాం.\n\nScience: NASA Science, American Meteor Society. Earth maps: NASA Earth Observatory, Reto Stöckli and Robert Simmon. Moon: NASA/GSFC/Arizona State University. Voice: Vachik Bhava Indic, Viswam AI & SYSPIN.\n#Telugu #MeteorShower #Geminids #Shorts';
    tags=['Geminids','Ursids','meteor shower','Telugu science','ఉల్కాపాతం'];categoryId='28';
  } else if (f.sha256Checksum===ASTRA) {
    title='బంతి గీత మీద పడిందా? ChatGPT ఎలా గుర్తిస్తుంది? | GPT-6.3 Astra తెలుగులో #Shorts';
    description='వీడియోలో కదలికల్ని, శబ్దాల్ని కలిపి ఎలా అర్థం చేసుకోవచ్చో యానిమేషన్‌లో చూద్దాం. తెలుగు గాత్రం AI సహాయంతో రూపొందించాం.\n#ChatGPT #Telugu #Shorts';
    tags=['ChatGPT','Telugu tech','Astra'];categoryId='28';
  }
  // Optional Drive description, written by the owner. It can never control visibility or approvals.
  const note=(f.description||'').trim();
  if (note.charAt(0)==='{') {
    const o=JSON.parse(note);
    if (!o || Object.keys(o).some(k=>!['title','description','tags','categoryId'].includes(k))) throw Error('Unknown metadata setting');
    if ('title' in o) title=o.title;
    if ('description' in o) description=o.description;
    if ('tags' in o) tags=o.tags;
    if ('categoryId' in o) categoryId=o.categoryId;
  } else if (note) description=note;
  if (typeof title!=='string'||!title.trim()||title.length>100||/[<>\r\n]/.test(title)||
      typeof description!=='string'||/[<>]/.test(description)||Utilities.newBlob(description).getBytes().length>5000||
      !Array.isArray(tags)||tags.some(t=>typeof t!=='string'||!t.trim()||/[\r\n<>]/.test(t))||
      tags.join(',').length+tags.length*2>500||typeof categoryId!=='string'||!/^\d{1,3}$/.test(categoryId))
    throw Error('Invalid video details');
  const snippet={title:title.trim(),description,categoryId,defaultLanguage:'te',defaultAudioLanguage:'te'};
  if(tags.length) snippet.tags=tags;
  return {snippet,status:{privacyStatus:'private'}};
}
function review_(f,run,folder) {
  if (!f.ownedByMe||f.shared!==false||f.trashed||!f.parents||!f.parents.includes(folder)||
     f.mimeType!=='video/mp4'||!f.name.match(/\.mp4$/i)||/[\r\n]/.test(f.name)||
     !(Number(f.size)>0&&Number(f.size)<=LIMIT)||!/^[0-9a-f]{64}$/.test(f.sha256Checksum||'')) throw Error('Unavailable or unsafe file');
  const body=metadata_(f);
  const key=hash_(JSON.stringify([run,CHANNEL,folder,f.id,f.name,f.version,f.size,f.modifiedTime,f.sha256Checksum,body]));
  return {key,body};
}
function preview_(owner,f,r,now) {
  const nonce=Utilities.getUuid().replace(/-/g,'');
  const subject='Lohit review '+nonce.slice(0,16)+' - PRIVATE';
  const sn=r.body.snippet;
  const message=['Review '+nonce,'వీడియో చూసి వివరాలు సరిచూడండి.',
    'https://drive.google.com/file/d/'+f.id+'/view',
    'Upload only to '+HANDLE+' as PRIVATE. No subscriber notification.',
    'File — '+f.name+' ('+(Number(f.size)/1048576).toFixed(1)+' MiB)',
    'Title — '+sn.title,'Description —\n'+(sn.description||'(blank)'),
    'Tags — '+(sn.tags||[]).join(', '),'Category — '+sn.categoryId+' • Telugu',
    'Check your audience and disclosure settings in Studio before publishing.',
    'If correct, reply to THIS email from the same Gmail account with just the word Allow. No signature or extra words. Any other reply cancels this review.',
    '24-hour deadline (IST) — '+Utilities.formatDate(new Date(now+VALID_MS),'Asia/Kolkata','dd MMM yyyy, HH:mm'),
    'SHA-256 — '+f.sha256Checksum].join('\n\n');
  const m=sendSelf_(owner,subject,message);
  return {state:'WAIT',key:r.key,sent:now,id:m.id,thread:m.threadId,nonce,subject};
}
function header_(m,name) {
  const rows=(m.payload.headers||[]).filter(h=>h.name.toLowerCase()===name.toLowerCase());
  return rows.length===1?rows[0].value.trim():'';
}
function plain_(p) {
  if (!p||p.filename) return [];
  if (p.mimeType==='text/plain'&&p.body&&p.body.data)
    return [Utilities.newBlob(Utilities.base64DecodeWebSafe(p.body.data)).getDataAsString('UTF-8')];
  if (!/^multipart\//i.test(p.mimeType||'')) return [];
  return (p.parts||[]).reduce((a,b)=>a.concat(plain_(b)),[]);
}
function self_(address,owner) {
  const found=address.match(/^[^<>,\r\n]*<([^<>]+)>$/);
  return (found?found[1]:address).toLowerCase()===owner;
}
function strictAllow_(text,nonce) {
  const s=text.replace(/\r\n?/g,'\n').trim();
  if (s==='Allow') return true;
  // Gmail adds a quoted copy. Only accept an actual first-line reply with our exact quoted marker.
  const lines=s.split('\n');
  if (lines[0].trim()!=='Allow'||lines[1]===undefined||lines[1].trim()!=='') return false;
  const firstQuote=lines.findIndex(l=>l.trim().startsWith('>'));
  if (firstQuote<2||firstQuote>6||lines[firstQuote].replace(/^>\s*/,'').trim()!=='Review '+nonce) return false;
  const prefix=lines.slice(2,firstQuote).join(' ').trim();
  if (prefix && !/^On .{1,340} wrote:$/.test(prefix)) return false;
  return lines.slice(firstQuote).every(l=>!l.trim()||l.trim().startsWith('>'));
}
function decision_(job,owner,thread,now) {
  if (job.state!=='WAIT'||now>=job.sent+VALID_MS||now<job.sent) return 'EXPIRED';
  if (!thread||thread.id!==job.thread||!Array.isArray(thread.messages)) return 'STOP';
  const msgs=thread.messages,original=msgs.find(m=>m.id===job.id);
  if (!original||!original.labelIds.includes('SENT')||original.labelIds.includes('TRASH')||
      !self_(header_(original,'From'),owner)||header_(original,'Subject')!==job.subject) return 'STOP';
  const mid=header_(original,'Message-ID');
  if (!mid) return 'STOP';
  const replies=msgs.filter(m=>m.id!==job.id&&!(m.labelIds||[]).includes('DRAFT'));
  if (!replies.length) return 'WAIT';
  if (replies.length!==1) return 'STOP';
  const m=replies[0],labels=m.labelIds||[],t=Number(m.internalDate);
  if (m.threadId!==job.thread||!labels.includes('SENT')||labels.some(x=>['TRASH','SPAM'].includes(x))||
      !(t>=Math.max(job.sent,Number(original.internalDate)) && t<=now) ||
      !self_(header_(m,'From'),owner)||!self_(header_(m,'To'),owner)||
      header_(m,'In-Reply-To')!==mid||header_(m,'Subject').replace(/^Re:\s*/i,'')!==job.subject||
      header_(m,'Cc')||header_(m,'Bcc')||header_(m,'Auto-Submitted')||header_(m,'Precedence')) return 'STOP';
  const texts=plain_(m.payload);
  return texts.length===1&&strictAllow_(texts[0],job.nonce)?'YES':'STOP';
}
function readDecision_(job,owner) {
  if (Date.now()>=job.sent+VALID_MS) return 'EXPIRED';
  const thread=Gmail.Users.Threads.get('me',job.thread,{format:'full'});
  return decision_(job,owner,thread,Date.now());
}
function tryOne_(f,db,folder,run,owner) {
  const key='job:'+f.id,old=JSON.parse(db.getProperty(key)||'null');
  const seen='attempt:'+f.sha256Checksum;
  if (db.getProperty(seen)) return false;
  const r=review_(f,run,folder);
  function save(state) {db.setProperty(key,JSON.stringify({key:r.key,state}));}
  if (!old || old.key!==r.key) {
    save('PREPARING');
    const job=preview_(owner,f,r,Date.now());
    db.setProperty(key,JSON.stringify(job));
    return true;
  }
  if (old.state!=='WAIT') return false;
  const decision=readDecision_(old,owner);
  if (decision==='WAIT') return false;
  if (decision!=='YES') {
    save(decision);
    sendSelf_(owner,'Lohit - review closed '+old.nonce.slice(0,12),
      'No video uploaded. Review expired, was cancelled or did not match. Rename your file for a new review.');
    return true;
  }
  checkChannel_();
  const blob=DriveApp.getFileById(f.id).getBlob();
  if (hash_(blob.getBytes())!==f.sha256Checksum) { save('CHANGED'); return true; }
  folder_(folder);
  const latest=Drive.Files.get(f.id,{fields:FIELDS});
  const verified=review_(latest,run,folder);
  if (old.key!==verified.key||db.getProperty('run')!==run||db.getProperty(seen)||
      readDecision_(old,owner)!=='YES') {save('CHANGED');return true;}
  if (verified.body.status.privacyStatus!=='private') throw Error('Private uploads only');
  // Lock the digest BEFORE contacting YouTube. Do not replay an uncertain network result.
  db.setProperty(seen,'CHECK_STUDIO');
  save('IN_FLIGHT');
  let result;
  try {
    result=YouTube.Videos.insert(verified.body,'snippet,status',blob.setContentType('video/mp4'),{notifySubscribers:false});
    if (!result||!result.id||!result.status||result.status.privacyStatus!=='private'||
        !result.snippet||result.snippet.channelId!==CHANNEL) throw Error('Unverified result');
  } catch(e) {
    save('CHECK_STUDIO');
    sendSelf_(owner,'Lohit - check Studio before retrying','The upload result was uncertain for '+f.name+'. Check https://studio.youtube.com/ before any manual action. This digest will not retry automatically.');
    return true;
  }
  db.setProperty(seen,'DONE:'+result.id);
  save('DONE');
  sendSelf_(owner,'Lohit - YouTube accepted a private upload',
    verified.body.snippet.title+'\n\nPrivate only. Check processing, audience and disclosures here.\nhttps://studio.youtube.com/video/'+result.id+'/edit');
  return true;
}
function checkQueue() {
  return locked_(function(){
    const db=PropertiesService.getUserProperties(), run=db.getProperty('run'), folder=db.getProperty('folder');
    if (!run||!folder) return;
    folder_(folder);
    let page,owner,found=0;
    const start=Date.now();
    do {
      const opts={q:"'"+folder+"' in parents and trashed = false and mimeType = 'video/mp4'",
        orderBy:'modifiedTime desc',fields:'nextPageToken,files('+FIELDS+')',pageSize:50};
      if (page) opts.pageToken=page;
      const res=Drive.Files.list(opts);
      for (const f of (res.files||[])) {
        if (++found>250||Date.now()-start>160000) return;
        if (!f.ownedByMe||f.shared!==false||f.trashed||!f.sha256Checksum||!f.name.match(/\.mp4$/i)) continue;
        if (db.getProperty('attempt:'+f.sha256Checksum)) continue;
        if (!owner) owner=owner_();
        try {review_(f,run,folder);}
        catch(e) {
          const warn='warn:'+f.id;
          if (db.getProperty(warn)!==String(f.version)) {
            db.setProperty(warn,String(f.version));
            sendSelf_(owner,'Lohit - file needs attention','Skipped '+f.name+'. Use a private MP4 up to 32 MiB. Check title, tags and description. No upload attempted.');
            return;
          }
          continue;
        }
        if (tryOne_(f,db,folder,run,owner)) return;
      }
      page=res.nextPageToken;
    } while (page);
  });
}

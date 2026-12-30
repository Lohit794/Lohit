'use strict';
const G={}, settings={storage:'Storage',apps:'Apps',battery:'Battery usage',power:'Battery Saver',bt:'Bluetooth',wifi:'Wi-Fi',network:'Network',updates:'System updates',screen:'Display',security:'Security',alerts:'Notifications',sound:'Sound'};
function guide(id,title,icon,regex,steps){G[id]={id,title,icon,regex,steps:steps.map(x=>x.split('|'))};}
guide('game','Reduce lag in games','gamepad-2',/fps|game lag|gaming|game boost|game performance|genshin|bgmi|free fire|pubg|frame drop/,[
'Set a steady target|Start at medium graphics and 30 fps. Reduce shadows, effects and render resolution before aiming for 60 fps.',
'Check display settings|Use a compatible refresh rate. Stop recording your screen during the test. Battery Saver may limit performance.|screen',
'Check after ten minutes|Repeat the same route. If frame rate drops as the phone gets warm, pause and try a lower frame cap.|power']);
guide('bt','Fix Bluetooth switching off','bluetooth',/blue ?tooth|bt issue|earbuds not connecting|pairing problem|bluethooth/,[
'Test the switch by itself|Restart your phone. Turn off your accessories and switch Bluetooth on in Settings. If the switch immediately turns off, pairing the accessory again is unlikely to help.|bt',
'If the switch stays on|Forget just the affected accessory. Disconnect it from other phones, put it into pairing mode and pair it again.|bt',
'If it switches off again|Check for Android updates. Pause any recent automation or battery apps and retest. If it still fails, show the behaviour to device support before resetting anything.|updates']);
guide('space','Free up phone storage','hard-drive',/storage full|storage space|free up|clean (my )?phone|storage low|low storage|out of space|disk space|phone storage|clear cache|clean storage|internal storage|clear space|^storage$/,[
'Review large downloads|Start with offline videos and Downloads. Confirm your photos are backed up somewhere else before deleting anything.|storage',
'Remove temporary files|Choose a large app and look for Storage → Clear cache. Clear storage can remove local files, drafts and sign-ins.|apps',
'Check again|Return to Phone in Scout and refresh. Keep spare room for updates and new files.|storage']);
guide('battery','Make your battery last longer','battery-charging',/battery|drain|save power|charging slowly|power saver/,[
'Find unusual usage|Check battery use since the last charge. Update any rarely used app near the top and review its background activity. Restricting it may delay notifications.|battery',
'Reduce screen power|Shorten the screen timeout and lower brightness. Try a standard refresh rate if your display supports it.|screen',
'Try Battery Saver|Use it when you need more time between charges. Some tasks and syncing can slow down.|power']);
guide('heat','Cool down a hot phone','thermometer',/overheat|heating|phone hot|phone is hot|heat problem|cool down|temperature|thermal|too hot/,[
'Pause demanding work|Stop gaming or exporting video. Unplug charging if safe and let the phone rest away from direct sunlight. Follow any Android warning.',
'After it cools|Check for unusually high battery use. Try lower brightness or a lower frame rate and avoid charging during a demanding game.|battery',
'If it happens while idle|If the phone repeatedly overheats or shuts down, stop using it and contact the manufacturer.']);
guide('wifi','Troubleshoot slow internet','wifi',/wi fi|wifi|hotspot|internet|5g slow|network slow|mobile data|data speed|poor signal|network issue|slow 5g/,[
'Compare Wi-Fi and mobile data|Try the same page on each connection. If only one website fails, test another app before changing phone settings.|wifi',
'Check the router|Move closer and test another device. Reconnect to the network only if you know the password.|wifi',
'Check mobile service|Briefly toggle airplane mode, then confirm the active data SIM and remaining allowance. Retest in a different location.|network']);
guide('crash','Fix an app that crashes','app-window',/crash|not opening|not responding|keeps stopping|won t open|app closes|force stop|can t install|cannot install|isn t responding/,[
'Restart the app|Save work if possible. Open Apps, select the app, choose Force stop and reopen it.|apps',
'Check for updates|Update it from the official app store. For blank pages, also check Android System WebView and Chrome updates.',
'Clear cache only|Clear cache if available. Check backups and login details before considering reinstalling.|apps']);
guide('camera','Troubleshoot a camera problem','camera',/camera (fail|error|not|issue|problem|broken|black)|front camera|selfie camera|camera won/,[
'Compare lenses|Close video calling apps. Test front and rear lenses in the built-in Camera. Restart if one stays black.',
'Check permissions|If only one app fails, check its camera permission. Also check the Android Camera access toggle.|apps',
'Check updates|If a lens still fails in every app after updating and restarting, ask the manufacturer to check it.|updates']);
guide('alerts','Restore missing notifications','bell',/notifications?|missing alerts|delayed alerts|no alerts/,[
'Check app alerts|Allow notifications for the affected app and check each category.|alerts',
'Check sound|For silent alerts, check notification volume and Do Not Disturb schedules.|sound',
'Review background limits|If alerts arrive only after opening the app, check its battery and data limits. On vivo, search Settings for background power consumption management.|apps']);
guide('safe','Review app permissions','shield-check',/app permissions|suspicious app|secure my phone|phone security|virus|malware|phone hacked|pop up ads|unsafe app/,[
'Review installed apps|Check unfamiliar apps and remove ones you do not need after confirming what they do. Review microphone, camera and location access.|apps',
'Run the built-in scan|Open Play Store → profile → Play Protect → Scan. Avoid cleaners advertised in pop-ups.',
'Review protection|Check the screen lock and install available Android security updates.|security']);
guide('sound','Troubleshoot sound','volume-2',/no sound|audio issue|speaker problem|low volume|sound problem|microphone not/,[
'Check media volume|Play a local video while adjusting volume. Ringtone and alarm have separate controls.|sound',
'Check output|Select the phone speaker and check for a connected headset.|bt',
'Compare two apps|If only one fails, check its permissions and sound settings.|apps']);
guide('speed','Speed up a slow phone','gauge',/slow phone|speed up|phone slow|phone is slow|hanging|hangs|lag|freez|stutter|performance|boost|optimi[sz]e|improve my phone|phone fast|phone hang|ram full|slow android/,[
'Check free storage|Android can slow down below 10% free space. Review large downloads and backed-up media before deciding what to remove.|storage',
'Isolate the problem|Restart and open just the slow app. Update it and try clearing only its cache. Keep its data intact.|apps',
'Test again|Check for system updates with enough battery and free space. If lag started after a new app, review that app first.|updates']);
function readings(){try{return JSON.parse(Phone.data());}catch(_){return {};}}
const pct=d=>d.disk?Math.floor(100*d.space/d.disk):null;
function advice(d){
 if(d.heat>=2)return ['heat','Android reports heat pressure. Let your device cool before continuing heavy tasks.'];
 if(d.disk&&pct(d)<10)return ['space',pct(d)+'% of app storage is free. Review large downloads first.'];
 if(d.battery!=null&&d.battery<20&&!d.plug&&!d.saver)return ['battery','Battery is at '+d.battery+'%. Battery Saver may help until your next charge.'];
 if(d.low)return ['speed','Android reports low memory. Close the heaviest task, then retry the slow app.'];
 if(d.saver)return ['battery','Battery Saver is active. Check background limits if your alerts are late.'];
 return ['speed',d.disk?'No immediate issue in these readings. If one app is still slow, start with that app.':'Choose a guide to troubleshoot a problem.'];
}
const norm=s=>String(s||'').toLowerCase().replace(/[^a-z0-9\u0c00-\u0c7f]+/g,' ').trim();
function domain(s){
 const m=s.trim().match(/^(?:https?:\/\/)?((?:[a-z0-9-]+\.)+[a-z]{2,24})(?:[/?#][^\s]*)?$/i);
 return m&&!/\.(local|home|lan|arpa|onion|localhost|i2p|test|internal|invalid|example|corp)$/i.test(m[1])?m[1].toLowerCase().replace(/^www\./,''):'';
}
const keys=Object.values(C).reduce((a,c)=>a.concat(c.keys.map(k=>[c.id,norm(k)])),[]);
function match(s,meta=false) {
 const q=norm(s);
 let best=0,id='';
 if(/youtube music|music youtube|yt music/.test(q))return 'music';
 if(/(?:ai audio|audio generator|generate music|generate songs)/.test(q))return 'audio';
 if(/ai video|video generat|text to video|image to video|video maker|(?:generate|create).{0,12}videos?/.test(q))return 'ai';
 for(const [k,alias] of keys) {
  if(meta&&(alias.length<5||/^(youtube|github|facebook|chatgpt|linkedin|discord|whatsapp|spotify|telegram|amazon|netflix)$/.test(alias)))continue;
  if((' '+q+' ').includes(' '+alias+' ')){
   const score=(q===alias?200:0)+(q.startsWith(alias)?2:0)+alias.length*2+(alias.includes(' ')?4:0);
   if(score>best){id=k;best=score;}
  }
 }
 return id;
}
function byHost(host){
 const exact={'music.youtube.com':'music','drive.google.com':'storage','docs.google.com':'office','photos.google.com':'storage','sheets.google.com':'office','slides.google.com':'office','photoshop.adobe.com':'photo','express.adobe.com':'design','firefly.adobe.com':'image','primevideo.com':'movies','bing.com':'image','labs.google':'ai','gemini.google.com':'chat','adobe.com':'design'};
 if(exact[host])return exact[host];
 for(const w of host.split('.').slice(0,-1)){
  if(w.length<3||/^(app|help|studio|support|account|blog|web|create|free|chat|pro)$/.test(w))continue;
  const found=keys.find(x=>x[1].replace(/ /g,'')===w);
  if(found)return found[0];
 }
 return match(host);
}
const goods=/\b(phones?|iphone|smartphones?|ipad|pixel|mobile|samsung|vivo|redmi|poco|xiaomi|oppo|realme|oneplus|galaxy|iqoo|motorola|boat|laptops?|macbook|ideapad|acer|hp|dell|lenovo|asus|ear ?buds?|headphones?|headsets?|earphones?|airpods?|neckband|mouse|charger|smart ?watch|watch|shoes?|sneakers|sandals|kurtis?|t ?shirts?|sarees?|jeans|bags?|backpack|perfume|monitors?|speakers?|tv|ac|fridge|camera|printers?|ssd|pen drive|power bank|keyboard|tablet|toothpaste|mattress|shampoo|coffee|cycle|watches|washing machine|bottles?|gaming pc|clothes|shavers?|trimmer|chair|router|ps5|cables?|buy|under|cheapest)\b/;
function route(q,mode='all'){
 const host=domain(q), n=norm(q);
 let id=host?byHost(host):match(q);
 const product=goods.test(n)||/lowest price|price of|price check/.test(n);
 const g=Object.values(G).find(g=>g.regex.test(n));
 if(!host&&g&&mode!=='deals'&&(!product||!['bt','battery','wifi'].includes(g.id)||/problem|slow|issue|not |switch|pair|keeps|can t|turn|fix|drain|dying|disconnect|won t|low battery|battery (?:is|life|low)|(?:my )?phone battery|save power/.test(n))&&(!id||!['wifi','battery'].includes(g.id)))return {p:'guide',id:g.id};
 if(!host&&mode==='all'&&/^(phone check|my phone|phone health|check my phone|diagnose my phone)$/.test(n))return {p:'phone'};
 if(mode==='help')return {p:'help',miss:true};
 if(host)return id?{p:'topic',id,q:host,tab:mode==='offer'||(mode==='all'&&id==='yt')?'offer':'free'}:{p:'unknown',q:host,host};
 if(!host&&mode==='all'&&/^(free tools|free apps|alternatives|offers|tech help|deals|compare plans|compare prices)$/.test(n))return {p:({'tech help':'help',offers:'offer',deals:'deals','compare plans':'plans','compare prices':'deals'})[n]||'free',data:{}};
 if(mode!=='deals'&&id&&!(product&&id==='stores'))return {p:'topic',id,q,tab:mode==='free'||/alternative|free tools?/.test(n)?'free':/tips?|tricks?|hacks?|mods?|loop ?holes?/.test(n)?'tips':mode==='offer'||/discount|offer|promo|premium|plan|coupon/.test(n)||id==='yt'?'offer':'free'};
 if(mode==='deals'||(product&&mode==='all')){
   const clean=q.replace(/^(?:please |can you |show me |find |buy |cheapest |best offer on |biggest discount on |best price for |price check for |price (?:of|for) |best deals? on |compare prices for |lowest price of |amazon |flipkart )+/i,'').replace(/\s+(?:offers?|best price|price|discounts?|deals?|on amazon|on flipkart|in india)$/i,'').trim();
   return {p:'results',q:(clean||q).slice(0,80)};
 }
 return {p:'unknown',q};
}
function product(q){
 let t=q.replace(/,/g,''),m=t.match(/\b(?:under|below|up to|max|less than|upto|within)\s*(?:rs\.?\s*|₹\s*|inr\s*)?(\d+(?:\.\d+)?)\s*(k)?\b/i);
 return m?{name:t.replace(m[0],'').trim()||q,max:Number(m[1])*(m[2]?1000:1)}:{name:q,max:0};
}
function related(title,query){
 const s=norm(title),q=norm(query);
 const filters=[
 [/\b(iphone|pixel|galaxy|phones?|mobile|oneplus|vivo|oppo|realme|poco|redmi|ipad|smartphone|samsung|iqoo|xiaomi|motorola)\b/,/\b(case|screen|protector|guard|charger|glass|holder|stand|cover|skin|lens|cable|privacy|compatible|power bank|pouch|mount|adapter|screenguard|earbuds|headphones|strap|watch|earphone|dock|tripod|stylus|bumper)\b/],
 [/\b(laptops?|macbook|ideapad)\b/,/\b(bag|privacy|backpack|sleeve|briefcase|charger|cover|screen|keyboard|case|screenguard|stand|skin|holder|dock|protector|cooling|pad|cable|adapter|mouse|desk)\b/],
 [/\b(shoes?|sneakers)\b/,/\b(laces?|shoelaces?|protectors?|polish|cleaners?|wipes?|rack|slippers?|sandals?|organizer|storage|insoles?|deodorant|brush|glue|bag|cover|cleaning|socks|freshener|guards?)\b/],
 [/\b(earbuds?|headphones?|airpods?|watch|smartwatch)\b/,/\b(case|strap|cover|protector|holder|screen|replacement|compatible with|guard|stand|skin|cable|adapter|pouch)\b/]
 ];
 if(filters.some(([typ,acc])=>typ.test(q)&&acc.test(s)&&!acc.test(q)))return true;
 return (q.match(/\b(?:\d{1,4}(?:gb|tb)?|[a-z]{1,3}\d{1,4}[a-z]?)\b/g)||[]).some(n=>!s.replace(/\s+(gb|tb)\b/g,'$1').split(' ').includes(n));
}

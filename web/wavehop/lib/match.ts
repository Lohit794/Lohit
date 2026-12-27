import { lanes, reasons, uuid, type Reply } from "./rules.ts";

const digest = async (value:string) => {
  const bytes = await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,"0")).join("");
};
const isId = (x:unknown): x is string => typeof x === "string" && uuid.test(x);
function packetOK(x:unknown) {
  if (!x || typeof x!=="object") return false;
  const {description:d,candidates:c} = x as {description?:RTCSessionDescriptionInit;candidates?:RTCIceCandidateInit[]};
  if(!d && !c) return false;
  if(d && (!["offer","answer"].includes(d.type) || typeof d.sdp!=="string" || !d.sdp.startsWith("v=0"))) return false;
  if(c && (!Array.isArray(c) || c.length>24 || !c.every(item => item && typeof item.candidate==="string"
    && item.candidate.startsWith("candidate:") && item.candidate.length<1200))) return false;
  return true;
}

type Row = {initiator:number; partner:string|null; ended:number|null; seen:number; gone:number|null; contact:number|null};
export async function match(db:D1Database, data:Record<string,unknown>, now=Date.now()):Promise<Reply> {
  const {op, device, key, mode, lane, room, reason, packet, serial, cursor=0} = data;
  if (!isId(device) || !isId(key)) return {state:"invalid"};
  const [browser,id] = await Promise.all([digest("browser:"+device),digest("key:"+key)]);
  const q = (sql:string,...params:(number|string)[]) => db.prepare(sql).bind(...params);
  const last = now-75_000;
  const finish = q("UPDATE sessions SET ended=? WHERE id=? AND browser=? AND ended IS NULL",now,id,browser);
  const clear = q("DELETE FROM signals WHERE sender IN (SELECT id FROM sessions WHERE id=? AND browser=? UNION SELECT partner FROM sessions WHERE id=? AND browser=?)",id,browser,id,browser);

  if(op==="leave") {
    await db.batch([finish,clear]);
    return {state:"ok"};
  }
  if(op==="block" || op==="report") {
    if(op==="report" && (typeof reason!=="string" || !reasons.includes(reason))) return {state:"invalid"};
    const link = " FROM sessions a JOIN sessions b ON a.partner=b.id AND b.partner=a.id WHERE a.id=? AND a.browser=? AND a.seen>?";
    const params=[id,browser,now-600_000];
    const updates=[q("INSERT OR REPLACE INTO blocks(actor,subject,created) SELECT a.browser,b.browser,?"+link,now,...params)];
    if(op==="report") updates.push(q("INSERT OR IGNORE INTO reports(session,reporter,reported,reason,submitted) SELECT a.id,a.browser,b.browser,?,?"+link,String(reason),now,...params));
    const [blocked]=await db.batch([...updates,finish,clear]);
    return {state:blocked.meta.changes?"ok":"expired"};
  }
  if(op==="signal"){
    if(!packetOK(packet) || typeof serial!=="number" || !Number.isSafeInteger(serial) || serial<1 || serial>32) return {state:"invalid"};
    const payload=JSON.stringify(packet);
    if(!!(packet as {description?:unknown}).description!==(serial===1) || payload.length>30000) return {state:"invalid"};
    const [result] = await db.batch([
      q(`INSERT OR IGNORE INTO signals(sender,serial,payload,sent)
        SELECT a.id,?,?,? FROM sessions a JOIN sessions b ON a.partner=b.id AND b.partner=a.id
        WHERE a.id=? AND a.browser=? AND a.ended IS NULL AND b.ended IS NULL AND a.seen>? AND b.seen>?
        AND max(a.created,b.created)>? AND (a.packets<32 OR EXISTS(SELECT 1 FROM signals WHERE sender=a.id AND serial=?))`,
        serial,payload,now,id,browser,last,last,now-100_000,serial),
      q("UPDATE sessions SET packets=packets+1 WHERE id=? AND browser=? AND changes()>0",id,browser)
    ]);
    if(result.meta.changes) return {state:"ok"};
    const dup=await q("SELECT 1 FROM signals WHERE sender=? AND serial=? AND payload=? AND EXISTS(SELECT 1 FROM sessions WHERE id=? AND browser=?)",id,serial,payload,id,browser).first();
    return {state:dup?"ok":"ended"};
  }
  if(op!=="join" && op!=="poll" && op!=="live") return {state:"invalid"};
  if(typeof cursor!=="number" || !Number.isSafeInteger(cursor) || cursor<0) return {state:"invalid"};

  const batch:D1PreparedStatement[]=[];
  if(op==="join"){
    if (data.adult!==true || !["random","host","guest"].includes(String(mode)) || typeof mode!=="string") return {state:"invalid"};
    if(mode==="random" ? typeof lane!=="string" || !lanes.includes(lane) : !isId(room)) return {state:"invalid"};
    const channel=mode==="random" ? "random:"+String(lane) : "room:"+await digest("invite:"+room);
    // Any use of the lobby removes expired setup packets. Never send call media or messages to this database.
    batch.push(q("DELETE FROM signals WHERE sent<?",now-120000),
      q("DELETE FROM sessions WHERE seen<?",now-900000));
    const limits=await q(`SELECT
      (SELECT COUNT(*) FROM sessions WHERE browser=? AND created>?) AS starts,
      (SELECT COUNT(DISTINCT reporter) FROM reports WHERE reported=? AND submitted>?) AS flags`,
      browser,now-60_000,browser,now-86400000).first<{starts:number;flags:number}>();
    if(limits && limits.flags>=4) return {state:"paused"};
    if(limits && limits.starts>=20) return {state:"limit"};
    let guard="";
    const args:(string|number)[]=[];
    if(mode==="host"){
      guard=" AND NOT EXISTS(SELECT 1 FROM sessions WHERE lane=?)";
      args.push(channel);
    }
    if(mode==="guest"){
      guard=` AND EXISTS(SELECT 1 FROM sessions h WHERE h.lane=? AND h.partner IS NULL AND h.ended IS NULL AND h.seen>? AND h.browser<>?
        AND NOT EXISTS(SELECT 1 FROM blocks WHERE (actor=? AND subject=h.browser) OR (subject=? AND actor=h.browser)))`;
      args.push(channel,now-16000,browser,browser,browser);
    }
    if(isId(data.previous)){
      const previous=await digest("key:"+data.previous);
      batch.push(q("UPDATE sessions SET ended=? WHERE id=? AND browser=? AND ended IS NULL",now,previous,browser));
    }
    batch.push(q(`INSERT OR IGNORE INTO sessions(id,browser,lane,created,seen)
      SELECT ?,?,?,?,? WHERE NOT EXISTS(SELECT 1 FROM sessions WHERE browser=? AND ended IS NULL AND seen>?)`+guard,
      id,browser,channel,now,now,browser,now-16000,...args));
  }else {
    batch.push(q("UPDATE sessions SET seen=? WHERE id=? AND browser=? AND ended IS NULL AND seen>?",now,id,browser,last));
  }
  if((op==="join" && mode!=="host") || (op==="poll" && data.waiting===true)){
    // The two updates run inside the same D1 transaction. A waiting user can only be claimed once.
    batch.push(q(`UPDATE sessions AS a SET partner=(
      SELECT b.id FROM sessions b WHERE b.lane=a.lane AND b.browser<>a.browser AND b.partner IS NULL
      AND b.ended IS NULL AND b.seen>?
      AND NOT EXISTS(SELECT 1 FROM blocks x WHERE (x.actor=a.browser AND x.subject=b.browser) OR (x.subject=a.browser AND x.actor=b.browser))
      AND (a.lane LIKE 'room:%' OR NOT EXISTS(
        SELECT 1 FROM sessions prev JOIN sessions other ON prev.partner=other.id
        WHERE prev.browser=a.browser AND other.browser=b.browser AND prev.seen>?))
      ORDER BY b.created ASC LIMIT 1
    ),initiator=1 WHERE a.id=? AND a.browser=? AND a.partner IS NULL AND a.ended IS NULL AND a.seen>?`,
    now-16000,now-45000,id,browser,last),
    q(`UPDATE sessions SET partner=?,initiator=0 WHERE id=(SELECT partner FROM sessions WHERE id=? AND browser=?)
      AND partner IS NULL AND ended IS NULL`,id,id,browser));
  }
  if(op==="live" && data.clear===true) batch.push(clear);
  batch.push(q(`SELECT a.initiator,a.partner,a.ended,a.seen,b.ended AS gone,b.seen AS contact FROM sessions a
    LEFT JOIN sessions b ON b.id=a.partner AND b.partner=a.id WHERE a.id=? AND a.browser=?`,id,browser));
  if(op!=="live") batch.push(q(`SELECT seq,payload FROM signals WHERE sender=(SELECT partner FROM sessions
    WHERE id=? AND browser=? AND ended IS NULL) AND seq>? AND sent>? ORDER BY serial`,id,browser,cursor,now-120000));
  const result=await db.batch(batch);
  const a=result[result.length-(op==="live"?1:2)].results[0] as Row|undefined;
  if(!a) return {state:op==="join" && mode!=="guest"?"busy":"expired"};
  if(a.ended!==null || a.seen<=last) return {state:"ended"};
  if(!a.partner) return {state:"waiting"};
  if(a.gone!==null || !a.contact || a.contact<=last) return {state:"ended"};
  const inbox=op==="live"?[]:(result.at(-1)!.results as {seq:number,payload:string}[]).map(r=>({seq:Number(r.seq),data:JSON.parse(String(r.payload))}));
  return {state:"matched",initiator:!!a.initiator,inbox};
}

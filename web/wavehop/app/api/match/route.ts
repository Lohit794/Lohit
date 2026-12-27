import { env } from "cloudflare:workers";
import { match } from "@/lib/match";
export const dynamic="force-dynamic";
function reply(body:object,status=200) {
  return Response.json(body,{status,headers:{"Cache-Control":"no-store, private","X-Content-Type-Options":"nosniff"}});
}
export async function POST(req:Request){
  if(!req.headers.get("content-type")?.startsWith("application/json") || req.headers.get("sec-fetch-site")==="cross-site") return reply({state:"invalid"},403);
  if(Number(req.headers.get("content-length"))>40000) return reply({state:"invalid"},413);
  if(!env.DB) return reply({state:"unavailable"},503);
  const raw=await req.text();
  if(raw.length>40000) return reply({state:"invalid"},413);
  let body;
  try{body=JSON.parse(raw);}catch{return reply({state:"invalid"},400);}
  if(!body || typeof body!=="object" || Array.isArray(body)) return reply({state:"invalid"},400);
  try{
    return reply(await match(env.DB,body));
  }catch{
    return reply({state:"unavailable"},503);
  }
}

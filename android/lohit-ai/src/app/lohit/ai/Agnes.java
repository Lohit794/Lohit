package app.lohit.ai;
import java.io.*;
import java.net.*;
import org.json.*;
import javax.net.ssl.HttpsURLConnection;
class Agnes {
 static final String ROOT="https://apihub.agnes-ai.com", VIDEO="agnes-video-2.5-flash";
 static JSONObject obj(Object...args){
  JSONObject b=new JSONObject();try{for(int i=0;i<args.length;i+=2)b.put((String)args[i],args[i+1]);}catch(Exception ignored){}return b;
 }
 static String secure(String s)throws Exception{
  URI u=new URI(s);
  if(!"https".equals(u.getScheme())||u.getHost()==null||u.getUserInfo()!=null||u.getPort()!=-1)throw new IllegalArgumentException("Use a public HTTPS link.");
  return s;
 }
 static JSONObject body(String op, JSONObject d)throws Exception{
  if(op.equals("cloud"))return obj("model","agnes-2.5-flash","messages",d.getJSONArray("messages"),"stream",false,"max_tokens",1500);
  String p=d.getString("text"),r=d.getString("ratio"),first=d.optString("first",""),last=d.optString("last","");
  if(op.equals("image")){
   JSONObject extra=obj("response_format","url");
   if(!first.isEmpty())extra.put("image",new JSONArray().put(secure(first)));
   return obj("model","agnes-image-2.5-flash","prompt",p,"size",d.optString("size","1K"),"ratio",r,"extra_body",extra);
  }
  int seconds=d.getInt("seconds");
  if(seconds<4||seconds>12)throw new IllegalArgumentException("Select 4–12 seconds.");
  JSONObject b=obj("model",VIDEO,"size","720P","aspect_ratio",r,"prompt",p,"seconds",""+seconds,"n",1,"mode","text");
  JSONArray refs=d.optJSONArray("refs");
  if(refs!=null&&refs.length()>0){
   if(refs.length()>5)throw new IllegalArgumentException("Up to five reference images.");
   for(int i=refs.length()-1;i>=0;i--){secure(refs.getString(i));String tag="<Picture "+(i+1)+">";if(!p.contains(tag))p=tag+" "+p;}
   b.put("mode","reference").put("images",refs).put("prompt",p);
  }else if(!first.isEmpty()||!last.isEmpty()){
   b.put("mode","keyframe");
   if(!first.isEmpty())b.put("first_frame",secure(first));
   if(!last.isEmpty())b.put("last_frame",secure(last));
  }
  return b;
 }
 static JSONObject parse(String op,JSONObject j)throws Exception{
  if(op.equals("cloud"))return obj("text",j.getJSONArray("choices").getJSONObject(0).getJSONObject("message").getString("content"));
  if(op.equals("image"))return obj("url",secure(j.getJSONArray("data").getJSONObject(0).getString("url")));
  String s=j.optString("status");
  if(s.equals("completed"))return obj("url",secure(j.getString("url")));
  if(s.matches("failed|cancelled|canceled|error"))return obj("error","Generation failed at Agnes.","terminal",true);
  if(op.equals("video"))return obj("videoId",j.getString("video_id"));
  return obj("progress",j.optInt("progress",0));
 }
 static JSONObject call(String key,String op,JSONObject d)throws Exception{
  if(key.isEmpty())throw new IllegalArgumentException("Add an Agnes key in Settings.");
  boolean poll=op.equals("poll");
  String route=poll?"/agnesapi?video_id="+URLEncoder.encode(d.getString("videoId"),"UTF-8")+"&model_name="+VIDEO:
    op.equals("cloud")?"/v1/chat/completions":op.equals("image")?"/v1/images/generations":"/v1/videos";
  HttpsURLConnection c=(HttpsURLConnection)new URL(ROOT+route).openConnection();
  c.setInstanceFollowRedirects(false);c.setConnectTimeout(20000);c.setReadTimeout(poll?25000:180000);
  c.setRequestProperty("Authorization","Bearer "+key);
  try{
   if(!poll){
    byte[] raw=body(op,d).toString().getBytes("UTF-8");
    c.setRequestMethod("POST");c.setDoOutput(true);c.setFixedLengthStreamingMode(raw.length);c.setRequestProperty("Content-Type","application/json");
    try(OutputStream out=c.getOutputStream()){out.write(raw);}
   }
   int status=c.getResponseCode();
   if(status<200||status>=300)return obj("error","Agnes returned "+status+". "+(status==401||status==403?"Check your API key.":status==429?"Check your quota.":"Check your inputs and account before retrying."));
   try(InputStream in=c.getInputStream();ByteArrayOutputStream out=new ByteArrayOutputStream()){
    byte[] bytes=new byte[8192];int n;
    while((n=in.read(bytes))!=-1){out.write(bytes,0,n);if(out.size()>1048576)throw new IOException();}
    return parse(op,new JSONObject(out.toString("UTF-8")));
   }
  }finally{c.disconnect();}
 }
}

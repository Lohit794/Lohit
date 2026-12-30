package in.lohit.scout;
import java.net.*;
import java.util.*;
import java.util.concurrent.TimeUnit;
import android.net.Uri;
import android.os.SystemClock;
import org.json.JSONObject;
import org.jsoup.Jsoup;
import org.jsoup.nodes.*;
import okhttp3.*;

/** Only the read-only deal API or an explicitly selected public HTTPS homepage. */
final class Lookup {
 private final OkHttpClient client = new OkHttpClient.Builder().proxy(Proxy.NO_PROXY)
   .followRedirects(false).followSslRedirects(false).retryOnConnectionFailure(false)
   .connectTimeout(7,TimeUnit.SECONDS).readTimeout(10,TimeUnit.SECONDS).callTimeout(16,TimeUnit.SECONDS)
   .dns(host->{
      List<InetAddress> ips=Dns.SYSTEM.lookup(host);
      for(InetAddress ip:ips) if(!isPublic(ip)) throw new UnknownHostException("Private address");
      return ips;
   }).build();
 private static boolean isPublic(InetAddress ip){
   if(ip.isAnyLocalAddress()||ip.isLoopbackAddress()||ip.isLinkLocalAddress()||ip.isSiteLocalAddress()||ip.isMulticastAddress())return false;
   byte[] b=ip.getAddress();
   int a=b[0]&255,z=b[1]&255;
   if(b.length==16)return (a&224)==32 && !(a==32&&(z==2||z==1&&b[2]==0));
   return a>0&&a<224 && !(a==100&&z>=64&&z<128) && !(a==198&&(z==18||z==19)) && !(a==192&&(z==0||z==88));
 }
 private static boolean domain(String host){
   return host!=null&&host.length()<181&&host.matches("(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\\.)+[a-z]{2,24}")
     &&!host.matches(".*\\.(local|home|lan|arpa|onion|localhost|i2p|test|internal|invalid|example|corp)$");
 }
 private Request get(String url,String accept){
   return new Request.Builder().url(url).header("User-Agent","ScoutAndroid/1.0 (user-requested lookup)").header("Accept",accept).get().build();
 }
 private long next;
 private synchronized boolean slot(){
   long now=SystemClock.elapsedRealtime();
   if(next-now>2400)return false;
   if(next>now)SystemClock.sleep(next-now);
   next=SystemClock.elapsedRealtime()+1100;
   return true;
 }
 private static String error(String k){return "{\"error\":\""+k+"\"}";}
 String deals(Uri uri){
   String q=uri.getQueryParameter("q"),cursor=uri.getQueryParameter("cursor"),store=uri.getQueryParameter("store");
   if(q==null||q.trim().length()<2||q.length()>80||q.contains("://"))return error("query");
   HttpUrl.Builder u=HttpUrl.get("https://scoopdeals.in/wp-json/sdh/v1/browse").newBuilder().addQueryParameter("q",q)
      .addQueryParameter("sort","price".equals(uri.getQueryParameter("sort"))?"price":"off");
   if(store!=null&&store.matches("amazon|flipkart|myntra"))u.addQueryParameter("store",store);
   if(cursor!=null&&cursor.matches("[a-zA-Z0-9_+/=-]{1,150}"))u.addQueryParameter("cursor",cursor);
   if(!slot())return error("rate");
   try(Response r=client.newCall(get(u.build().toString(),"application/json")).execute()){
      if(r.code()==429){synchronized(this){next=SystemClock.elapsedRealtime()+60000;}return error("rate");}
      if(!r.isSuccessful())return error("server");
      JSONObject data=new JSONObject(r.peekBody(512000).string());
      return data.optJSONArray("deals")!=null?data.toString():error("server");
   }catch(Exception ex){return error("offline");}
 }
 String identify(String host){
   if(!domain(host))return error("invalid");
   for(int i=0;i<2;i++){
    try(Response r=client.newCall(get("https://"+host+"/","text/html")).execute()){
      if(i==0&&r.isRedirect()){
       HttpUrl to=r.request().url().resolve(r.header("Location",""));
       if(to==null||!to.isHttps()||to.port()!=443||!domain(to.host())||!(to.host().equals("www."+host)||host.equals("www."+to.host())))return error("redirect");
       host=to.host();continue;
      }
      if(!r.isSuccessful()||!r.header("Content-Type","").toLowerCase(Locale.ROOT).contains("text/html"))return error("missing");
      Document doc=Jsoup.parse(r.peekBody(190000).string());
      StringBuilder b=new StringBuilder(doc.title());
      for(Element e:doc.select("meta[name=description],meta[property=og:description],meta[property=og:title],h1")){
        b.append(' ').append(e.hasAttr("content")?e.attr("content"):e.text());if(b.length()>2000)break;
      }
      return new JSONObject().put("text",b.substring(0,Math.min(2000,b.length()))).toString();
    }catch(Exception ex){return error("offline");}
   }
   return error("missing");
 }
 void stop(){client.dispatcher().cancelAll();client.connectionPool().evictAll();}
}

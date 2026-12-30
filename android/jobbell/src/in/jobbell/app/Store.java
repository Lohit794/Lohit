package in.jobbell.app;
import android.content.*;
import android.util.AtomicFile;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.time.*;
import java.util.*;
import java.util.concurrent.*;
import org.json.*;

final class Store {
    static final ExecutorService main=Executors.newSingleThreadExecutor();
    static final ExecutorService pool=Executors.newFixedThreadPool(4);
    private static JSONObject db;
    static volatile boolean busy;
    static volatile Runnable listener;
    static final long HOUR=3600000L;
    static SharedPreferences prefs(Context c){return c.getSharedPreferences("jobbell",0);}
    static JSONObject config(Context c){
        try{return new JSONObject(prefs(c).getString("settings","{}"));}catch(Exception e){return new JSONObject();}
    }
    static LocalDate today(){return LocalDate.now(Feeds.IST);}
    static AtomicFile file(Context c){return new AtomicFile(new File(c.getFilesDir(),"catalog-v1.json"));}
    static JSONObject data(Context c)throws Exception{
        if(db==null){
            try{db=new JSONObject(Feeds.read(file(c).openRead(),9500000));}
            catch(Exception e){db=new JSONObject(Feeds.read(c.getAssets().open("seed.json"),9500000));}
        }
        return db;
    }
    static void save(Context c)throws IOException{
        AtomicFile f=file(c); FileOutputStream os=f.startWrite();
        try{os.write(db.toString().getBytes(StandardCharsets.UTF_8));f.finishWrite(os);}
        catch(Exception e){f.failWrite(os);throw new IOException(e);}
    }
    static String snapshot(Context c)throws Exception{
        JSONObject state=data(c),cfg=config(c),out=new JSONObject();
        JSONArray jobs=new JSONArray();for(JSONObject j:Catalog.jobs(state,cfg,today()).values())jobs.put(j);
        JSONArray sources=new JSONArray();
        for(String[] src:Feeds.SOURCES){
            JSONObject m=Catalog.obj(state.getJSONObject("meta"),src[0]);
            sources.put(new JSONObject().put("id",src[0]).put("name",src[1]).put("url",src[2]).put("at",m.optLong("at")).put("error",m.optString("error")).put("seed",m.optBoolean("seed")));
        }
        out.put("jobs",jobs).put("cfg",cfg).put("sources",sources).put("last",state.optLong("last"))
           .put("seedAt",state.optLong("seedAt")).put("busy",busy).put("allowed",Alerts.permitted(c))
           .put("history",new JSONArray(prefs(c).getString("history","[]"))).put("today",today().toString());
        return out.toString();
    }
    static void changed(){Runnable l=listener;if(l!=null)l.run();}
    static void sync(Context raw,boolean manual,Runnable done){
        Context c=raw.getApplicationContext();
        main.execute(()->{
            try{
                JSONObject state=data(c);
                long age=System.currentTimeMillis()-state.optLong("attempt");
                if(busy||(age>=0&&age<(manual?30000:4*HOUR))){
                    if(manual&&!busy)MainActivity.toast(c,"Just checked. Try again in a moment.");
                    if(done!=null)done.run();return;
                }
                busy=true;state.put("attempt",System.currentTimeMillis());changed();
                Map<String,JSONArray> ok=new ConcurrentHashMap<>();
                Map<String,String> errors=new ConcurrentHashMap<>();
                CountDownLatch latch=new CountDownLatch(Feeds.SOURCES.length);
                for(String[] src:Feeds.SOURCES)pool.submit(()->{
                    try{ok.put(src[0],Feeds.fetch(src));}
                    catch(Exception e){
                        String msg=e.getMessage();
                        errors.put(src[0],msg!=null&&msg.matches("HTTP \\d{3}|No dated listings")?msg:"Unavailable");
                    }finally{latch.countDown();}
                });
                new Thread(()->{
                    try{latch.await(75,TimeUnit.SECONDS);}catch(InterruptedException ignored){}
                    main.execute(()->{
                        try{
                            JSONObject cfg=config(c),feeds=state.getJSONObject("feeds"),meta=state.getJSONObject("meta");
                            Map<String,JSONObject> was=Catalog.jobs(state,cfg,today());
                            long at=System.currentTimeMillis();
                            for(String[] src:Feeds.SOURCES){
                                String id=src[0];
                                if(ok.containsKey(id)){
                                    feeds.put(id,ok.get(id));meta.put(id,new JSONObject().put("at",at));
                                }else{
                                    JSONObject m=Catalog.obj(meta,id);
                                    m.put("error",errors.getOrDefault(id,"Timed out"));meta.put(id,m);
                                }
                            }
                            if(!ok.isEmpty())state.put("last",at);
                            Map<String,JSONObject> cur=Catalog.jobs(state,cfg,today());
                            JSONObject extra=state.getJSONObject("extra");
                            Iterator<String> it=extra.keys();while(it.hasNext())if(!cur.containsKey(it.next()))it.remove();
                            // Refresh stored snapshots for jobs that later disappear.
                            JSONObject saved=Catalog.obj(cfg,"saved");
                            for(Iterator<String> k=saved.keys();k.hasNext();){
                                String id=k.next();JSONObject j=cur.get(id);
                                if(j!=null&&!j.optBoolean("unlisted"))saved.put(id,j);
                            }
                            prefs(c).edit().putString("settings",cfg.toString()).apply();
                            save(c);
                            if(Alerts.active(c,cfg))Alerts.send(c,Catalog.changes(was,cur,cfg,today()),false);
                            Alerts.daily(c);
                            if(manual)MainActivity.toast(c,ok.size()==0?"Couldn’t connect. Showing saved listings.":ok.size()+" of "+Feeds.SOURCES.length+" sources updated");
                        }catch(Exception e){if(manual)MainActivity.toast(c,"Unable to finish the update. Try again later.");}
                        finally{busy=false;changed();if(done!=null)done.run();}
                    });
                },"jobbell-sync").start();
            }catch(Exception e){busy=false;if(done!=null)done.run();changed();}
        });
    }
    static final Set<String> pending=new HashSet<>();
    static void enrich(Context c,String id){
        main.execute(()->{
            try{
                JSONObject state=data(c),j=Catalog.jobs(state,config(c),today()).get(id);
                if(j==null||!j.optString("url").startsWith(Feeds.FJA+"articles/"))return;
                JSONObject extra=state.getJSONObject("extra");
                JSONObject prev=Catalog.obj(extra,id);
                if(System.currentTimeMillis()-prev.optLong("checked")<24*HOUR&&prev.optString("forClose").equals(j.optString("close")))return;
                if(!pending.add(id))return;
                pool.execute(()->{
                    try{
                        JSONObject more=Feeds.details(Feeds.download(j.optString("url")),j).put("checked",System.currentTimeMillis());
                        main.execute(()->{try{extra.put(id,more);save(c);changed();}catch(Exception ignored){}});
                    }catch(Exception ignored){}finally{main.execute(()->pending.remove(id));}
                });
            }catch(Exception ignored){}
        });
    }
}

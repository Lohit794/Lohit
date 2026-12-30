package in.jobbell.app;
import org.json.*;
import java.util.*;
import java.time.*;
import java.time.temporal.ChronoUnit;

/** Merges the latest successful response for each source. Saved snapshots survive a delisting. */
final class Catalog {
    static final long DAY=86400000L;
    static final String[] parts={"open","close","exam"};
    static JSONObject obj(JSONObject j,String k){
        JSONObject o=j.optJSONObject(k);return o==null?new JSONObject():o;
    }
    static JSONArray arr(JSONObject j,String k){
        JSONArray a=j.optJSONArray(k);return a==null?new JSONArray():a;
    }
    static final String[][] aliases={
        {"list-3092379","ib-d34fb256"},{"list-3090465","ib-df5730f6"},{"list-3093566","ib-fcad3e73"},
        {"list-3085826","ib-e1bda015"},{"list-3092278","ib-31da4733"},{"list-3093319","oicl-2026"}
    };
    static LinkedHashMap<String,JSONObject> jobs(JSONObject db, JSONObject cfg, LocalDate now)throws JSONException{
        LinkedHashMap<String,JSONObject> map=new LinkedHashMap<>();
        JSONObject feeds=obj(db,"feeds"),extras=obj(db,"extra"),saved=obj(cfg,"saved");
        List<String> keys=new ArrayList<>();
        for(String[] src:Feeds.SOURCES)keys.add(src[0]);
        keys.add("notice");keys.add("plan");
        for(String key:keys){
            JSONArray a=arr(feeds,key);
            for(int i=0;i<a.length();i++){
                JSONObject j=a.getJSONObject(i);String id=j.getString("id");
                if(map.containsKey(id)){
                    JSONObject first=map.get(id);
                    if(j.has("loc")&&!first.has("loc"))first.put("loc",j.optString("loc"));
                    continue;
                }
                JSONObject detail=extras.optJSONObject(id);
                if(detail!=null&&detail.optString("forClose").equals(j.optString("close"))){
                    j=new JSONObject(j.toString());
                    for(String field:new String[]{"open","tentative","portal","pdf"})if(detail.has(field))j.put(field,detail.get(field));
                }
                map.put(id,j);
            }
        }
        for(String[] alias:aliases){
            if(map.containsKey(alias[0])){
                JSONObject alt=map.remove(alias[0]);
                if(!map.containsKey(alias[1]))map.put(alias[1],new JSONObject(alt.toString()).put("id",alias[1]));
            }
        }
        String limit=now.minusDays(2).toString(),today=now.toString();
        Iterator<JSONObject> it=map.values().iterator();
        while(it.hasNext()){
            JSONObject j=it.next();String id=j.getString("id");
            if(!j.optString("close").isEmpty()&&j.optString("close").compareTo(limit)<0&&j.optString("exam").compareTo(today)<0 && !saved.has(id))it.remove();
        }
        for(Iterator<String> it2=saved.keys();it2.hasNext();){
            String k=it2.next();JSONObject savedJob=saved.optJSONObject(k);if(savedJob==null)continue;
            if(!map.containsKey(k)){
                JSONObject copy=new JSONObject(savedJob.toString());
                if(!"custom".equals(copy.optString("src")))copy.put("unlisted",true);
                map.put(k,copy);
            }
        }
        return map;
    }
    static long days(LocalDate today,String d){
        try{return ChronoUnit.DAYS.between(today,LocalDate.parse(d));}catch(Exception ignored){return 99999;}
    }
    static boolean watches(JSONObject cfg,JSONObject job){
        if(obj(cfg,"saved").has(job.optString("id")))return true;
        if(!obj(cfg,"topics").optBoolean(job.optString("cat"),true))return false;
        String query=cfg.optString("keywords").trim().toLowerCase(Locale.ROOT);
        if(query.isEmpty())return true;
        String text=(job.optString("org")+" "+job.optString("title")+" "+job.optString("cat")+" "+
          job.optString("loc")+" "+job.optString("qual")+" "+(job.optString("src").equals("ibps")?" IBPS":"")).toLowerCase(Locale.ROOT).replace(".","");
        String terms=" "+text.replaceAll("[^\\p{L}\\p{N}]+"," ")+" ";
        if(terms.contains(" probationary officer"))terms+="po ";
        if(terms.contains(" electronics "))terms+="ece ";
        for(String phrase:query.split(",")){
            String cleaned=phrase.replace(".","").trim().replaceAll("[^\\p{L}\\p{N}]+"," ").trim();
            if(cleaned.isEmpty())continue;
            boolean all=true;
            for(String word:cleaned.split(" ")){
                if(!(word.length()<=3?terms.contains(" "+word+" "):terms.contains(" "+word))){all=false;break;}
            }
            if(all)return true;
        }
        return false;
    }
    static JSONObject event(JSONObject j,String type,long left,String change)throws JSONException{
        String id=j.optString("id");
        JSONObject e=new JSONObject().put("id",id).put("type",type).put("left",left).put("label",j.optString("org")+" · "+j.optString("title"));
        e.put("date",j.optString(type.equals("new")?"close":type)).put("time",type.equals("close")?j.optString("time"):"");
        if(!change.isEmpty())e.put("change",change);
        if(j.optBoolean("tentative")||("exam".equals(type)&&j.optBoolean("examPlan"))||j.optString("url").startsWith(Feeds.FJA)||j.optBoolean("unlisted"))e.put("verify",true);
        return e;
    }
    static JSONArray changes(Map<String,JSONObject> old,Map<String,JSONObject> cur,JSONObject cfg,LocalDate today)throws JSONException{
        JSONArray result=new JSONArray();
        for(JSONObject j:cur.values()){
            String id=j.optString("id");
            if(!watches(cfg,j)||j.optBoolean("unlisted")||"custom".equals(j.optString("src")))continue;
            JSONObject prev=old.get(id);
            if(prev==null){
                if(cfg.optBoolean("news",true)&&days(today,j.optString("close"))>=0)result.put(event(j,"new",0,""));
            }else{
                for(String k:parts){
                    if(!j.optString(k).isEmpty()&&!prev.optString(k).equals(j.optString(k))&&days(today,j.optString(k))>=-1&&
                      (k.equals("exam")||!obj(cfg,"applied").optBoolean(id)))result.put(event(j,k,0,"updated"));
                }
            }
        }
        return result;
    }
    static JSONArray due(Map<String,JSONObject> jobs,JSONObject cfg,LocalDate today)throws JSONException{
        JSONArray out=new JSONArray();
        for(JSONObject j:jobs.values()){
            String id=j.optString("id");
            boolean saved=obj(cfg,"saved").has(id),applied=obj(cfg,"applied").optBoolean(id);
            if(!watches(cfg,j)||(!saved&&cfg.optBoolean("savedOnly")))continue;
            for(String k:parts){
                long d=days(today,j.optString(k));
                if(d>7||d<0)continue;
                if(k.equals("open")){
                    if(applied||d!=0||!cfg.optBoolean("open",true))continue;
                }else{
                    if(k.equals("exam")&&(!saved||!cfg.optBoolean("exam",true)))continue;
                    if(k.equals("close")&&applied)continue;
                    if(!obj(cfg,"reminders").optBoolean(String.valueOf(d),d==0||d==1||d==3))continue;
                }
                out.put(event(j,k,d,""));
            }
        }
        return out;
    }
}

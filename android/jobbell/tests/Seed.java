package in.jobbell.app;
import org.json.*;
import java.io.*;
import java.nio.file.*;
import java.time.*;
import java.util.*;
public final class Seed {
    static String file(String p)throws Exception{return new String(Files.readAllBytes(Paths.get(p)),"UTF-8");}
    public static void main(String[] args)throws Exception{
        JSONObject raw=new JSONObject(file(args[0]+"/all.json")),db=new JSONObject(),meta=new JSONObject(),extra=new JSONObject();
        LocalDate today=LocalDate.parse(args[1]); long at=Long.parseLong(args[2]);
        JSONObject feeds=new JSONObject();
        for(String[] src:Feeds.SOURCES){
            JSONArray a=raw.getJSONArray(src[0]),f=new JSONArray();Set<String>seen=new HashSet<>();
            for(int i=0;i<a.length();i++){
                JSONObject j=a.getJSONObject(i);
                if(Catalog.days(today,j.optString("close"))<0||!seen.add(j.getString("id")))continue;
                String p=args[0]+"/"+j.getString("id")+".dat";
                if(new File(p).exists()&&j.optString("id").startsWith("list-")){
                    JSONObject x=Feeds.details(file(p),j);x.put("checked",at);extra.put(j.getString("id"),x);
                }
                f.put(j);
            }
            meta.put(src[0],new JSONObject().put("at",at).put("seed",true));
            feeds.put(src[0],f);
        }
        JSONArray plan=new JSONArray();
        String[][] calendar={
            {"Civil Services (Prelims)","01-13","02-02","05-23"},
            {"Indian Forest Service (Prelims)","01-13","02-02","05-23"},
            {"Indian Economic Service / Indian Statistical Service","02-10","03-02","06-18"},
            {"Central Armed Police Forces · Assistant Commandants","02-17","03-09","07-04"},
            {"Combined Medical Services","03-03","03-23","07-18"},
            {"National Defence Academy & Naval Academy II","05-12","06-01","09-19"},
            {"Combined Defence Services II","05-12","06-01","09-19"}
        };
        for(String[] c:calendar){
            String exam="2027-"+c[3];
            JSONObject j=Feeds.job("plan",Feeds.examID(c[0],exam),"UPSC","UPSC",c[0],"https://www.upsc.gov.in/examination-calendar/","2027-"+c[1],"2027-"+c[2]);
            plan.put(j.put("exam",exam).put("tentative",true).put("note","Planned notification and application dates from the 2027 calendar. Check the exam notice when it is released."));
        }
        feeds.put("plan",plan);
        feeds.put("notice",new JSONArray().put(Feeds.job("notice","oicl-2026","Banking","OICL","Administrative Officers · Scale I","https://ibpsreg.ibps.in/oiclaoapr26/","2026-12-29","2027-01-12").put("vac","596")
           .put("portal","https://www.orientalinsurance.org.in/careers")
           .put("qual","Generalist stream — graduate or postgraduate in any subject with at least 60% in either degree (55% for SC/ST), as of 30 Nov 2026. Specialist posts have separate criteria, including specific B.Tech branches for some roles.")
           .put("exam","2027-01-25").put("examPlan",true)
           .put("note","The preliminary exam is tentative. Check the official careers page for changes.")));
        db.put("feeds",feeds).put("meta",meta).put("extra",extra).put("seedAt",at);
        Map<String,JSONObject> jobs=Catalog.jobs(db,new JSONObject(),today);
        int withStart=0,soon=0;
        for(JSONObject j:jobs.values()){
            if(!j.optString("open").isEmpty())withStart++;
            if(Catalog.days(today,j.optString("close"))<7)soon++;
        }
        System.out.println("Listings "+jobs.size()+", openings "+withStart+", upcoming deadlines "+soon);
        Files.write(Paths.get("assets/seed.json"),db.toString().getBytes("UTF-8"));
    }
}

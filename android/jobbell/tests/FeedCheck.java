package in.jobbell.app;
import org.json.*;
import java.io.*;
import java.nio.file.*;
import java.util.*;
public class FeedCheck {
  public static void main(String[] args)throws Exception{
    if(!Feeds.date("01-Jan-27").equals("2027-01-01")||!Feeds.date("31/02/2027").isEmpty()||!Feeds.date("23/12/26").equals("2026-12-23"))throw new AssertionError("dates");
    if(Feeds.urlOK("https://ibps.in@untrusted.site/test","ibps.in")||Feeds.urlOK("javascript:alert(1)")||Feeds.urlOK("https://ibps.in.attacker.org/x","ibps.in"))throw new AssertionError("links");
    JSONObject o=new JSONObject();
    for(String[] src:Feeds.SOURCES){
      File f=new File(args[0],src[0]+".dat");
      if(!f.exists()&&Arrays.asList(args).contains("fetch")){
        Process p=new ProcessBuilder("curl","--fail","-sSL","--max-time","25","-o",f.toString(),src[2]).inheritIO().start();
        if(p.waitFor()!=0)throw new IOException(src[0]);
      }
      JSONArray a=Feeds.parse(src,new String(Files.readAllBytes(f.toPath()),"UTF-8"));
      System.out.println(src[1]+" "+a.length());
      o.put(src[0],a);
    }
    if(args.length>=2)Files.write(Paths.get(args[1]),o.toString().getBytes("UTF-8"));
  }
}

package in.jobbell.app;

import org.json.*;
import org.jsoup.Jsoup;
import org.jsoup.nodes.*;
import org.jsoup.select.Elements;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.time.*;
import java.util.*;
import java.util.regex.*;
import javax.net.ssl.HttpsURLConnection;

/** Pure Java feed adapters. Only fetch known index pages. Never execute HTML or follow article links here. */
final class Feeds {
    static final ZoneId IST=ZoneId.of("Asia/Kolkata");
    static final String FJA="https://www.freejobalert.com/", GH="https://boards-api.greenhouse.io/v1/boards/";
    static final String[][] SOURCES={
        {"ibps","IBPS · Recruitment","https://www.ibps.in/recruitment/"},
        {"upsc","UPSC · Examinations","https://www.upsc.gov.in/exam-notification/"},
        {"banks","FreeJobAlert · Banks",FJA+"bank-jobs/"},
        {"rrc","FreeJobAlert · Railways",FJA+"railway-jobs/"},
        {"ap2","FreeJobAlert · Andhra Pradesh",FJA+"ap-government-jobs/"},
        {"over","FreeJobAlert · Government",FJA+"government-jobs/"},
        {"eng","FreeJobAlert · Engineering",FJA+"engineering-jobs/"},
        {"btech","Stripe",GH+"stripe/jobs"},
        {"stripe2","Groww",GH+"groww/jobs"},
        {"stripe3","Okta",GH+"okta/jobs"},
        {"stripe6","Rubrik",GH+"rubrik/jobs"}
    };
    static String read(InputStream in,int limit)throws IOException{
        try(InputStream s=in; ByteArrayOutputStream b=new ByteArrayOutputStream()){
            byte[] buf=new byte[16384];int n;
            while((n=s.read(buf))!=-1){
                if(b.size()+n>limit)throw new IOException("Response too large");
                b.write(buf,0,n);
            }
            return new String(b.toByteArray(),StandardCharsets.UTF_8);
        }
    }
    static JSONArray fetch(String[] src) throws Exception {
        return parse(src,download(src[2]));
    }
    static String download(String url)throws Exception{
        URL u=new URL(url);
        for(int i=0;i<3;i++){
            HttpsURLConnection c=(HttpsURLConnection)u.openConnection();
            try{
                c.setConnectTimeout(9000); c.setReadTimeout(12000);
                c.setInstanceFollowRedirects(false);
                c.setRequestProperty("User-Agent","JobBell/1.0 (Android; personal job alerts)");
                c.setRequestProperty("Accept","application/json,text/html,*/*");
                int code=c.getResponseCode();
                if(code>=300&&code<400&&c.getHeaderField("Location")!=null){
                    URL next=new URL(u,c.getHeaderField("Location"));
                    if(!next.getProtocol().equals("https") || !next.getHost().equalsIgnoreCase(u.getHost()))break;
                    u=next;continue;
                }
                if(code!=200)throw new IOException("HTTP "+code);
                return read(c.getInputStream(),4500000);
            } finally {c.disconnect();}
        }
        throw new IOException("Unexpected redirect");
    }
    private static final Pattern DATE=Pattern.compile("(?i)^\\s*(\\d{1,2})[-/. ]([a-z]{3,9}|\\d{1,2})[-/. ](\\d{4}|\\d{2})\\b");
    static String date(String s){
        Matcher m=DATE.matcher(s);
        if(!m.find())return "";
        try{
            int y=Integer.parseInt(m.group(3)); if(y<100)y+=2000;
            String mo=m.group(2).toLowerCase(Locale.ROOT);
            int mm=mo.length()>=3?Arrays.asList("jan","feb","mar","apr","may","jun","jul","aug","sep","oct","nov","dec").indexOf(mo.substring(0,3))+1:Integer.parseInt(mo);
            if(y<2020||y>2100)return "";
            return LocalDate.of(y,mm,Integer.parseInt(m.group(1))).toString();
        }catch(Exception e){return "";}
    }
    static String safe(String s,int n){
        String t=s.replaceAll("[\\p{Cntrl}\\p{Cf}]"," ").replaceAll("\\s+"," ").trim();
        return t.substring(0,Math.min(n,t.length()));
    }
    static boolean urlOK(String s,String...hosts){
        try{
            URI u=URI.create(s);
            if(!"https".equalsIgnoreCase(u.getScheme())||u.getUserInfo()!=null||u.getHost()==null||u.getPort()!=-1||s.length()>1500)return false;
            String h=u.getHost().toLowerCase(Locale.ROOT);
            if(hosts.length==0)return h.contains(".");
            for(String host:hosts)if(h.equals(host)||h.endsWith("."+host))return true;
        }catch(Exception ignored){}
        return false;
    }
    static JSONObject job(String src,String id,String cat,String org,String title,String url,String open,String close)throws JSONException{
        if(title.isEmpty()||org.isEmpty()||(!close.isEmpty()&&close.compareTo(open)<0))return null;
        return new JSONObject().put("src",src).put("id",id).put("cat",cat).put("org",safe(org,110))
           .put("title",safe(title,185)).put("url",url).put("open",open).put("close",close);
    }
    static String tag(Element e,String sel){Element el=e.selectFirst(sel);return el==null?"":el.text().trim();}
    static final Pattern BANK=Pattern.compile("(?i)bank|\\b(ippbl?|bom|rbi|nabard|ibps|sbi|crnssbl|lic|oicl|uiic|sebi|nainital|bob|sidbi|idbi|punjab national|pnb|exim)\\b");
    static final Pattern INDIA=Pattern.compile("(?i)\\b(india|bangalore|bengaluru|hyderabad|noida|pune|gurgaon|gurugram|delhi|mumbai|chennai|kolkata|visakhapatnam|ahmedabad)\\b");
    static String examID(String title,String exam){
        String t=title.toLowerCase(Locale.ROOT).replace(".","");
        String tag=t.contains("civil services")?"cse":t.contains("forest service")?"ifos":t.contains("economic service")||t.contains("ies/iss")?"ies":t.contains("armed police")||t.contains("capf")?"capf":t.contains("medical services")?"cms":t.contains("defence academy")||t.contains("nda")?"nda":t.contains("combined defence")||t.contains("cds")?"cds":"";
        if(tag.isEmpty()||t.contains("main"))return "up-"+Integer.toHexString(t.hashCode());
        return "up-"+tag+exam.substring(0,4)+((tag.equals("nda")||tag.equals("cds"))&&(exam.charAt(5)=='1'||exam.charAt(6)>='7')?"b":"");
    }
    static JSONArray parse(String[] src,String body)throws Exception{
        String key=src[0];JSONArray arr=new JSONArray();
        if(src[2].startsWith(GH)){
            JSONArray list=new JSONObject(body).getJSONArray("jobs");
            for(int i=0;i<list.length();i++){
                JSONObject x=list.getJSONObject(i);JSONObject l=x.optJSONObject("location");if(l==null)continue;
                String loc=l.optString("name"),url=x.optString("absolute_url");
                if(!INDIA.matcher(loc).find()||!urlOK(url,"greenhouse.io","stripe.com","okta.com","rubrik.com","groww.in"))continue;
                String last="";try{last=OffsetDateTime.parse(x.getString("application_deadline")).atZoneSameInstant(IST).toLocalDate().toString();}catch(Exception ignored){}
                JSONObject j=job(key,"gh"+x.optString("id")+"-"+key,"Private",src[1],x.optString("title").trim(),url,"",last);
                if(j==null)continue;
                try{j.put("posted",OffsetDateTime.parse(x.getString("first_published")).atZoneSameInstant(IST).toLocalDate().toString());}catch(Exception ignored){}
                arr.put(j.put("loc",safe(loc,100)));
            }
            return arr;
        }
        Document d=Jsoup.parse(body,src[2]);
        if(key.equals("ibps")){
            for(Element a:d.select("a[href]:has(.detail-first-heading)")){
                Elements dates=a.select(".detail-heading > div");
                String url=a.absUrl("href");
                if(dates.size()<2||!urlOK(url,"ibps.in","ibpsreg.in","ibpsonline.ibps.in"))continue;
                String org=tag(a,".detail-first-heading"),title=tag(a,".detail-second-heading").replaceFirst("(?i)^(?:direct )?(?:recruitment|engagement) (?:to |for |of )?(?:the )?(?:posts? of )?","");
                String from=date(dates.get(0).text()),to=date(dates.get(1).text());
                if(from.isEmpty()||to.isEmpty())continue;
                if(org.equals("BOM"))org="Bank of Maharashtra";
                JSONObject j=job(key,"ib-"+Integer.toHexString(url.replaceAll("/+$","").hashCode()),BANK.matcher(org).find()?"Banking":"Govt",org,title,url,from,to);
                if(j==null)continue;
                if(url.contains("sbirajmoct26/"))j.put("title","Rajbhasha Adhikari · JMGS I");
                if(url.contains("bomgeooct26/"))j.put("vac","500")
                    .put("qual","A bachelor’s or integrated dual degree in any subject, or CA. Three years of post-qualification officer experience at a scheduled public or private bank is required.")
                    .put("pdf","https://bankofmaharashtra.bank.in/writereaddata/documentlibrary/fab52346-67ac-440d-9e30-d841432bd9bd.pdf");
                if(url.contains("nabrdamdec26/"))j.put("title","Assistant Manager · Grade A");
                if(url.contains("ippblmay26/"))j.put("org","IPPB").put("note","Deputation only. Check service requirements.");
                if(url.contains("rcflvapdec26/")&&to.equals("2027-01-02"))j.put("time","5:00 PM");
                arr.put(j);
            }
        }else if(key.equals("upsc")){
            for(Element row:d.select("tbody tr")){
                Elements c=row.select("td");if(c.size()<5)continue;
                String title=c.get(0).text(),from=date(c.get(1).text()),exam=date(c.get(2).text()),to=date(c.get(4).text());
                if(from.isEmpty()||exam.isEmpty()||to.isEmpty())continue;
                JSONObject j=job(key,examID(title,exam),"UPSC","UPSC",title,src[2],from,to);
                if(j==null)continue;
                Matcher m=Pattern.compile("(?i)\\b[0-9]{1,2}:\\d{2} [AP]M").matcher(c.get(4).text());
                if(m.find())j.put("time",m.group());
                if(title.contains("LDCE"))j.put("note","Departmental examination. Check service requirements.");
                arr.put(j.put("exam",exam));
            }
        }else{
            for(Element row:d.select("tr.lattrbord, tr.kar-ref-row")){
                Element a=row.selectFirst("a[href*=/articles/]");if(a==null)continue;
                String url=a.absUrl("href");if(!urlOK(url,"freejobalert.com"))continue;
                String org=tag(row,".latcr,.kar-c-board"),title=tag(row,".latceb,.kar-c-post").replaceAll(" +"," ");
                String posted=date(tag(row,".latcpb,.kar-c-date .kar-t-mob")),close=date(tag(row,".latclb,.kar-c-last"));
                if(close.isEmpty()||close.compareTo(posted)<0)continue;
                String cat=org.equalsIgnoreCase("SSC")?"SSC":org.equalsIgnoreCase("UPSC")?"UPSC":
                  key.equals("rrc")||org.matches("(?i).*\\b(RRB|RRC|railway|railways)\\b.*")?"Railways":
                  org.equals("ICAR-SBI")?"Govt":key.equals("banks")||BANK.matcher(org).find()?"Banking":key.equals("ap2")?"Andhra Pradesh":key.equals("eng")?"Engineering":"Govt";
                String id=url.replaceAll(".+-(\\d{6,})/?$","$1");
                if(id.length()>15)id=Integer.toHexString(url.hashCode());
                Matcher m=Pattern.compile("\\s*–\\s*([0-9,]+) Posts?$",Pattern.CASE_INSENSITIVE).matcher(title);
                String count="";if(m.find()){count=m.group(1);title=title.substring(0,m.start());}
                JSONObject j=job(key,"list-"+id,cat,org,title,url,"",close);
                if(j==null)continue;
                if(!count.isEmpty())j.put("vac",count);
                if(!posted.isEmpty())j.put("posted",posted);
                if(url.contains("ldce-")||url.contains("gdce-"))j.put("note","Departmental examination. Check service requirements.");
                if(id.equals("3094452"))j.put("tentative",true).put("note","Indicative dates only. Confirm the detailed notice at RRB before applying.").put("portal","https://www.rrbapply.gov.in/");
                String qual=tag(row,".latcqb,.kar-c-qual");
                if(qual.length()>1)j.put("qual",safe(qual,240));
                if(key.equals("ap2"))j.put("loc","Andhra Pradesh");
                arr.put(j);
            }
        }
        if(arr.length()==0)throw new IOException("No dated listings");
        return arr;
    }
    /** Resolve a registration start only if explicitly labelled. Publication dates are never substitutes. */
    static JSONObject details(String body,JSONObject job)throws Exception{
        String url=job.getString("url");
        if(!url.startsWith(FJA+"articles/"))throw new IOException("Not an index article");
        Document d=Jsoup.parse(body,url);JSONObject out=new JSONObject();
        for(Element tr:d.select("tr")){
            Elements cells=tr.select("th,td");if(cells.size()!=2)continue;
            String label=cells.get(0).text().toLowerCase(Locale.ROOT), value=cells.get(1).text();
            if(label.length()>120)continue;
            if(label.matches(".*(application|apply|registration|submission).*")&&label.matches(".*(start|open|commenc|begin).*")&&!label.matches(".*(correction|fee|edit|payment|reopen).*")){
                String from=date(value);
                if(!from.isEmpty()&&from.compareTo(job.optString("close"))<=0){
                    out.put("open",from);if((label+value).toLowerCase(Locale.ROOT).contains("tentative"))out.put("tentative",true);
                }
            }
            Element a=cells.get(1).selectFirst("a[href]");
            if(a==null)continue;
            String href=a.absUrl("href");
            if(!urlOK(href,"gov.in","nic.in","ac.in","ibps.in","bank.in","uiic.co.in","sbi.co.in","org.in","rrbapply.gov.in"))continue;
            if(label.matches(".*(apply online|application portal|official website).*")&&!href.toLowerCase(Locale.ROOT).contains(".pdf")){
                if(!out.has("portal")||label.contains("apply online"))out.put("portal",href);
            }
            if(label.matches(".*(official notification|notification|advertisement).*")&&href.toLowerCase(Locale.ROOT).contains(".pdf"))out.put("pdf",href);
        }
        out.put("forClose",job.optString("close"));
        return out;
    }
}

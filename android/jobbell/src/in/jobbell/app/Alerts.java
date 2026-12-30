package in.jobbell.app;
import android.app.*;
import android.app.job.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.os.Build;
import java.time.*;
import java.time.format.*;
import java.util.*;
import org.json.*;

final class Alerts {
    static final String CHANNEL="dates_1";
    static final int SYNC_ID=431;
    static void channel(Context c){
        NotificationChannel ch=new NotificationChannel(CHANNEL,"Job alerts and reminders",NotificationManager.IMPORTANCE_DEFAULT);
        ch.setDescription("New jobs, application windows, deadline and exam reminders");
        c.getSystemService(NotificationManager.class).createNotificationChannel(ch);
    }
    static boolean permitted(Context c){
        NotificationManager nm=c.getSystemService(NotificationManager.class);
        NotificationChannel ch=nm.getNotificationChannel(CHANNEL);
        return (Build.VERSION.SDK_INT<33||c.checkSelfPermission("android.permission.POST_NOTIFICATIONS")==PackageManager.PERMISSION_GRANTED)
            &&nm.areNotificationsEnabled()&&(ch==null||ch.getImportance()!=NotificationManager.IMPORTANCE_NONE);
    }
    static boolean active(Context c,JSONObject cfg){return cfg.optBoolean("enabled",true)&&permitted(c);}
    static void schedule(Context c){
        channel(c);
        JSONObject cfg=Store.config(c);
        JobScheduler jobs=c.getSystemService(JobScheduler.class);
        AlarmManager am=c.getSystemService(AlarmManager.class);
        PendingIntent pi=PendingIntent.getBroadcast(c,13,new Intent(c,DailyReceiver.class).setAction("in.jobbell.app.DAILY"),PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
        if(!cfg.optBoolean("enabled",true)){am.cancel(pi);jobs.cancel(SYNC_ID);return;}
        if(jobs.getPendingJob(SYNC_ID)==null){
            JobInfo job=new JobInfo.Builder(SYNC_ID,new ComponentName(c,RefreshService.class)).setPersisted(true)
                .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setPeriodic(6*Store.HOUR).build();
            jobs.schedule(job);
        }
        ZonedDateTime now=ZonedDateTime.now(Feeds.IST),at=now.withHour(hour(cfg)).withMinute(0).withSecond(0).withNano(0);
        if(!at.isAfter(now))at=at.plusDays(1);
        am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,at.toInstant().toEpochMilli(),pi);
    }
    static int hour(JSONObject cfg){return Math.min(22,Math.max(5,cfg.optInt("hour",9)));}
    static void daily(Context c)throws Exception{
        JSONObject cfg=Store.config(c);
        if(!active(c,cfg))return;
        ZonedDateTime now=ZonedDateTime.now(Feeds.IST);
        String today=now.toLocalDate().toString();
        if(now.getHour()<hour(cfg)||today.equals(Store.prefs(c).getString("delivered","")))return;
        JSONArray due=Catalog.due(Catalog.jobs(Store.data(c),cfg,now.toLocalDate()),cfg,now.toLocalDate());
        if(due.length()>0)send(c,due,true);
        Store.prefs(c).edit().putString("delivered",today).apply();
    }
    static String description(JSONObject e){
        String type=e.optString("type"),day=e.optString("date"),time=e.optString("time");
        try{day=LocalDate.parse(day).format(DateTimeFormatter.ofPattern("d MMM",Locale.ENGLISH));}catch(Exception ignored){}
        String desc=type.equals("open")?"Opens":type.equals("exam")?"Exam":type.equals("new")&&day.isEmpty()?"New job":"Due";
        return (e.optBoolean("verify")?"Check · ":"")+e.optString("label")+" · "+desc+" "+day+(time.isEmpty()?"":" "+time+" IST");
    }
    static void send(Context c,JSONArray events,boolean daily)throws Exception{
        if(events.length()==0||!permitted(c))return;
        Set<String> seen=new HashSet<>(Store.prefs(c).getStringSet("seen",Collections.emptySet()));
        JSONArray fresh=new JSONArray();
        if(seen.size()>2500)seen.clear();
        int opened=0,closing=0,other=0;
        for(int i=0;i<events.length();i++){
            JSONObject e=events.getJSONObject(i);
            if(!daily&&!seen.add(e.optString("id")+"|"+e.optString("type")+"|"+e.optString("date")))continue;
            fresh.put(e);
            if("open".equals(e.optString("type")))opened++;else if("close".equals(e.optString("type"))&&e.optInt("left")==0)closing++;else other++;
        }
        if(fresh.length()==0)return;
        String title=daily?"Your job reminders":fresh.length()+" job update"+(fresh.length()==1?"":"s");
        if(daily){
            List<String> summary=new ArrayList<>();
            if(closing>0)summary.add(closing+" due today");if(opened>0)summary.add(opened+" opening");
            if(other>0)summary.add(other+" more date"+(other==1?"":"s"));
            title=String.join(" · ",summary);
        }
        long at=System.currentTimeMillis();
        JSONObject entry=new JSONObject().put("at",at).put("title",title).put("items",fresh);
        JSONArray old=new JSONArray(Store.prefs(c).getString("history","[]")),history=new JSONArray().put(entry);
        for(int i=0;i<Math.min(14,old.length());i++)history.put(old.get(i));
        StringBuilder detail=new StringBuilder();
        for(int i=0;i<Math.min(4,fresh.length());i++)detail.append(description(fresh.getJSONObject(i))).append("\n");
        if(fresh.length()>4)detail.append("+ ").append(fresh.length()-4).append(" more. Tap to view.");
        post(c,daily?81:82,title,detail.toString().trim(),at);
        Store.prefs(c).edit().putString("history",history.toString()).putStringSet("seen",seen).apply();
    }
    static void post(Context c,int id,String title,String detail,long at){
        Intent open=new Intent(c,MainActivity.class).putExtra("alerts",at).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP|Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent tap=PendingIntent.getActivity(c,id,open,PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
        Notification n=new Notification.Builder(c,CHANNEL).setSmallIcon(R.drawable.status).setColor(0xff097359)
            .setContentTitle(title).setContentText(detail).setStyle(new Notification.BigTextStyle().bigText(detail))
            .setContentIntent(tap).setAutoCancel(true).setVisibility(Notification.VISIBILITY_PRIVATE)
            .setCategory(Notification.CATEGORY_REMINDER).setOnlyAlertOnce(false).build();
        c.getSystemService(NotificationManager.class).notify(id,n);
    }
}

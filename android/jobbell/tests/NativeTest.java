package in.jobbell.app;
import static org.junit.Assert.*;
import static org.robolectric.Shadows.shadowOf;
import org.robolectric.*;
import org.robolectric.annotation.Config;
import org.junit.*;
import org.junit.runner.RunWith;
import org.json.*;
import android.app.*;
import android.app.job.*;
import android.content.*;
import java.time.*;
import java.nio.file.*;
import java.util.*;

@RunWith(RobolectricTestRunner.class)
@Config(sdk=35)
public class NativeTest {
    @Test public void scheduledAndDelivered()throws Exception{
        Application app=RuntimeEnvironment.getApplication();
        shadowOf(app).grantPermissions("android.permission.POST_NOTIFICATIONS");
        JSONObject seed=new JSONObject(new String(Files.readAllBytes(Paths.get("assets/seed.json")),"UTF-8"));
        Files.write(Store.file(app).getBaseFile().toPath(),seed.toString().getBytes("UTF-8"));
        Alerts.schedule(app);
        JobScheduler scheduler=app.getSystemService(JobScheduler.class);
        JobInfo work=scheduler.getPendingJob(Alerts.SYNC_ID);
        assertTrue(work.isPeriodic()&&work.isPersisted());
        assertEquals(6*3600000L,work.getIntervalMillis());
        AlarmManager am=app.getSystemService(AlarmManager.class);
        assertNotNull(shadowOf(am).peekNextScheduledAlarm());
        assertTrue(Alerts.permitted(app));
        JSONObject state=new JSONObject(Store.snapshot(app));
        assertEquals(Feeds.SOURCES.length,state.getJSONArray("sources").length());
        Map<String,JSONObject> jobs=Catalog.jobs(seed,new JSONObject(),LocalDate.of(2026,12,30));
        JSONArray m=Catalog.due(jobs,new JSONObject(),LocalDate.of(2026,12,30));
        assertTrue(m.length()>0);
        if(System.getProperty("snapshot")!=null){
            state.put("jobs",new JSONArray(jobs.values())).put("today","2026-12-30").put("allowed",true);
            Files.write(Paths.get(System.getProperty("snapshot")),state.toString().getBytes("UTF-8"));
        }
        Alerts.send(app,m,true);
        NotificationManager nm=app.getSystemService(NotificationManager.class);
        assertEquals(1,shadowOf(nm).size());
        assertNotNull(shadowOf(nm).getNotification(81).contentIntent);
        assertEquals(m.length(),new JSONObject(Store.snapshot(app)).getJSONArray("history").getJSONObject(0).getJSONArray("items").length());
        Store.prefs(app).edit().putString("settings","{\"enabled\":false}").commit();Alerts.schedule(app);
        assertNull(shadowOf(am).peekNextScheduledAlarm());assertNull(scheduler.getPendingJob(Alerts.SYNC_ID));
    }
    @Test public void followUpRules()throws Exception{
        JSONObject cfg=new JSONObject(),j=new JSONObject("{\"id\":\"1\",\"open\":\"2027-01-01\",\"close\":\"2027-01-04\",\"exam\":\"2027-01-12\",\"cat\":\"Railways\"}");
        Map<String,JSONObject> map=Collections.singletonMap("1",j);LocalDate day=LocalDate.of(2027,1,1);
        assertEquals(2,Catalog.due(map,cfg,day).length());
        assertEquals(1,Catalog.due(map,cfg,day.plusDays(2)).length());
        assertEquals(0,Catalog.due(map,cfg,day.plusDays(1)).length());
        assertEquals(1,Catalog.changes(Collections.emptyMap(),map,cfg,day).length());
        cfg.put("topics",new JSONObject().put("Railways",false));
        assertEquals(0,Catalog.due(map,cfg,day).length());
        assertEquals(0,Catalog.changes(Collections.emptyMap(),map,cfg,day).length());
        cfg.put("saved",new JSONObject().put("1",j));
        assertEquals(2,Catalog.due(map,cfg,day).length());
        cfg.put("applied",new JSONObject().put("1",true));
        assertEquals(0,Catalog.due(map,cfg,day).length());
        assertEquals(1,Catalog.due(map,cfg,day.plusDays(10)).length());
    }
    @Test public void keywordMatches()throws Exception{
        JSONObject cfg=new JSONObject().put("keywords","IBPS PO, RRB NTPC, ECE");
        JSONObject j=new JSONObject().put("org","RRB").put("cat","Railways").put("title","Group D").put("id","x");
        assertFalse(Catalog.watches(cfg,j));
        assertTrue(Catalog.watches(cfg,j.put("title","NTPC Graduate")));
        assertTrue(Catalog.watches(cfg,j.put("title","Engineer (Electronics)")));
        assertTrue(Catalog.watches(cfg,j.put("org","IBPS").put("title","Probationary Officers")));
        assertFalse(Catalog.watches(cfg,j.put("org","IBPS").put("title","Postman")));
        cfg.put("saved",new JSONObject().put("x",j));
        assertTrue(Catalog.watches(cfg,j));
    }
    @Test public void activityShell()throws Exception{
        org.robolectric.android.controller.ActivityController<MainActivity> ctl=Robolectric.buildActivity(MainActivity.class).create();
        MainActivity a=ctl.get();
        android.widget.FrameLayout box=(android.widget.FrameLayout)((android.view.ViewGroup)a.findViewById(android.R.id.content)).getChildAt(0);
        android.webkit.WebView w=(android.webkit.WebView)box.getChildAt(0);
        assertTrue(w.getSettings().getJavaScriptEnabled());
        assertFalse(w.getSettings().getAllowFileAccess());
        assertNotNull(shadowOf(w).getJavascriptInterface("Android"));
        assertEquals("https://appassets.androidplatform.net/index.html",shadowOf(w).getLastLoadedUrl());
        assertNotNull(shadowOf(w).getWebViewClient());
        String[] assets={"index.html","app.js","app.css","calendar.svg","icons.js","model.js","assistant.js","DMSans_400Regular.ttf"};
        for(String path:assets){
            android.webkit.WebResourceResponse res=shadowOf(w).getWebViewClient().shouldInterceptRequest(w,request("https://appassets.androidplatform.net/"+path));
            assertTrue("Bundled resource "+path,res.getData().read()>=0&&res.getStatusCode()!=403);
        }
        assertEquals(403,shadowOf(w).getWebViewClient().shouldInterceptRequest(w,request("https://example.org/foo")).getStatusCode());
        assertTrue(new JSONObject(Store.snapshot(a)).getJSONArray("jobs").length()>100);
        ctl.destroy();
    }
    static android.webkit.WebResourceRequest request(String url){
        return new android.webkit.WebResourceRequest(){
            public android.net.Uri getUrl(){return android.net.Uri.parse(url);}
            public boolean isForMainFrame(){return true;}
            public boolean isRedirect(){return false;}
            public boolean hasGesture(){return false;}
            public String getMethod(){return "GET";}
            public Map<String,String> getRequestHeaders(){return Collections.emptyMap();}
        };
    }
}

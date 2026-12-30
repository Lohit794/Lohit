package in.jobbell.app;
import android.app.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.*;
import android.provider.Settings;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import java.io.*;
import java.util.*;
import org.json.*;

public final class MainActivity extends Activity {
    private WebView web;
    private static final String BASE="https://appassets.androidplatform.net/";
    private boolean ready=false,started=false;
    private long alertAt;
    private final Runnable update=this::render;
    static void toast(Context c,String s){
        new Handler(Looper.getMainLooper()).post(()->Toast.makeText(c,s,Toast.LENGTH_SHORT).show());
    }
    @Override public void onCreate(Bundle state){
        super.onCreate(state);
        Alerts.channel(this);
        alertAt=getIntent().getLongExtra("alerts",0);
        FrameLayout box=new FrameLayout(this);box.setBackgroundColor(Color.rgb(246,248,245));
        web=new WebView(this);
        box.addView(web,new FrameLayout.LayoutParams(-1,-1));
        setContentView(box);
        if(Build.VERSION.SDK_INT>=30){
            getWindow().setDecorFitsSystemWindows(false);
            box.setOnApplyWindowInsetsListener((v,insets)->{
                android.graphics.Insets s=insets.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
                v.setPadding(s.left,s.top,s.right,s.bottom);return WindowInsets.CONSUMED;
            });
            WindowInsetsController ctl=getWindow().getInsetsController();
            if(ctl!=null){
                int flags=WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS|WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
                ctl.setSystemBarsAppearance(flags,flags);
            }
        }
        WebSettings s=web.getSettings();
        s.setJavaScriptEnabled(true);s.setDomStorageEnabled(false);s.setAllowFileAccess(false);s.setAllowContentAccess(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setJavaScriptCanOpenWindowsAutomatically(false);s.setSupportMultipleWindows(false);
        s.setCacheMode(WebSettings.LOAD_NO_CACHE);
        web.setBackgroundColor(Color.rgb(246,248,245));web.setOverScrollMode(View.OVER_SCROLL_IF_CONTENT_SCROLLS);
        web.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest r){return true;}
            @Override public WebResourceResponse shouldInterceptRequest(WebView w,WebResourceRequest r){
                String url=r.getUrl().toString();
                if(url.startsWith(BASE)){
                    String name=url.substring(BASE.length());
                    if(name.matches("[a-zA-Z0-9_.-]+\\.(html|css|js|ttf|svg|txt)")){
                        String type=name.endsWith(".css")?"text/css":name.endsWith(".js")?"application/javascript":name.endsWith(".ttf")?"font/ttf":name.endsWith(".svg")?"image/svg+xml":name.endsWith(".txt")?"text/plain":"text/html";
                        try{return new WebResourceResponse(type,name.endsWith(".ttf")?null:"UTF-8",getAssets().open(name));}catch(Exception ignored){}
                    }
                }
                return new WebResourceResponse("text/plain","UTF-8",403,"Blocked",Collections.emptyMap(),new ByteArrayInputStream(new byte[0]));
            }
        });
        web.addJavascriptInterface(new Bridge(),"Android");
        web.loadUrl(BASE+"index.html");
    }
    void render(){
        Store.main.execute(()->{
            try{
                String result=Store.snapshot(getApplicationContext()).replace("\u2028","\\u2028").replace("\u2029","\\u2029");
                runOnUiThread(()->{
                    if(web==null||!ready)return;
                    web.evaluateJavascript("window.boot("+result+","+alertAt+")",null);
                    alertAt=0;
                });
            }catch(Exception e){toast(getApplicationContext(),"Couldn’t load job data. Reopen JobBell to retry.");}
        });
    }
    void launch(Intent intent){
        runOnUiThread(()->{try{startActivity(intent);}catch(Exception e){toast(this,"No app available for this action.");}});
    }
    void permission(boolean initial){
        if(Alerts.permitted(this))return;
        boolean asked=Store.prefs(this).getBoolean("asked",false);
        if(Build.VERSION.SDK_INT>=33&&checkSelfPermission("android.permission.POST_NOTIFICATIONS")!=PackageManager.PERMISSION_GRANTED&&
            (!asked||(!initial&&shouldShowRequestPermissionRationale("android.permission.POST_NOTIFICATIONS")))){
            Store.prefs(this).edit().putBoolean("asked",true).apply();
            requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"},70);
        }else if(!initial)launch(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE,getPackageName()));
    }
    public final class Bridge {
        @JavascriptInterface public void ready(){
            runOnUiThread(()->{
                ready=true;render();
                web.postDelayed(()->{if(web!=null&&!isFinishing()&&alertAt==0&&Store.config(MainActivity.this).optBoolean("enabled",true))permission(true);},1250);
            });
        }
        @JavascriptInterface public void allow(){runOnUiThread(()->permission(false));}
        @JavascriptInterface public void test(){
            runOnUiThread(()->{
                if(!Alerts.permitted(MainActivity.this)){permission(false);return;}
                try{Alerts.post(MainActivity.this,80,"JobBell alerts are working","This is a test. Your job alerts will appear here.",-1);
                   toast(MainActivity.this,"Test sent. Check your notification panel.");}
                catch(Exception e){toast(MainActivity.this,"Couldn’t display the test. Check Android settings.");}
            });
        }
        @JavascriptInterface public void sync(){Store.sync(getApplicationContext(),true,null);}
        @JavascriptInterface public void more(String id){if(id!=null&&id.length()<100)Store.enrich(getApplicationContext(),id);}
        @JavascriptInterface public void save(String json){
            Context c=getApplicationContext();
            Store.main.execute(()->{
                try{
                    JSONObject cfg=new JSONObject(json);
                    Store.prefs(c).edit().putString("settings",cfg.toString()).apply();
                    Alerts.schedule(c);
                }catch(Exception e){toast(c,"Please try saving again.");}
            });
        }
        @JavascriptInterface public void open(String url){
            if(Feeds.urlOK(url))launch(new Intent(Intent.ACTION_VIEW,Uri.parse(url)).addCategory(Intent.CATEGORY_BROWSABLE));
            else toast(MainActivity.this,"Only valid HTTPS links can open.");
        }
        @JavascriptInterface public void share(String text){
            if(text!=null&&text.length()<5000)launch(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT,text),"Share via"));
        }
        @JavascriptInterface public void settings(){launch(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE,getPackageName()));}
    }
    @Override public void onRequestPermissionsResult(int code,String[] p,int[] grants){
        super.onRequestPermissionsResult(code,p,grants);
        if(code==70){render();check();}
    }
    @Override protected void onNewIntent(Intent i){super.onNewIntent(i);setIntent(i);alertAt=i.getLongExtra("alerts",0);if(ready)render();}
    void check(){
        Context c=getApplicationContext();
        Store.main.execute(()->{
            try{
                Alerts.schedule(c);
                String before=Store.prefs(c).getString("delivered","");
                Alerts.daily(c);
                if(!before.equals(Store.prefs(c).getString("delivered","")))Store.changed();
            }catch(Exception ignored){}
        });
    }
    @Override public void onResume(){
        super.onResume();Store.listener=update;check();
        if(ready)render();
        if(!started||ready){started=true;Store.sync(this,false,null);}
    }
    @Override public void onPause(){if(Store.listener==update)Store.listener=null;super.onPause();}
    @Override protected void onDestroy(){if(web!=null){web.removeJavascriptInterface("Android");web.destroy();web=null;}super.onDestroy();}
    @Override public void onBackPressed(){
        if(web==null||!ready){super.onBackPressed();return;}
        web.evaluateJavascript("window.goBack()",v->{if(!"true".equals(v))moveTaskToBack(true);});
    }
}

package in.lohit.scout;
import android.app.*;
import android.content.*;
import android.net.Uri;
import android.os.*;
import android.provider.Settings;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import android.graphics.Color;
import org.json.JSONObject;
import java.io.*;
import java.util.*;
import java.nio.charset.StandardCharsets;

public class MainActivity extends Activity {
 private WebView browser;
 private FrameLayout root;
 private final Lookup lookup=new Lookup();
 private static final String ORIGIN="appassets.androidplatform.net", HOME="https://"+ORIGIN+"/index.html";
 private boolean ready;
 private String share="";
 protected void onCreate(Bundle state){
   super.onCreate(state);
   root=new FrameLayout(this);browser=new WebView(this);
   root.addView(browser,new FrameLayout.LayoutParams(-1,-1));root.setBackgroundColor(0xffe4f2f4);
   if(Build.VERSION.SDK_INT>=30){
     getWindow().setDecorFitsSystemWindows(false);
     root.setOnApplyWindowInsetsListener((v,i)->{
       android.graphics.Insets p=i.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
       v.setPadding(p.left,p.top,p.right,p.bottom);return WindowInsets.CONSUMED;
     });
   }
   setContentView(root);browser.setOverScrollMode(View.OVER_SCROLL_NEVER);browser.setVerticalScrollBarEnabled(false);
   WebSettings s=browser.getSettings();
   s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);s.setAllowFileAccess(false);s.setAllowContentAccess(false);
   s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);s.setGeolocationEnabled(false);s.setJavaScriptCanOpenWindowsAutomatically(false);
   CookieManager.getInstance().setAcceptCookie(false);
   browser.setWebViewClient(new WebViewClient(){
    public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest req){
     Uri u=req.getUrl();
     if(req.isForMainFrame()&&req.hasGesture()&&"https".equals(u.getScheme())&&u.getHost()!=null&&!ORIGIN.equals(u.getHost())&&u.getUserInfo()==null){
      try{startActivity(new Intent(Intent.ACTION_VIEW,u).addCategory(Intent.CATEGORY_BROWSABLE));}
      catch(Exception ex){notice("No browser could open the link.");}
     }
     return true;
    }
    public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest req){
     Uri u=req.getUrl();String p=u.getPath();
     if("GET".equals(req.getMethod())&&"https".equals(u.getScheme())&&ORIGIN.equals(u.getAuthority())&&p!=null){
      if(!req.isForMainFrame()&&"/prices".equals(p))return json(lookup.deals(u));
      if(!req.isForMainFrame()&&"/identify".equals(p))return json(lookup.identify(u.getQueryParameter("host")));
      if(p.matches("/[a-zA-Z0-9_.-]+\\.(html|js|css|svg|ttf|txt)")&&(!req.isForMainFrame()||p.equals("/index.html"))){
       String mime=p.endsWith(".html")?"text/html":p.endsWith(".css")?"text/css":p.endsWith(".svg")?"image/svg+xml":p.endsWith(".js")?"application/javascript":p.endsWith(".ttf")?"font/ttf":"text/plain";
       try{return new WebResourceResponse(mime,p.endsWith(".ttf")?null:"utf-8",getAssets().open(p.substring(1)));}catch(IOException ignored){}
      }
     }
     return new WebResourceResponse("text/plain","UTF-8",403,"Denied",Collections.emptyMap(),new ByteArrayInputStream(new byte[0]));
    }
    public void onPageFinished(WebView v,String url){if(HOME.equals(url)){ready=true;deliver();}}
   });
   browser.addJavascriptInterface(new Bridge(),"Phone");
   capture(getIntent());browser.loadUrl(HOME);
 }
 private WebResourceResponse json(String r){
  return new WebResourceResponse("application/json","UTF-8",200,"OK",Collections.singletonMap("Cache-Control","no-store"),new ByteArrayInputStream(r.getBytes(StandardCharsets.UTF_8)));
 }
 private void notice(String s){Toast.makeText(this,s,Toast.LENGTH_SHORT).show();}
 private void capture(Intent i){
  if(Intent.ACTION_SEND.equals(i.getAction())&&"text/plain".equals(i.getType())){
   String t=i.getStringExtra(Intent.EXTRA_TEXT);if(t!=null)share=t.substring(0,Math.min(1200,t.length()));
  }
 }
 private void deliver(){if(ready&&!share.isEmpty()){browser.evaluateJavascript("window.receive && receive("+JSONObject.quote(share)+")",null);share="";}}
 protected void onNewIntent(Intent i){super.onNewIntent(i);setIntent(i);capture(i);deliver();}
 protected void onResume(){super.onResume();if(ready)browser.evaluateJavascript("window.resumeScout && resumeScout()",null);}
 public void onBackPressed(){if(!ready)finish();else browser.evaluateJavascript("!!(window.scoutBack && scoutBack())",v->{if(!"true".equals(v))finish();});}
 protected void onDestroy(){ready=false;lookup.stop();root.removeAllViews();browser.removeJavascriptInterface("Phone");browser.destroy();super.onDestroy();}
 public final class Bridge {
  @JavascriptInterface public void sky(boolean show){runOnUiThread(()->{int c=show?0xffe4f2f4:0xfff9fbfa;root.setBackgroundColor(c);getWindow().setStatusBarColor(c);});}
  @JavascriptInterface public String data(){
   JSONObject o=new JSONObject();
   try{
    o.put("name",Build.MANUFACTURER+" "+Build.MODEL).put("version",Build.VERSION.RELEASE);
    StatFs disk=new StatFs(Environment.getDataDirectory().getPath());
    o.put("space",disk.getAvailableBytes()).put("disk",disk.getTotalBytes());
    ActivityManager.MemoryInfo m=new ActivityManager.MemoryInfo();
    getSystemService(ActivityManager.class).getMemoryInfo(m);
    o.put("ram",m.totalMem).put("available",m.availMem).put("low",m.lowMemory);
    PowerManager pm=getSystemService(PowerManager.class);
    o.put("saver",pm.isPowerSaveMode());if(Build.VERSION.SDK_INT>=29)o.put("heat",pm.getCurrentThermalStatus());
    Intent b=registerReceiver(null,new IntentFilter(Intent.ACTION_BATTERY_CHANGED));
    if(b!=null){
     int l=b.getIntExtra(BatteryManager.EXTRA_LEVEL,-1),t=b.getIntExtra(BatteryManager.EXTRA_SCALE,100);
     if(l>=0&&t>0)o.put("battery",Math.round(100.0*l/t));
     o.put("plug",b.getIntExtra(BatteryManager.EXTRA_PLUGGED,0)!=0);
    }
   }catch(Exception ignored){}
   return o.toString();
  }
  @JavascriptInterface public void open(String key){
   final String a;
   switch(key){
    case "apps":a=Settings.ACTION_MANAGE_APPLICATIONS_SETTINGS;break;
    case "storage":a=Settings.ACTION_INTERNAL_STORAGE_SETTINGS;break;
    case "power":a=Settings.ACTION_BATTERY_SAVER_SETTINGS;break;
    case "battery":a=Intent.ACTION_POWER_USAGE_SUMMARY;break;
    case "wifi":a=Settings.ACTION_WIFI_SETTINGS;break;
    case "bt":a=Settings.ACTION_BLUETOOTH_SETTINGS;break;
    case "screen":a=Settings.ACTION_DISPLAY_SETTINGS;break;
    case "network":a=Settings.ACTION_WIRELESS_SETTINGS;break;
    case "security":a=Settings.ACTION_SECURITY_SETTINGS;break;
    case "alerts":a="android.settings.NOTIFICATION_SETTINGS";break;
    case "updates":a="android.settings.SYSTEM_UPDATE_SETTINGS";break;
    case "sound":a=Settings.ACTION_SOUND_SETTINGS;break;
    default:return;
   }
   runOnUiThread(()->{try{startActivity(new Intent(a));}catch(Exception ex){
    try{startActivity(new Intent(Settings.ACTION_SETTINGS));notice("Search for this option in Settings.");}
    catch(Exception ignored){notice("Open the Settings app.");}
   }});
  }
 }
}

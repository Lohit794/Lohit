package in.lohit.scout;
import android.view.ViewGroup;
import android.webkit.*;
import android.net.Uri;
import android.content.Intent;
import android.provider.Settings;
import java.util.Map;
import java.util.Collections;
import org.junit.Test;
import static org.junit.Assert.*;
import org.junit.runner.RunWith;
import org.robolectric.*;
import org.robolectric.annotation.Config;
import org.robolectric.android.controller.ActivityController;
import org.json.JSONObject;

@RunWith(RobolectricTestRunner.class)
@Config(sdk=35)
public class ScoutTest {
 static class Req implements WebResourceRequest {
  private final Uri u;
  Req(String s){u=Uri.parse(s);}
  public Uri getUrl(){return u;}
  public String getMethod(){return "GET";}
  public boolean isForMainFrame(){return false;}
  public boolean isRedirect(){return false;}
  public boolean hasGesture(){return false;}
  public Map<String,String> getRequestHeaders(){return Collections.emptyMap();}
 }
 @Test public void startupAndPhone() throws Exception {
  try(ActivityController<MainActivity> c=Robolectric.buildActivity(MainActivity.class).setup()){
   MainActivity a=c.get();
   ViewGroup content=a.findViewById(android.R.id.content);
   WebView w=(WebView)((ViewGroup)content.getChildAt(0)).getChildAt(0);
   assertTrue(w.getSettings().getJavaScriptEnabled());
   assertFalse(w.getSettings().getAllowFileAccess());
   assertFalse(w.getSettings().getAllowContentAccess());
   assertEquals("https://appassets.androidplatform.net/index.html",Shadows.shadowOf(w).getLastLoadedUrl());
   assertEquals(403,w.getWebViewClient().shouldInterceptRequest(w,new Req("https://example.org/landing")).getStatusCode());
   MainActivity.Bridge bridge=a.new Bridge();
   assertTrue(new JSONObject(bridge.data()).has("version"));
   bridge.open("bt");
   assertEquals(Settings.ACTION_BLUETOOTH_SETTINGS,Shadows.shadowOf(a).getNextStartedActivity().getAction());
   bridge.open("unknown");
   assertNull(Shadows.shadowOf(a).getNextStartedActivity());
   c.newIntent(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT,"https://example.org/?token=unused"));
  }
 }
 @Test public void packagedAssetsAndManifest() throws Exception {
  try(ActivityController<MainActivity> c=Robolectric.buildActivity(MainActivity.class).setup()){
   MainActivity a=c.get();
   assertEquals("in.lohit.scout",a.getPackageName());
   assertEquals(35,a.getApplicationInfo().targetSdkVersion);
   ViewGroup content=a.findViewById(android.R.id.content);
   WebView view=(WebView)((ViewGroup)content.getChildAt(0)).getChildAt(0);
   for(String name:new String[]{"index.html","logic.js","app.js","start.js","deals.js","catalog.js","style.css","sky.svg","icons.js","DM.ttf"}){
    WebResourceResponse r=view.getWebViewClient().shouldInterceptRequest(view,new Req("https://appassets.androidplatform.net/"+name));
    assertNotNull(name,r);
    assertNotNull(name,r.getData());
    assertTrue(name,r.getData().read()!=-1);
    r.getData().close();
   }
   assertEquals(403,view.getWebViewClient().shouldInterceptRequest(view,new Req("https://appassets.androidplatform.net/fake.js")).getStatusCode());
  }
 }
 @Test public void invalidInputs() throws Exception {
  Lookup l=new Lookup();
  assertTrue(l.deals(Uri.parse("https://appassets.androidplatform.net/prices?q=a")).contains("query"));
  for(String host:new String[]{"127.0.0.1","localhost","a.local","a.onion","a.internal","file:///test"})
   assertTrue(l.identify(host).contains("invalid"));
  l.stop();
 }
}

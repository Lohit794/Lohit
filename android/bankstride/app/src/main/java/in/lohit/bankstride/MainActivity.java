package in.lohit.bankstride;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import java.io.IOException;
import java.io.ByteArrayInputStream;
import java.util.Collections;

public final class MainActivity extends Activity {
    private static final String HOST = "appassets.bankstride.local";
    private WebView web;
    private FrameLayout frame;
    private boolean night;
    private void edges(boolean dark) {
        night=dark;
        int color=dark ? Color.BLACK : Color.WHITE;
        frame.setBackgroundColor(color);
        getWindow().setStatusBarColor(color);
        getWindow().setNavigationBarColor(color);
        getWindow().getDecorView().setSystemUiVisibility(dark ? 0 :
            View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
    }
    private String type(String path) {
        if (path.endsWith(".html")) return "text/html";
        if (path.endsWith(".js")) return "application/javascript";
        if (path.endsWith(".css")) return "text/css";
        if (path.endsWith(".webmanifest")) return "application/manifest+json";
        if (path.endsWith(".svg")) return "image/svg+xml";
        if (path.endsWith(".png")) return "image/png";
        if (path.endsWith(".webp")) return "image/webp";
        if (path.endsWith(".woff")) return "font/woff";
        return "application/octet-stream";
    }
    private WebResourceResponse missing() {
        return new WebResourceResponse("text/plain","utf-8",404,"Not Found",
            Collections.emptyMap(),new ByteArrayInputStream(new byte[0]));
    }
    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        frame=new FrameLayout(this);
        edges(false);
        if (Build.VERSION.SDK_INT>=35) {
            frame.setOnApplyWindowInsetsListener((view,insets)->{
                android.graphics.Insets x=insets.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
                view.setPadding(x.left,x.top,x.right,x.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        web=new WebView(this);
        frame.addView(web,new FrameLayout.LayoutParams(-1,-1));
        setContentView(frame);
        WebSettings prefs=web.getSettings();
        prefs.setJavaScriptEnabled(true);
        prefs.setDomStorageEnabled(true);
        prefs.setAllowFileAccess(false);
        prefs.setAllowContentAccess(false);
        prefs.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        web.setWebChromeClient(new WebChromeClient() {
            @Override public void onReceivedTitle(WebView view,String title){
                boolean dark=title!=null && title.startsWith("●");
                if(dark!=night) edges(dark);
            }
        });
        web.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView view,WebResourceRequest request) {
                Uri uri=request.getUrl();
                if (!"https".equals(uri.getScheme()))return true;
                if (HOST.equals(uri.getHost()))return false;
                if (request.hasGesture()&&("www.rbi.org.in".equals(uri.getHost())||"www.pib.gov.in".equals(uri.getHost()))) {
                    try {startActivity(new Intent(Intent.ACTION_VIEW,uri));}
                    catch (android.content.ActivityNotFoundException ignored) {}
                }
                return true;
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView view,WebResourceRequest request) {
                Uri uri=request.getUrl();
                if (!HOST.equals(uri.getHost())||!"https".equals(uri.getScheme())) return missing();
                String path=uri.getPath();
                if (path==null||path.length()<2) path="/index.html";
                if(path.contains("..")||!path.matches("/[a-zA-Z0-9_./-]+"))return missing();
                try {
                    String mime=type(path);
                    String charset=mime.startsWith("text/")||mime.startsWith("application/")?"utf-8":null;
                    return new WebResourceResponse(mime,charset,getAssets().open(path.substring(1)));
                } catch(IOException e){return missing();}
            }
        });
        web.loadUrl("https://"+HOST+"/index.html");
    }
    @Override public void onBackPressed(){
        web.evaluateJavascript("Boolean(window.appBack && window.appBack())",res->{
            if(!"true".equals(res))moveTaskToBack(true);
        });
    }
    @Override protected void onPause(){web.onPause();super.onPause();}
    @Override protected void onResume(){super.onResume();web.onResume();}
    @Override protected void onDestroy(){frame.removeView(web);web.destroy();super.onDestroy();}
}

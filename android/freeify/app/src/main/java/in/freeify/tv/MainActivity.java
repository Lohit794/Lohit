package in.freeify.tv;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.ActivityInfo;
import android.content.res.Configuration;
import android.graphics.Color;
import android.media.AudioManager;
import android.net.ConnectivityManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.*;
import android.webkit.*;
import android.widget.FrameLayout;
import androidx.media3.common.*;
import androidx.media3.common.util.UnstableApi;
import androidx.media3.datasource.*;
import androidx.media3.exoplayer.*;
import androidx.media3.exoplayer.source.DefaultMediaSourceFactory;
import androidx.media3.exoplayer.trackselection.DefaultTrackSelector;
import org.json.*;
import java.io.*;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.*;

@UnstableApi
public final class MainActivity extends Activity {
    private static final String ORIGIN="https://appassets.androidplatform.net/";
    private static final String CATALOG="https://iptv-org.github.io/iptv/index.m3u";
    private final Handler main=new Handler(Looper.getMainLooper());
    private final ExecutorService loader=Executors.newSingleThreadExecutor();
    private final AtomicBoolean refreshing=new AtomicBoolean();
    private final AtomicLong bytes=new AtomicLong();
    private FrameLayout root;
    private WebView ui;
    private TextureView surface;
    private AudioManager audio;
    private ExoPlayer player;
    private DefaultTrackSelector selector;
    private File cached;
    private boolean active, full, dead, ready, playingWanted, failed;
    private String url="", mode="auto";
    private int token, error;
    private float speed=1f, aspect=16f/9, viewport=0.48f;
    private long started, bufferingSince;
    private boolean changing;
    private final TransferListener meter=new TransferListener(){
        public void onTransferInitializing(DataSource s,DataSpec d,boolean n){}
        public void onTransferStart(DataSource s,DataSpec d,boolean n){}
        public void onBytesTransferred(DataSource s,DataSpec d,boolean n,int count){if(n)bytes.addAndGet(count);}
        public void onTransferEnd(DataSource s,DataSpec d,boolean n){}
    };
    @SuppressLint({"SetJavaScriptEnabled","AddJavascriptInterface"})
    @Override public void onCreate(Bundle bundle){
        super.onCreate(bundle);
        setVolumeControlStream(AudioManager.STREAM_MUSIC);
        audio=(AudioManager)getSystemService(AUDIO_SERVICE);
        cached=new File(getFilesDir(),"channels.m3u");
        root=new FrameLayout(this);
        root.setBackgroundColor(Color.BLACK);
        surface=new TextureView(this);
        root.addView(surface,new FrameLayout.LayoutParams(1,1));
        ui=new WebView(this);
        root.addView(ui,new FrameLayout.LayoutParams(-1,-1));
        if(Build.VERSION.SDK_INT>=30) {
            getWindow().setDecorFitsSystemWindows(false);
            root.setOnApplyWindowInsetsListener((v,in)->{
                android.graphics.Insets i=in.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                root.setPadding(i.left,i.top,i.right,i.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        setContentView(root);
        ui.setBackgroundColor(Color.TRANSPARENT);
        ui.setOverScrollMode(View.OVER_SCROLL_NEVER);
        ui.addOnLayoutChangeListener((v,l,t,r,b,ol,ot,or,ob)->layoutVideo());
        WebSettings s=ui.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowContentAccess(false);
        s.setAllowFileAccess(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setTextZoom(100);
        CookieManager.getInstance().setAcceptCookie(false);
        ui.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest r){return true;}
            @Override public WebResourceResponse shouldInterceptRequest(WebView w,WebResourceRequest r){
                Uri uri=r.getUrl();
                String path=uri.getPath();
                try{
                    if(uri.toString().startsWith(ORIGIN) && path!=null && path.matches("/[A-Za-z0-9_.\\-/]+") && !path.contains("..")){
                        String file=path.substring(1);
                        String ext=file.substring(file.lastIndexOf('.')+1);
                        String type=switch(ext){
                            case "html" -> "text/html";
                            case "css" -> "text/css";
                            case "js" -> "application/javascript";
                            case "json" -> "application/json";
                            case "webp" -> "image/webp";
                            case "ttf" -> "font/ttf";
                            default -> "text/plain";
                        };
                        InputStream body=file.equals("index.m3u") && cached.isFile()?new FileInputStream(cached):getAssets().open(file);
                        return new WebResourceResponse(type,"UTF-8",body);
                    }
                    // Remote images may be requested by the directory. Never load remote frames or scripts.
                    if("https".equals(uri.getScheme()) && !r.isForMainFrame() && allowed(uri)
                        && r.getRequestHeaders().getOrDefault("Accept","").contains("image/"))return null;
                } catch(Exception ignored){}
                return new WebResourceResponse("text/plain","UTF-8",404,"Missing",null,new ByteArrayInputStream(new byte[0]));
            }
        });
        ui.addJavascriptInterface(new Bridge(),"Freeify");
        ui.loadUrl(ORIGIN+"index.html");
    }
    private static boolean allowed(Uri u){
        String h=u.getHost();
        if(h==null || u.getUserInfo()!=null || h.length()>253 || !("https".equals(u.getScheme())||"http".equals(u.getScheme())))return false;
        h=h.toLowerCase(Locale.ROOT);
        return h.matches("[a-z0-9.-]+") && h.contains(".") && !h.endsWith(".local") && !h.endsWith(".localhost")
            && !h.matches("^(0|127|10|169\\.254|192\\.168|172\\.(1[6-9]|2[0-9]|3[01]))\\..*");
    }
    private void layoutVideo(){
        if(ui.getWidth()<1 || ui.getHeight()<1)return;
        int w=ui.getWidth(),h=Math.max(1,(int)(ui.getHeight()*viewport));
        int vw=Math.min(w,Math.round(h*aspect)),vh=Math.min(h,Math.round(w/aspect));
        FrameLayout.LayoutParams p=new FrameLayout.LayoutParams(vw,vh);
        p.leftMargin=(w-vw)/2;p.topMargin=(h-vh)/2;
        surface.setLayoutParams(p);
    }
    private void immersive(boolean on){
        full=on;
        if(Build.VERSION.SDK_INT>=30){
            WindowInsetsController c=getWindow().getInsetsController();
            if(c!=null){
                c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                if(on)c.hide(WindowInsets.Type.systemBars());else c.show(WindowInsets.Type.systemBars());
            }
        }else getWindow().getDecorView().setSystemUiVisibility(on?5894:0);
        setRequestedOrientation(on?ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE:ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED);
    }
    private void emit(String name,JSONObject data){
        if(!dead)ui.evaluateJavascript("window.nativeEvent && nativeEvent("+JSONObject.quote(name)+","+data+");", null);
    }
    private void refresh(boolean manual){
        if(!refreshing.compareAndSet(false,true))return;
        loader.execute(()->{
            HttpURLConnection c=null;
            File tmp=new File(getFilesDir(),"incoming");
            boolean ok=false;
            try{
                c=(HttpURLConnection)new URL(CATALOG).openConnection();
                c.setConnectTimeout(10000);c.setReadTimeout(15000);
                if(cached.exists())c.setIfModifiedSince(cached.lastModified());
                int rc=c.getResponseCode();
                if(rc==304 && cached.exists()){cached.setLastModified(System.currentTimeMillis());ok=true;}
                else if(rc==200){
                    try(InputStream in=c.getInputStream();FileOutputStream o=new FileOutputStream(tmp)){
                        int total=0,n;byte[] buf=new byte[32768];
                        while((n=in.read(buf))!=-1){
                            if((total+=n)>16_000_000)throw new IOException();
                            o.write(buf,0,n);
                        }
                    }
                    int count=0;
                    try(BufferedReader r=new BufferedReader(new InputStreamReader(new FileInputStream(tmp),"UTF-8"))){
                        if(!r.readLine().contains("#EXTM3U"))throw new IOException();
                        String line;
                        while((line=r.readLine())!=null)if(line.startsWith("https://"))count++;
                    }
                    if(count>1000)ok=tmp.renameTo(cached);
                }
            }catch(Exception ignored){}finally{
                if(c!=null)c.disconnect();tmp.delete();refreshing.set(false);
            }
            final boolean result=ok;
            main.post(()->{try{emit("directory",new JSONObject().put("ok",result).put("manual",manual).put("time",cached.lastModified()));}catch(Exception ignored){}});
        });
    }
    private void useQuality(String q){
        mode=q;
        if(selector==null)return;
        int height=720;
        boolean low=q.equals("saver"),best=q.equals("best");
        if(best || low)height=Integer.MAX_VALUE;
        else try{height=Math.max(144,Math.min(4320,Integer.parseInt(q)));}catch(Exception ignored){}
        selector.setParameters(selector.buildUponParameters().clearViewportSizeConstraints()
            .setMaxVideoSize(Integer.MAX_VALUE,height)
            .setExceedVideoConstraintsIfNecessary(true)
            .setForceLowestBitrate(low).setForceHighestSupportedBitrate(best));
    }
    private void initPlayer(){
        if(player!=null)return;
        DefaultHttpDataSource.Factory http=new DefaultHttpDataSource.Factory()
            .setConnectTimeoutMs(7500).setReadTimeoutMs(10000).setUserAgent("freeify/1.0 Android")
            .setAllowCrossProtocolRedirects(false).setTransferListener(meter);
        selector=new DefaultTrackSelector(this);
        DefaultLoadControl load=new DefaultLoadControl.Builder().setBufferDurationsMs(12500,35000,1400,3200).setPrioritizeTimeOverSizeThresholds(true).build();
        player=new ExoPlayer.Builder(this).setLoadControl(load).setTrackSelector(selector).setUsePlatformDiagnostics(false)
            .setMediaSourceFactory(new DefaultMediaSourceFactory(http)).build();
        player.setAudioAttributes(AudioAttributes.DEFAULT,true);
        player.setHandleAudioBecomingNoisy(true);
        player.setVideoTextureView(surface);
        player.addListener(new Player.Listener(){
            public void onVideoSizeChanged(VideoSize s){
                if(s.width>0 && s.height>0){aspect=s.width*s.pixelWidthHeightRatio/s.height;layoutVideo();}
            }
            public void onPlayerError(PlaybackException e){
                if(e.errorCode==PlaybackException.ERROR_CODE_BEHIND_LIVE_WINDOW){
                    player.seekToDefaultPosition();player.prepare();return;
                }
                fail(e.errorCode);
            }
            public void onPlaybackStateChanged(int state){
                if(state==Player.STATE_READY)ready=true;
                bufferingSince=state==Player.STATE_BUFFERING?android.os.SystemClock.elapsedRealtime():0;
                if(state==Player.STATE_ENDED)fail(0);
                report();
            }
            public void onIsPlayingChanged(boolean now){report();}
            public void onTracksChanged(Tracks tracks){report();}
            public void onRenderedFirstFrame(){ready=true;report();}
        });
    }
    private void fail(int code){
        if(failed || player==null)return;
        failed=true;error=code;player.stop();report();
    }
    private final Runnable tick=new Runnable(){
        @Override public void run(){
            if(player==null || dead || failed)return;
            long now=android.os.SystemClock.elapsedRealtime();
            if(player.getPlayWhenReady() && ((!ready && now-started>22000) ||
                (bufferingSince!=0 && now-bufferingSince>30000))){fail(1003);return;}
            report();main.postDelayed(this,1200);
        }
    };
    private void report(){
        if(changing || player==null || url.isEmpty() || dead)return;
        try{
            int state=player.getPlaybackState();
            String status=failed?"error":!player.getPlayWhenReady()?"paused":state==Player.STATE_READY?"playing":"loading";
            surface.setKeepScreenOn(!failed && player.getPlayWhenReady());
            Format f=player.getVideoFormat();
            TreeSet<Integer> heights=new TreeSet<>();
            for(Tracks.Group group:player.getCurrentTracks().getGroups())if(group.getType()==C.TRACK_TYPE_VIDEO)
                for(int n=0;n<group.length;n++){
                    int h=group.getTrackFormat(n).height;
                    if(group.isTrackSupported(n)&&h>0)heights.add(h);
                }
            emit("state",new JSONObject().put("token",token).put("status",status).put("code",error)
                .put("height",f==null?0:Math.max(f.height,0)).put("heights",new JSONArray(heights))
                .put("bytes",bytes.get()).put("speed",player.getPlaybackParameters().speed)
                .put("live",player.isCurrentMediaItemLive()).put("offset",Math.max(0,player.getCurrentLiveOffset()))
                .put("buffer",player.getTotalBufferedDuration()));
        }catch(Exception ignored){}
    }
    private void open(){
        if(!active || url.isEmpty())return;
        initPlayer();main.removeCallbacks(tick);
        changing=true;
        player.stop();player.clearMediaItems();
        changing=false;bufferingSince=0;
        error=0;failed=ready=false;started=android.os.SystemClock.elapsedRealtime();
        Uri u=Uri.parse(url);
        if(!allowed(u)){fail(2004);return;}
        String path=String.valueOf(u.getPath()).toLowerCase(Locale.ROOT);
        MediaItem.Builder b=new MediaItem.Builder().setUri(u);
        if(path.endsWith(".mpd"))b.setMimeType(MimeTypes.APPLICATION_MPD);
        else if(!path.matches(".*\\.(mp4|ts|m4v|webm|flv|aac|mp3|mkv|ogg)$"))b.setMimeType(MimeTypes.APPLICATION_M3U8);
        try{
            useQuality(mode);
            player.setMediaItem(b.build());player.setPlaybackSpeed(speed);
            player.setPlayWhenReady(playingWanted);player.prepare();main.post(tick);
        }catch(Exception e){fail(4001);}
    }
    private void release(){
        main.removeCallbacks(tick);surface.setKeepScreenOn(false);
        if(player!=null){player.release();player=null;selector=null;}
    }
    private void brightness(float b){
        WindowManager.LayoutParams p=getWindow().getAttributes();
        p.screenBrightness=b<0?-1:Math.max(.03f,Math.min(1,b));getWindow().setAttributes(p);
    }
    public final class Bridge {
        @JavascriptInterface public int volume(){return Math.round(100f*audio.getStreamVolume(3)/Math.max(1,audio.getStreamMaxVolume(3)));}
        @JavascriptInterface public int light(){
            try{return Math.min(100,android.provider.Settings.System.getInt(getContentResolver(),"screen_brightness")*100/255);}catch(Exception ex){return 50;}
        }
        @JavascriptInterface public long updated(){return cached.lastModified();}
        @JavascriptInterface public void act(String json){
            if(json==null || json.length()>12000)return;
            main.post(()->{
                if(dead)return;
                try{
                    JSONObject data=new JSONObject(json);
                    String op=data.getString("op"),v=data.optString("value");
                    switch(op){
                        case "refresh":
                            boolean manual=data.optBoolean("manual");
                            if(manual || (System.currentTimeMillis()-cached.lastModified()>86400000L
                                && !((ConnectivityManager)getSystemService(CONNECTIVITY_SERVICE)).isActiveNetworkMetered()))refresh(manual);
                            break;
                        case "tune":
                            token=data.getInt("token");url=data.getString("url");mode=data.getString("quality");
                            speed=1;playingWanted=true;
                            if(!data.optBoolean("fallback"))bytes.set(0);
                            open();break;
                        case "close":
                            url="";playingWanted=false;release();brightness(-1);if(full||getRequestedOrientation()!=ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED)immersive(false);break;
                        case "toggle":
                            if(player!=null){playingWanted=!player.getPlayWhenReady();player.setPlayWhenReady(playingWanted);report();}break;
                        case "live":
                            speed=1;playingWanted=true;
                            if(player!=null){player.setPlaybackSpeed(1);player.seekToDefaultPosition();player.play();}break;
                        case "quality":useQuality(v);break;
                        case "speed":
                            speed=Math.max(.5f,Math.min(2f,(float)data.getDouble("value")));
                            if(player!=null)player.setPlaybackSpeed(speed);break;
                        case "light":brightness((float)data.getDouble("value")/100);break;
                        case "volume":audio.setStreamVolume(3,Math.round(audio.getStreamMaxVolume(3)*data.getInt("value")/100f),0);break;
                        case "full":immersive(data.getBoolean("value"));break;
                        case "portrait":setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_SENSOR_PORTRAIT);break;
                        case "size":viewport=Math.max(.1f,Math.min(1f,(float)data.getDouble("value")));layoutVideo();break;
                        case "exit":finish();break;
                        case "project":startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse("https://github.com/iptv-org/iptv")));break;
                    }
                }catch(Exception ignored){}
            });
        }
    }
    @Override protected void onResume(){
        super.onResume();active=true;
        if(player==null && !url.isEmpty() && !failed)open();
        if(full)immersive(true);
        ui.onResume();
        emit("resume",new JSONObject());
    }
    @Override protected void onStop(){
        active=false;if(player!=null)playingWanted=player.getPlayWhenReady();
        release();ui.onPause();super.onStop();
    }
    @Override protected void onDestroy(){
        dead=true;release();loader.shutdownNow();root.removeView(ui);ui.destroy();super.onDestroy();
    }
    @Override public void onBackPressed(){ui.evaluateJavascript("window.goBack ? goBack() : Freeify.act('{\\\"op\\\":\\\"exit\\\"}')",null);}
    @Override public boolean onKeyDown(int k,KeyEvent e){
        if(!url.isEmpty() && (k==KeyEvent.KEYCODE_CHANNEL_DOWN||k==KeyEvent.KEYCODE_CHANNEL_UP)){
            ui.evaluateJavascript(k==KeyEvent.KEYCODE_CHANNEL_UP?"zap(1)":"zap(-1)",null);return true;
        }
        return super.onKeyDown(k,e);
    }
}

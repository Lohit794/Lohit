package in.lohit.illustratedword;

import android.app.Activity;
import android.graphics.Color;
import android.media.AudioAttributes;
import android.os.*;
import android.speech.tts.*;
import android.view.*;
import android.webkit.*;
import android.widget.FrameLayout;
import java.io.*;
import java.util.*;
import org.json.JSONObject;

/** Local Android reading with an isolated, on-demand audio engine for missing language packs. */
final class Voice {
    final Activity host;
    final NeuralReader neural;
    final FrameLayout root;
    final Handler main=new Handler(Looper.getMainLooper());
    private final Handler timer=new Handler(Looper.getMainLooper());
    private TextToSpeech tts;
    private WebView fallback;
    private boolean ready,closed,nativeReady,usingFallback;
    private int sequence;
    private String line;
    private boolean te;
    private float speed;
    private Runnable success,failed;
    Voice(Activity a, FrameLayout r){host=a; root=r;neural=new NeuralReader(a.getAssets());}
    void prepare(){
        try{
            tts=new TextToSpeech(host,status->main.post(()->{
                if(!closed&&tts!=null&&status==TextToSpeech.SUCCESS){
                    tts.setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build());
                    tts.setOnUtteranceProgressListener(new UtteranceProgressListener(){
                        public void onStart(String key){}
                        public void onDone(String key){complete(key,true);}
                        public void onError(String key){complete(key,false);}
                        void complete(String key,boolean ok){
                            main.post(()->{if(key.equals(String.valueOf(sequence))&&!usingFallback){if(ok)done(true);else backup();}});
                        }
                    });
                    nativeReady=true;
                }
            }));
        }catch(Exception e){nativeReady=false;}
    }
    void speak(String text, boolean telugu,float rate,Runnable end,Runnable error){
        stop(); line=text;te=telugu;speed=rate;success=end;failed=error;
        final int id=sequence;
        if(te){
            neural.speak(text,rate,()->{if(id==sequence)done(true);},()->{if(id==sequence)device(text,id);});
            return;
        }
        device(text,id);
    }
    private void device(String text,int id){
        timer.postDelayed(()->{if(id==sequence&&success!=null){if(!usingFallback)backup();else done(false);}},Math.max(22000,10000+text.length()*190));
        if(nativeReady)try{
            Locale target=te?new Locale("te","IN"):Locale.US;
            android.speech.tts.Voice chosen=null;
            if(tts.isLanguageAvailable(target)>=0){
                Set<android.speech.tts.Voice> voices=tts.getVoices();
                if(voices!=null)for(android.speech.tts.Voice v:voices){
                    if(v.isNetworkConnectionRequired()||!target.getLanguage().equals(v.getLocale().getLanguage()))continue;
                    if(v.getFeatures()!=null&&v.getFeatures().contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED))continue;
                    if(chosen==null||target.equals(v.getLocale())&&!target.equals(chosen.getLocale())||
                        v.getLocale().equals(chosen.getLocale())&&v.getQuality()>chosen.getQuality())chosen=v;
                }
            }
            if(chosen!=null&&tts.setVoice(chosen)==TextToSpeech.SUCCESS){
                tts.setSpeechRate(speed);
                if(tts.speak(text,TextToSpeech.QUEUE_FLUSH,null,""+sequence)==TextToSpeech.SUCCESS)return;
            }
        }catch(Exception e){nativeReady=false;}
        backup();
    }
    private void done(boolean ok){
        Runnable cb=ok?success:failed;
        stop();
        if(cb!=null&&!closed)cb.run();
    }
    private static final String ORIGIN="https://appassets.androidplatform.net";
    private static final Set<String> FILES=new HashSet<>(Arrays.asList("engine.html","speak.js","reader.js","ESpeak.js","index.js","en-us.json","mespeak_config.json"));
    final class Events{
        @JavascriptInterface public void finish(int id,boolean ok){main.post(()->{if(!closed&&usingFallback&&id==sequence)done(ok);});}
    }
    private void backup(){
        if(usedUp())return;
        if(te){done(false);return;}
        usingFallback=true;
        timer.removeCallbacksAndMessages(null);
        if(nativeReady)try{tts.stop();}catch(Exception ignore){}
        int id=sequence;
        timer.postDelayed(()->{if(id==sequence&&usingFallback)done(false);},Math.max(21500,13000+line.length()*170));
        try{
            if(fallback==null){
                fallback=new WebView(host);
                fallback.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS);
                fallback.setFocusable(false);
                fallback.setBackgroundColor(Color.TRANSPARENT);
                WebSettings s=fallback.getSettings();
                s.setAllowFileAccess(false);s.setAllowContentAccess(false);s.setJavaScriptEnabled(true);
                s.setMediaPlaybackRequiresUserGesture(false);
                s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
                fallback.addJavascriptInterface(new Events(),"Narration");
                fallback.setWebViewClient(new WebViewClient(){
                    @Override public boolean shouldOverrideUrlLoading(WebView view,WebResourceRequest request){return true;}
                    @Override public WebResourceResponse shouldInterceptRequest(WebView view,WebResourceRequest req){
                        String uri=req.getUrl().toString();
                        if(uri.startsWith(ORIGIN+"/voice/") && "GET".equals(req.getMethod())){
                            String file=uri.substring((ORIGIN+"/voice/").length());
                            if(FILES.contains(file))try{
                                String mime=file.endsWith("html")?"text/html":file.endsWith(".wasm")?"application/wasm":file.endsWith(".json")?"application/json":"application/javascript";
                                return new WebResourceResponse(mime,file.endsWith(".wasm")?null:"UTF-8",host.getAssets().open("voice/"+file));
                            }catch(IOException ignored){}
                        }
                        return new WebResourceResponse("text/plain","UTF-8",403,"Blocked",Collections.emptyMap(),new ByteArrayInputStream(new byte[0]));
                    }
                    @Override public void onPageFinished(WebView w,String url){
                        if(!closed&&w==fallback&&url.equals(ORIGIN+"/voice/engine.html")){ready=true;dispatch();}
                    }
                    @Override public boolean onRenderProcessGone(WebView w,RenderProcessGoneDetail detail){
                        if(fallback==w){root.removeView(w);w.destroy();fallback=null;ready=false;if(usingFallback)done(false);}
                        return true;
                    }
                });
                root.addView(fallback,0,new FrameLayout.LayoutParams(1,1));
                fallback.loadUrl(ORIGIN+"/voice/engine.html");
            }else if(ready)dispatch();
        }catch(Throwable e){done(false);}
    }
    boolean usedUp(){return closed||success==null;}
    void dispatch(){
        if(usedUp()||!usingFallback||!ready)return;
        fallback.evaluateJavascript("readLine("+sequence+",'"+(te?"te":"en")+"',"+speed+","+JSONObject.quote(line)+")",null);
    }
    void stop(){
        sequence++;neural.stop();
        timer.removeCallbacksAndMessages(null);
        if(success!=null){
            if(usingFallback&&ready&&fallback!=null)fallback.evaluateJavascript("stopLine()",null);
            else if(nativeReady)try{tts.stop();}catch(Exception ignored){}
        }
        success=null;failed=null;usingFallback=false;
    }
    void release(){
        closed=true;stop();neural.release();
        if(tts!=null)tts.shutdown();
        if(fallback!=null){root.removeView(fallback);fallback.destroy();fallback=null;}
    }
}

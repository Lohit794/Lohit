package app.lohit.ai;
import android.app.*;
import android.content.*;
import android.graphics.*;
import android.net.Uri;
import android.os.*;
import android.view.*;
import android.widget.*;
import android.webkit.*;
import android.text.InputType;
import android.speech.RecognizerIntent;
import android.speech.tts.TextToSpeech;
import android.security.keystore.*;
import android.provider.*;
import android.util.Base64;
import java.util.*;
import java.net.*;
import java.util.concurrent.*;
import java.io.*;
import java.security.*;
import javax.crypto.*;
import javax.crypto.spec.GCMParameterSpec;
import org.json.*;
import static app.lohit.ai.Agnes.obj;

public class Main extends Activity {
 WebView view;
 SharedPreferences prefs;
 TextToSpeech speech;
 boolean ready;
 String dictation;
 volatile boolean dead,downloading,cancel;
 volatile Engine engine;
 File small,big;
 ExecutorService worker=Executors.newSingleThreadExecutor(),pool=Executors.newFixedThreadPool(4);
 final String origin="https://appassets.androidplatform.net/";
 @Override protected void onCreate(Bundle b){
  super.onCreate(b);
  prefs=getSharedPreferences("vault",MODE_PRIVATE);
  small=new File(getNoBackupFilesDir(),"base.gguf");big=new File(getNoBackupFilesDir(),"upgrade.gguf");
  FrameLayout root=new FrameLayout(this);root.setBackgroundColor(0xff0b0c12);
  if(Build.VERSION.SDK_INT>=30){
   getWindow().setDecorFitsSystemWindows(false);
   root.setOnApplyWindowInsetsListener((v,w)->{
    Insets i=w.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
    v.setPadding(i.left,i.top,i.right,i.bottom);return WindowInsets.CONSUMED;
   });
  }
  view=new WebView(this);view.setBackgroundColor(0xff0b0c12);view.setOverScrollMode(View.OVER_SCROLL_NEVER);
  WebSettings s=view.getSettings();s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);
  s.setAllowContentAccess(false);s.setAllowFileAccess(false);s.setTextZoom(100);
  s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
  view.setWebViewClient(new WebViewClient(){
   public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r){
    String path=r.getUrl().toString();
    if(path.startsWith(origin)){
     String name=path.substring(origin.length());
     if(name.matches("(index\\.html|app\\.js|router\\.js|style\\.css|Manrope\\.woff2)")){
      String type=name.endsWith("js")?"application/javascript":name.endsWith("woff2")?"font/woff2":name.endsWith("css")?"text/css":"text/html";
      try{return new WebResourceResponse(type,"UTF-8",getAssets().open(name));}catch(Exception ignored){}
     }
    }
    return new WebResourceResponse("text/plain","UTF-8",404,"Missing",Collections.emptyMap(),new ByteArrayInputStream(new byte[0]));
   }
   public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){return true;}
   public void onPageFinished(WebView v,String url){status();}
  });
  view.addJavascriptInterface(new Bridge(),"Lohit");root.addView(view,new FrameLayout.LayoutParams(-1,-1));setContentView(root);
  view.loadUrl(origin+"index.html");
  speech=new TextToSpeech(getApplicationContext(),i->ready=i==TextToSpeech.SUCCESS);
 }
 void send(String id,JSONObject value){
  String js="window.receive&&window.receive("+obj("id",id,"v",value).toString().replace("\u2028","\\u2028").replace("\u2029","\\u2029")+")";
  runOnUiThread(()->{if(!dead)view.evaluateJavascript(js,null);});
 }
 void status(){send("state",obj("key",prefs.contains("data"),"big",big.length()==1107409472L,"loading",downloading,"small",small.length()==396705472L));}
 void toast(String s){runOnUiThread(()->{if(!dead)Toast.makeText(this,s,Toast.LENGTH_LONG).show();});}
 synchronized SecretKey key()throws Exception{
  KeyStore ks=KeyStore.getInstance("AndroidKeyStore");ks.load(null);
  if(ks.containsAlias("agnes"))return (SecretKey)ks.getKey("agnes",null);
  KeyGenerator kg=KeyGenerator.getInstance("AES","AndroidKeyStore");
  kg.init(new KeyGenParameterSpec.Builder("agnes",KeyProperties.PURPOSE_ENCRYPT|KeyProperties.PURPOSE_DECRYPT).setBlockModes("GCM").setEncryptionPaddings("NoPadding").build());
  return kg.generateKey();
 }
 synchronized String token()throws Exception{
  if(!prefs.contains("data"))return "";
  Cipher c=Cipher.getInstance("AES/GCM/NoPadding");
  c.init(Cipher.DECRYPT_MODE,key(),new GCMParameterSpec(128,Base64.decode(prefs.getString("iv",""),0)));
  return new String(c.doFinal(Base64.decode(prefs.getString("data",""),0)),"UTF-8");
 }
 void dialog(){
  EditText field=new EditText(this);field.setHint("Paste Agnes API key");field.setSingleLine();
  field.setInputType(InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_VARIATION_PASSWORD|InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS);
  field.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS);
  AlertDialog d=new AlertDialog.Builder(this).setTitle("Agnes API key").setMessage("Encrypted on your phone. Only Agnes receives this key. It will be checked on first use.").setView(field).setNegativeButton("Cancel",null).setPositiveButton("Save",(a,w)->{
   String val=field.getText().toString().trim();field.getText().clear();
   if(!val.matches("[!-~]{6,2048}")){toast("Enter the complete API key.");return;}
   pool.execute(()->{try{
    Cipher c=Cipher.getInstance("AES/GCM/NoPadding");c.init(Cipher.ENCRYPT_MODE,key());
    if(!prefs.edit().putString("iv",Base64.encodeToString(c.getIV(),2)).putString("data",Base64.encodeToString(c.doFinal(val.getBytes("UTF-8")),2)).commit())throw new IOException();
    status();toast("Key saved.");
   }catch(Exception e){toast("Could not save the key in Android Keystore.");}});
  }).create();
  d.getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);d.show();
 }
 File model(boolean upgrade,String id)throws Exception{
  long length=upgrade?1107409472L:396705472L;
  File dest=upgrade?big:small;
  if(dest.length()==length)return dest;
  if(upgrade&&!id.equals("install"))throw new IOException();
  File tmp=new File(dest+".part");tmp.delete();
  if(dest.getParentFile().getUsableSpace()<length+67108864L)throw new IllegalArgumentException("Free some phone storage and try again.");
  String hash=upgrade?"b139949c5bd74937ad8ed8c8cf3d9ffb1e99c866c823204dc42c0d91fa181897":"ac2d97712095a558e31573f62f466a3f9d93990898b0ec79d7c974c1780d524a";
  MessageDigest digest=MessageDigest.getInstance("SHA-256");
  URLConnection link=null;
  if(upgrade){
   link=new URL("https://huggingface.co/unsloth/Qwen3-1.7B-GGUF/resolve/d7f544eead698dbd1f15126ef60b45a1e1933222/Qwen3-1.7B-Q4_K_M.gguf").openConnection();
   link.setConnectTimeout(25000);link.setReadTimeout(60000);
  }
  try{
   try(InputStream in=upgrade?link.getInputStream():getAssets().open("model.gguf");FileOutputStream out=new FileOutputStream(tmp)){
    int n,prev=-1;long count=0;byte[] buf=new byte[262144];
    while((n=in.read(buf))!=-1){
     if(dead||(upgrade&&cancel))throw new IllegalArgumentException("Cancelled.");
     count+=n;if(count>length)throw new IOException();
     digest.update(buf,0,n);out.write(buf,0,n);
     int pct=(int)(100*count/length);if(pct>prev){send(id,obj("percent",pct));prev=pct;}
    }
    out.getFD().sync();StringBuilder actual=new StringBuilder();
    for(byte x:digest.digest())actual.append(String.format(Locale.US,"%02x",x&255));
    if(count!=length||!hash.equals(actual.toString()))throw new IOException();
   }
   if(!tmp.renameTo(dest))throw new IOException();return dest;
  }finally{tmp.delete();}
 }
 void chat(String id,JSONObject d,Engine e)throws Exception{
  String file=model(d.optBoolean("big"),id).getAbsolutePath();status();
  if(e.stopped)return;
  send(id,obj("partial",""));
  JSONArray a=d.getJSONArray("messages");String prompt="";
  for(int i=a.length()-1;i>=0&&i>=a.length()-6;i--){
   JSONObject m=a.getJSONObject(i);String turn=Engine.turn(m.getString("role"),m.getString("content"));
   if(!prompt.isEmpty()&&prompt.length()+turn.length()>1750)break;prompt=turn+prompt;
  }
  String sys=Engine.turn("system","You are Lohit AI. Answer clearly in the user's language. Keep answers short."+d.optString("notes",""));
  int rc=e.chat(file,sys+prompt);
  if(rc==-2&&a.length()>1)rc=e.chat(file,sys+Engine.turn("user",a.getJSONObject(a.length()-1).getString("content")));
  if(rc==-2)throw new IllegalArgumentException("This is too long for the local model. Try a shorter message.");
  if(rc<0)throw new IOException();
  send(id,obj("text",e.value(),"cut",rc==2));
 }
 interface Job{void run()throws Exception;}
 void safe(String id,Job job){
  try{job.run();}
  catch(IllegalArgumentException e){send(id,obj("error",e.getMessage()));}
  catch(Exception|LinkageError e){send(id,obj("error","Could not finish. Check storage for offline tasks or your connection and account for online tasks."));}
 }
 public final class Bridge{
  @JavascriptInterface public void post(String op,String raw){
   if(dead||raw.length()>180000)return;
   try{JSONObject d=new JSONObject(raw);String id=d.optString("id");runOnUiThread(()->{if(!dead)safe(id,()->action(op,id,d));});}catch(Exception ignored){}
  }
 }
 void action(String op,String id,JSONObject d)throws Exception{
  String text=d.optString("text");String lang="te-IN".equals(d.optString("lang"))?"te-IN":"en-IN";
  switch(op){
   case "state":status();return;
   case "key":dialog();return;
   case "clearKey":prefs.edit().clear().apply();status();return;
   case "install":
    if(downloading)return;downloading=true;cancel=false;status();
    pool.execute(()->{try{safe("install",()->{model(true,"install");toast("Qwen3 1.7B is ready.");});}finally{downloading=false;status();}});return;
   case "cancel":cancel=true;return;
   case "uninstall":if(!downloading)big.delete();status();return;
   case "local":
    Engine e=new Engine(s->send(id,obj("partial",s)));engine=e;
    worker.execute(()->safe(id,()->chat(id,d,e)));return;
   case "stop":if(engine!=null)engine.stopped=true;return;
   case "video":case "image":case "cloud":case "poll":
    pool.execute(()->safe(id,()->send(id,Agnes.call(token(),op,d))));return;
   case "save":
    pool.execute(()->safe(id,()->{Exports.save(this,d.getJSONArray("urls"),d.optBoolean("image"));send(id,obj("saved",true));}));return;
   case "read":
    if(!ready||speech==null){toast("Check your Android text-to-speech service.");return;}
    if(speech.isSpeaking()){speech.stop();return;}
    if(speech.setLanguage(Locale.forLanguageTag(lang))<0){toast("Install this voice in Android speech settings.");return;}
    speech.speak(text.substring(0,Math.min(text.length(),TextToSpeech.getMaxSpeechInputLength())),TextToSpeech.QUEUE_FLUSH,null,"reply");return;
   case "mic":
    dictation=id;
    try{startActivityForResult(new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL,RecognizerIntent.LANGUAGE_MODEL_FREE_FORM).putExtra(RecognizerIntent.EXTRA_LANGUAGE,lang).putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE,true),42);}
    catch(Exception x){toast("Enable Android speech recognition or use keyboard dictation.");}return;
   case "copy":((ClipboardManager)getSystemService(CLIPBOARD_SERVICE)).setPrimaryClip(ClipData.newPlainText("Lohit AI",text));toast("Copied");return;
   case "device":
    startActivity(new Intent(text.equals("wifi")?Settings.ACTION_WIFI_SETTINGS:text.equals("bluetooth")?Settings.ACTION_BLUETOOTH_SETTINGS:text.equals("camera")?MediaStore.INTENT_ACTION_STILL_IMAGE_CAMERA:Settings.ACTION_SETTINGS));return;
   case "open":startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse(Agnes.secure(text))).addCategory(Intent.CATEGORY_BROWSABLE));return;
  }
 }
 @Override protected void onActivityResult(int req,int code,Intent data){
  super.onActivityResult(req,code,data);
  if(req==42&&code==RESULT_OK&&data!=null){ArrayList<String> r=data.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);if(r!=null&&!r.isEmpty())send(dictation,obj("dictated",r.get(0)));}
 }
 @Override public void onBackPressed(){view.evaluateJavascript("window.goBack&&window.goBack()",s->{if(!"true".equals(s))moveTaskToBack(true);});}
 @Override protected void onPause(){super.onPause();if(speech!=null)speech.stop();}
 @Override protected void onDestroy(){dead=true;if(engine!=null)engine.stopped=true;pool.shutdownNow();worker.shutdownNow();if(speech!=null)speech.shutdown();view.removeJavascriptInterface("Lohit");view.destroy();super.onDestroy();}
}

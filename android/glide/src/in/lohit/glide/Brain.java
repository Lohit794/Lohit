package in.lohit.glide;

import android.content.*;
import android.os.*;
import android.net.Uri;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.concurrent.Executors;
import java.util.concurrent.ExecutorService;

final class Brain {
    static final String URL="https://huggingface.co/unsloth/Qwen3-0.6B-GGUF/resolve/main/Qwen3-0.6B-Q4_K_M.gguf";
    private static final String HASH="ac2d97712095a558e31573f62f466a3f9d93990898b0ec79d7c974c1780d524a";
    private static final long SIZE=396705472L;
    static final ExecutorService jobs=Executors.newSingleThreadExecutor();
    private static final Handler ui=new Handler(Looper.getMainLooper());
    private static native byte[] infer(String path,byte[] prompt,int choices,int serial);
    private static native void cancel(int serial);
    private static native void release();
    private static volatile boolean ready;
    private static volatile int serial;
    private static volatile Boolean bundled;
    static volatile boolean importing;
    interface Result { void result(boolean ok,String message); }
    private static File file(Context c){ return new File(c.getNoBackupFilesDir(),"qwen-small.gguf"); }
    static boolean installed(Context c){return file(c).length()==SIZE;}
    static boolean bundled(Context c) {
        if(bundled==null) {
            try{bundled=java.util.Arrays.asList(c.getAssets().list("")).contains("qwen.gguf");}
            catch(Exception ignored){bundled=false;}
        }
        return bundled;
    }
    static boolean available(Context c){return installed(c)||bundled(c);}
    private static void install(Context c,Uri uri,int ticket) throws Exception {
        File dest=file(c),tmp=new File(c.getNoBackupFilesDir(),"verified.tmp");
        if(dest.getParentFile().getUsableSpace()<SIZE+16777216L) throw new IOException("Free at least 420 MB of storage and try again.");
        MessageDigest md=MessageDigest.getInstance("SHA-256");
        try {
            try(InputStream input=uri==null?c.getAssets().open("qwen.gguf"):c.getContentResolver().openInputStream(uri);
                    FileOutputStream output=new FileOutputStream(tmp)){
                if(input==null)throw new IOException();
                byte[] b=new byte[262144];
                int n;
                long total=0;
                while((n=input.read(b))!=-1){
                    if(ticket>=0 && ticket!=serial)throw new InterruptedIOException();
                    if((total+=n)>SIZE)throw new IOException();
                    output.write(b,0,n);
                    md.update(b,0,n);
                }
                if(total!=SIZE)throw new IOException();
            }
            StringBuilder hash=new StringBuilder();
            for(byte b:md.digest()) hash.append(String.format(java.util.Locale.ROOT,"%02x",b&255));
            if(!HASH.equals(hash.toString())||!tmp.renameTo(dest))throw new IOException();
        } finally {tmp.delete();}
    }
    static void loadFile(Context context,Uri uri,Result result){
        Context c=context.getApplicationContext();
        if(importing)return;
        importing=true;
        jobs.execute(()->{
            boolean ok=false;
            try {install(c,uri,-1);ok=true;}catch(Exception ignored){}
            boolean success=ok;
            importing=false;
            ui.post(()->result.result(success,success?"Local AI is ready.":"Import failed. Use the original 397 MB file and leave 420 MB free."));
        });
    }
    static void stop(){
        int previous=serial++;
        if(ready)cancel(previous);
        ui.removeCallbacks(cool);
    }
    private static final Runnable cool=()->jobs.execute(()->{if(ready)release();});
    static void close(){stop();cool.run();}
    static void run(Context context,String goal,String text,int choices,Result callback) {
        Context c=context.getApplicationContext();
        stop();
        int ticket=serial;
        String prompt=Command.prompt(goal,text,choices>0);
        jobs.execute(()->{
            if(ticket!=serial)return;
            String answer;
            boolean ok=false;
            try {
                if(!installed(c))install(c,null,ticket);
                if(ticket!=serial)return;
                if(!ready){System.loadLibrary("glide");ready=true;}
                if(ticket!=serial)return;
                byte[] result=infer(file(c).getAbsolutePath(),prompt.getBytes(StandardCharsets.UTF_8),choices,ticket);
                answer=result==null?"":new String(result,StandardCharsets.UTF_8).trim();
                if(answer.isEmpty())answer="No reply. Try a shorter question or use a direct command.";
                else if("INPUT_LIMIT".equals(answer))answer="Too much text. Try a shorter question or a simpler screen.";
                else ok=true;
            } catch(IOException e){answer="Could not prepare AI. Make sure 420 MB is free.";}
            catch(Exception|LinkageError e){answer="AI is unavailable on this phone. Direct commands still work.";}
            final String value=answer;
            final boolean success=ok;
            ui.post(()->{
                if(ticket==serial){ui.postDelayed(cool,60000);callback.result(success,value);}
            });
        });
    }
}

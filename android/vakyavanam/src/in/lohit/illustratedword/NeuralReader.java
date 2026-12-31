package in.lohit.illustratedword;
import android.content.res.*;
import android.media.*;
import android.os.*;
import java.io.*;
import java.nio.*;
import java.nio.channels.FileChannel;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;

/** Streams local speech with at most two phrases of buffered audio. */
final class NeuralReader {
    private final AssetManager assets;
    private final Handler ui=new Handler(Looper.getMainLooper());
    private final ExecutorService synth=Executors.newSingleThreadExecutor(),play=Executors.newSingleThreadExecutor();
    private final AtomicInteger ticket=new AtomicInteger();
    private final Object lock=new Object();
    private TeluguSynth model;
    private volatile boolean closed;
    private AudioTrack track;
    boolean male;
    NeuralReader(AssetManager a){assets=a;}
    private ByteBuffer mapping(String name)throws Exception{
        try(AssetFileDescriptor fd=assets.openFd("telugu/onnx/"+name+".onnx");
            FileInputStream in=fd.createInputStream()){
            return in.getChannel().map(FileChannel.MapMode.READ_ONLY,fd.getStartOffset(),fd.getLength());
        }
    }
    private boolean stale(int id){return closed||ticket.get()!=id;}
    void speak(String words,float rate,Runnable ok,Runnable fail){
        stop();int id=ticket.get();
        if(closed)return;
        boolean man=male;
        ArrayBlockingQueue<short[]> queue=new ArrayBlockingQueue<>(2);
        synth.execute(()->{
            try{
                if(stale(id))return;
                if(model==null)model=new TeluguSynth(this::mapping);
                for(String text:TeluguSynth.phrases(words)){
                    if(stale(id))return;
                    short[] pcm=model.render(text,man,rate,()->stale(id));
                    while(!stale(id)&&!queue.offer(pcm,120,TimeUnit.MILLISECONDS)){}
                }
                while(!stale(id)&&!queue.offer(new short[0],120,TimeUnit.MILLISECONDS)){}
            }catch(Throwable problem){report(id,fail);}
        });
        play.execute(()->stream(id,queue,ok,fail));
    }
    private void report(int id,Runnable result){
        ui.post(()->{if(!stale(id)){stop();result.run();}});
    }
    private void stream(int id,ArrayBlockingQueue<short[]> queue,Runnable ok,Runnable fail){
        if(stale(id))return;
        AudioTrack out=null;
        try{
            int min=AudioTrack.getMinBufferSize(24000,AudioFormat.CHANNEL_OUT_MONO,AudioFormat.ENCODING_PCM_16BIT);
            out=new AudioTrack.Builder().setAudioAttributes(new AudioAttributes.Builder().setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).setUsage(AudioAttributes.USAGE_MEDIA).build())
               .setAudioFormat(new AudioFormat.Builder().setSampleRate(24000).setChannelMask(AudioFormat.CHANNEL_OUT_MONO).setEncoding(AudioFormat.ENCODING_PCM_16BIT).build())
               .setBufferSizeInBytes(Math.max(16384,min*2)).setTransferMode(AudioTrack.MODE_STREAM).build();
            synchronized(lock){if(stale(id))return;track=out;}
            int written=0;long start=SystemClock.uptimeMillis();
            while(!stale(id)){
                short[] part=queue.poll(110,TimeUnit.MILLISECONDS);
                if(part==null){if(SystemClock.uptimeMillis()-start>47000)throw new IOException("Speech timed out");continue;}
                if(part.length==0)break;
                if(written==0)out.play();
                else written+=write(out,new short[3500],id);
                written+=write(out,part,id);
                start=SystemClock.uptimeMillis();
            }
            if(stale(id))return;
            if(written==0)throw new IOException("No speech");
            long deadline=SystemClock.uptimeMillis()+4500;
            while(!stale(id)&&out.getPlaybackHeadPosition()<written&&SystemClock.uptimeMillis()<deadline)Thread.sleep(18);
            report(id,ok);
        }catch(Throwable problem){if(!stale(id))report(id,fail);}
        finally{
            synchronized(lock){
                if(out==track)track=null;
                if(out!=null){try{out.stop();}catch(Exception ignored){}out.release();}
            }
        }
    }
    private int write(AudioTrack dst,short[] block,int id)throws Exception{
        int at=0;
        while(at<block.length&&!stale(id)){
            int size=dst.write(block,at,Math.min(3072,block.length-at),AudioTrack.WRITE_NON_BLOCKING);
            if(size<0)throw new IOException("Audio device unavailable");
            if(size==0)Thread.sleep(12);else at+=size;
        }
        return at;
    }
    void stop(){
        ticket.incrementAndGet();
        synchronized(lock){if(track!=null)try{track.pause();track.flush();}catch(Exception ignored){}}
    }
    void release(){
        closed=true;stop();ui.removeCallbacksAndMessages(null);
        synth.execute(()->{if(model!=null)model.close();model=null;});
        synth.shutdown();play.shutdown();
    }
}

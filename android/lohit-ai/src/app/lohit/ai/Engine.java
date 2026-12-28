package app.lohit.ai;
import java.nio.charset.StandardCharsets;
import java.io.ByteArrayOutputStream;
public class Engine {
 static {System.loadLibrary("lohit");}
 public interface Sink{void send(String text);}
 public volatile boolean stopped=false;
 private long last;
 private final ByteArrayOutputStream data=new ByteArrayOutputStream();
 final Sink sink;
 public Engine(Sink s){sink=s;}
 public String value(){return new String(data.toByteArray(),StandardCharsets.UTF_8).trim();}
 private void emit(byte[] bytes){
  data.write(bytes,0,bytes.length);long now=System.nanoTime();
  if(now-last>75000000){String s=value();if(!s.endsWith("\uFFFD")){sink.send(s);last=now;}}
 }
 private native int run(String name,byte[] input);
 public static String turn(String role,String s){return "<|im_start|>"+role+"\n"+s.replace("<|","< |")+"<|im_end|>\n";}
 public int chat(String path,String prompt){
  return run(path,(prompt+"<|im_start|>assistant\n<think>\n\n</think>\n\n").getBytes(StandardCharsets.UTF_8));
 }
}

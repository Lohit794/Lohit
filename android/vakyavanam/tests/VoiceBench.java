package in.lohit.illustratedword;
import java.nio.*;
import java.nio.channels.*;
import java.io.*;
public class VoiceBench{
    public static void main(String[] args)throws Exception{
        try(TeluguSynth voice=new TeluguSynth(name->{
            try(FileInputStream in=new FileInputStream("assets/telugu/onnx/"+name+".onnx")){
                return in.getChannel().map(FileChannel.MapMode.READ_ONLY,0,in.getChannel().size());
            }
        })){
            for(int i=0;i<args.length;i++){
                int samples=0;
                try(FileOutputStream file=new FileOutputStream("out/sample-"+i+".pcm")){
                    for(String phrase:TeluguSynth.phrases(args[i])){
                        short[] pcm=voice.render(phrase,i%2==1,.965f,()->false);
                        ByteBuffer bb=ByteBuffer.allocate(2*pcm.length).order(ByteOrder.LITTLE_ENDIAN);
                        bb.asShortBuffer().put(pcm);file.write(bb.array());samples+=pcm.length;
                    }
                }
                if(samples<2800)throw new AssertionError();
                System.out.println(i+" generated "+(samples/24)+" ms of speech");
            }
        }
    }
}

package in.lohit.illustratedword;
import ai.onnxruntime.*;
import java.nio.*;
import java.io.*;
import java.text.Normalizer;
import java.util.*;
import java.util.concurrent.CancellationException;

/** Telugu acoustic model and Vocos decoder. Weights and licenses are under assets/telugu. */
final class TeluguSynth implements AutoCloseable {
    static final int FFT=1024,HOP=256;
    static final String ABC=" !\"',.?।ఁంఃఅఆఇఈఉఊఋఎఏఐఒఓఔకఖగఘఙచఛజఝఞటఠడఢణతథదధనపఫబభమయరఱలళవశషసహాిీుూృౄెేైొోౌ్ౖౙౠ";
    private final OrtEnvironment env;
    private final OrtSession text,flow,sound;
    interface Blobs { ByteBuffer open(String name)throws Exception; }
    interface Check { boolean cancelled(); }
    static void check(Check c){if(c.cancelled())throw new CancellationException();}
    static String normal(String line){
        String input=Normalizer.normalize(line,Normalizer.Form.NFC);
        StringBuilder out=new StringBuilder();
        for(int i=0;i<input.length();i++){
            char ch=input.charAt(i);
            if(";:—–()-".indexOf(ch)>=0)ch=',';
            if(Character.isWhitespace(ch))ch=' ';
            if(ch==34||ch==39)continue;
            if(ABC.indexOf(ch)>=0)out.append(ch);
        }
        return out.toString().trim().replaceAll(" +"," ").replaceAll("\\s+([,?.!])","$1")
                  .replaceAll(",+",",").replaceAll("^,+|,+$","").trim();
    }
    static ArrayList<String> phrases(String source){
        String s=normal(source);
        ArrayList<String> parts=new ArrayList<>();
        while(!s.isEmpty()){
            int len=s.length(),cut=Math.min(104,len),space=0,comma=0;
            for(int i=0;i<cut;i++){
                char c=s.charAt(i);
                if(i>10&&"?!।.".indexOf(c)>=0){cut=i+1;break;}
                if(i>=38&&c==',')comma=i+1;
                if(c==' ')space=i+1;
            }
            if(cut<len&&cut==104&&"!?.।".indexOf(s.charAt(cut-1))<0)
                cut=comma>0?comma:(space>0?space:cut);
            String z=s.substring(0,cut).trim();
            if(z.length()>0)parts.add(z);
            s=s.substring(cut).trim();
        }
        return parts;
    }
    TeluguSynth(Blobs db)throws Exception{
        env=OrtEnvironment.getEnvironment();
        env.setTelemetry(false);
        OrtSession a=null,b=null,c=null;
        try(OrtSession.SessionOptions o=new OrtSession.SessionOptions()){
            o.setInterOpNumThreads(1);o.setIntraOpNumThreads(3);
            o.addConfigEntry("session.intra_op.allow_spinning","0");
            o.setCPUArenaAllocator(false);o.setMemoryPatternOptimization(false);
            o.setOptimizationLevel(OrtSession.SessionOptions.OptLevel.ALL_OPT);
            a=env.createSession(db.open("text_encoder"),o);
            b=env.createSession(db.open("flow_decoder"),o);
            c=env.createSession(db.open("vocoder"),o);
        }catch(Exception|Error x){
            for(OrtSession t:new OrtSession[]{a,b,c})if(t!=null)try{t.close();}catch(Exception ignored){}
            throw x;
        }
        text=a;flow=b;sound=c;
    }
    static float[] result(OrtSession.Result r,int i){
        FloatBuffer f=((OnnxTensor)r.get(i)).getFloatBuffer();
        float[] data=new float[f.remaining()];f.get(data);return data;
    }
    private OnnxTensor tensor(float[] a,long...shape)throws OrtException{
        return OnnxTensor.createTensor(env,FloatBuffer.wrap(a),shape);
    }
    private OnnxTensor num(long a)throws OrtException{return OnnxTensor.createTensor(env,LongBuffer.wrap(new long[]{a}),new long[]{1});}
    short[] render(String input,boolean male,float speed,Check abort)throws Exception{
        check(abort);
        String phrase=normal(input);
        if(phrase.length()==0||phrase.length()>150)throw new IOException("Unsupported text length");
        long[] ids=new long[phrase.length()*2+1];
        for(int i=0;i<phrase.length();i++)ids[i*2+1]=ABC.indexOf(phrase.charAt(i))+2;
        int tokens=ids.length;
        float[] original,durations,conditions;
        Map<String,OnnxTensor> m=new HashMap<>();
        try(OnnxTensor values=OnnxTensor.createTensor(env,LongBuffer.wrap(ids),new long[]{1,tokens});
            OnnxTensor lengths=num(tokens);OnnxTensor lang=num(6);
            OnnxTensor voice=num(male?13:12);OnnxTensor style=num(0)){
            m.put("tokens",values);m.put("token_lengths",lengths);m.put("language",lang);
            m.put("speaker",voice);m.put("style",style);
            try(OrtSession.Result r=text.run(m)){
                original=result(r,0);durations=result(r,1);conditions=result(r,2);
            }
        }
        check(abort);
        double cum=0,scale=(male?1.0022:.9942)/Math.max(.73f,Math.min(speed,1.28f));
        for(int i=0;i<tokens;i++){
            cum+=Math.ceil(Math.exp(durations[i]))*scale;
            durations[i]=(float)cum;
        }
        int n=(int)cum,frames=n+(n&1);
        if(n<2||n>1700)throw new IOException("Duration outside model range");
        float[] mask=new float[frames],mu=new float[100*frames],x=new float[mu.length];
        Random random=new Random(42L+phrase.hashCode());
        int tok=0;
        for(int k=0;k<n;k++){
            while(tok<tokens-1&&durations[tok]<=k)tok++;
            mask[k]=1f;
            for(int j=0;j<100;j++)mu[j*frames+k]=original[j*tokens+tok];
        }
        for(int j=0;j<x.length;j++)x[j]=(float)random.nextGaussian()*.667f;
        m.clear();
        try(OnnxTensor maskT=tensor(mask,1,1,frames);OnnxTensor muT=tensor(mu,1,100,frames);
            OnnxTensor cond=tensor(conditions,1,conditions.length)){
            m.put("mask",maskT);m.put("mu",muT);m.put("cond",cond);
            for(int s=0;s<4;s++){
                check(abort);
                try(OnnxTensor xt=tensor(x,1,100,frames);OnnxTensor t=tensor(new float[]{s*.25f},1)){
                    m.put("x",xt);m.put("t",t);
                    try(OrtSession.Result r=flow.run(m)){
                        FloatBuffer v=((OnnxTensor)r.get(0)).getFloatBuffer();
                        for(int j=0;j<x.length;j++)x[j]+=v.get()*.25f;
                    }
                }
            }
        }
        check(abort);
        float[] mel=new float[100*n];
        for(int i=0;i<100;i++)for(int j=0;j<n;j++)mel[i*n+j]=x[i*frames+j]*2.3824616f-2.4259861f;
        float[] re,im;
        try(OnnxTensor melT=tensor(mel,1,100,n);OrtSession.Result r=sound.run(Collections.singletonMap("mel",melT))){
            re=result(r,0);im=result(r,1);
        }
        check(abort);
        return decode(re,im,abort);
    }
    private static final double[] cos=new double[FFT],sin=new double[FFT],window=new double[FFT];
    private static final int[] reverse=new int[FFT];
    static{
        for(int i=0;i<FFT;i++){
            reverse[i]=Integer.reverse(i)>>>22;
            cos[i]=Math.cos(2*Math.PI*i/FFT);sin[i]=Math.sin(2*Math.PI*i/FFT);
            window[i]=.5-.5*cos[i];
        }
    }
    // Inverse real STFT with a periodic Hann window and centered overlap-add.
    static short[] decode(float[] real,float[] imaginary,Check abort)throws Exception{
        int width=real.length/(FFT/2+1),length=(width+3)*HOP;
        double[] acc=new double[length],weight=new double[length];
        double[] r=new double[FFT],im=new double[FFT];
        for(int f=0;f<width;f++){
            if((f&31)==0)check(abort);
            for(int i=0;i<FFT;i++){
                int k=(i<=FFT/2?i:FFT-i)*width+f;
                r[reverse[i]]=real[k];im[reverse[i]]=i<=FFT/2?imaginary[k]:-imaginary[k];
            }
            for(int stride=1;stride<FFT;stride*=2){
                int step=FFT/(stride*2);
                for(int base=0;base<FFT;base+=stride*2){
                    for(int j=0,t=0;j<stride;j++,t+=step){
                        int a=base+j,b=a+stride;
                        double x=cos[t]*r[b]-sin[t]*im[b],y=sin[t]*r[b]+cos[t]*im[b];
                        r[b]=r[a]-x;im[b]=im[a]-y;r[a]+=x;im[a]+=y;
                    }
                }
            }
            for(int i=0;i<FFT;i++){
                int k=f*HOP+i;
                acc[k]+=r[i]*window[i]/FFT;weight[k]+=window[i]*window[i];
            }
        }
        double peak=0,energy=0;
        for(int i=FFT/2;i<length-FFT/2;i++){
            double v=(acc[i]/=weight[i]);peak=Math.max(peak,Math.abs(v));energy+=v*v;
        }
        if(!(peak>.003)||!Double.isFinite(peak))throw new IOException("No synthesized audio");
        short[] out=new short[length-FFT];
        double gain=Math.min(.89/peak,.108/Math.sqrt(energy/out.length))*32767;
        for(int j=0;j<out.length;j++)out[j]=(short)Math.round(acc[j+FFT/2]*gain*Math.min(1,Math.min(j,out.length-j)/95.));
        return out;
    }
    public void close(){for(OrtSession s:new OrtSession[]{text,flow,sound})try{s.close();}catch(Exception ignored){}}
}

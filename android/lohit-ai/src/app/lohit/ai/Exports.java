package app.lohit.ai;
import android.media.*;
import android.content.*;
import android.net.Uri;
import android.provider.MediaStore;
import org.json.*;
import java.io.*;
import java.net.*;
import javax.net.ssl.HttpsURLConnection;
import java.nio.ByteBuffer;
import java.util.*;

class Exports {
 static void fetch(String s,File dest)throws Exception{
  URL url=new URL(Agnes.secure(s));
  for(int r=0;r<5;r++){
   Agnes.secure(url.toString());
   for(InetAddress a:InetAddress.getAllByName(url.getHost()))if(a.isAnyLocalAddress()||a.isLoopbackAddress()||a.isLinkLocalAddress()||a.isSiteLocalAddress()||a.isMulticastAddress()||(a.getAddress().length==16&&(a.getAddress()[0]&254)==252))throw new IOException();
   HttpsURLConnection c=(HttpsURLConnection)url.openConnection();c.setInstanceFollowRedirects(false);c.setConnectTimeout(15000);c.setReadTimeout(60000);
   try{
    int code=c.getResponseCode();
    if(code>=300&&code<400){url=new URL(url,c.getHeaderField("Location"));continue;}
    if(code!=200)throw new IllegalArgumentException("Link unavailable or expired.");
    try(InputStream in=c.getInputStream();OutputStream out=new FileOutputStream(dest)){
     byte[] b=new byte[65536];long total=0;int n;
     while((n=in.read(b))!=-1){if((total+=n)>200000000L)throw new IOException();out.write(b,0,n);}
    }return;
   }finally{c.disconnect();}
  }throw new IOException();
 }
 static int track(MediaExtractor e,String type){
  for(int i=0;i<e.getTrackCount();i++)if(e.getTrackFormat(i).getString("mime").startsWith(type+"/"))return i;return -1;
 }
 static boolean match(MediaFormat a,MediaFormat b){
  if(a==null||b==null)return a==b;
  if(!a.getString("mime").equals(b.getString("mime")))return false;
  for(String n:new String[]{"width","height","rotation-degrees","channel-count","sample-rate"})if(a.getInteger(n,0)!=b.getInteger(n,0))return false;
  for(String n:new String[]{"csd-0","csd-1","csd-2"})if(!Objects.equals(a.getByteBuffer(n),b.getByteBuffer(n)))return false;
  return true;
 }
 static void join(List<File> files,File out)throws Exception{
  MediaMuxer mux=new MediaMuxer(out.getPath(),MediaMuxer.OutputFormat.MUXER_OUTPUT_MPEG_4);
  long offset=0;MediaFormat[] fmt=new MediaFormat[2];int[] mapping=new int[2];
  ByteBuffer buffer=ByteBuffer.allocateDirect(8*1024*1024);
  MediaCodec.BufferInfo info=new MediaCodec.BufferInfo();
  try{
   for(int i=0;i<files.size();i++){
    MediaExtractor e=new MediaExtractor();
    try{
     e.setDataSource(files.get(i).getPath());
     int[] tracks={track(e,"video"),track(e,"audio")};if(tracks[0]<0)throw new IOException();
     long duration=0;
     for(int t=0;t<2;t++){
      MediaFormat f=tracks[t]<0?null:e.getTrackFormat(tracks[t]);
      if(i==0){fmt[t]=f;if(f!=null)mapping[t]=mux.addTrack(f);}
      else if(!match(fmt[t],f))throw new IllegalArgumentException("Media formats differ. Save each clip individually.");
      if(f!=null){e.selectTrack(tracks[t]);if(f.containsKey("durationUs"))duration=Math.max(duration,f.getLong("durationUs"));}
     }
     if(i==0){mux.setOrientationHint(fmt[0].getInteger("rotation-degrees",0));mux.start();}
     long start=Math.max(0,e.getSampleTime());
     while(e.getSampleTrackIndex()>=0){
      int t=e.getSampleTrackIndex()==tracks[0]?0:1;long pts=Math.max(0,e.getSampleTime()-start);
      buffer.clear();int n=e.readSampleData(buffer,0);if(n<0)break;
      info.set(0,n,offset+pts,(e.getSampleFlags()&MediaExtractor.SAMPLE_FLAG_SYNC)!=0?MediaCodec.BUFFER_FLAG_KEY_FRAME:0);
      mux.writeSampleData(mapping[t],buffer,info);duration=Math.max(duration,pts+1);
      if(!e.advance())break;
     }
     if(duration==0)throw new IOException();offset+=duration;
    }finally{e.release();}
   }mux.stop();
  }finally{mux.release();}
 }
 static void save(Context ctx,JSONArray links,boolean image)throws Exception{
  if(links.length()<1||links.length()>5)throw new IOException();
  List<File> temp=new ArrayList<>();
  try{
   for(int i=0;i<links.length();i++){
    File f=File.createTempFile("lohit",".tmp",ctx.getCacheDir());temp.add(f);fetch(links.getString(i),f);
   }
   File src=temp.get(0);
   if(temp.size()>1){src=File.createTempFile("joined",".mp4",ctx.getCacheDir());try{join(temp,src);}finally{temp.add(src);}}
   String mime="video/mp4",ext=".mp4";
   if(image){
    android.graphics.BitmapFactory.Options opts=new android.graphics.BitmapFactory.Options();opts.inJustDecodeBounds=true;
    android.graphics.BitmapFactory.decodeFile(src.getPath(),opts);mime=opts.outMimeType;
    if("image/jpeg".equals(mime))ext=".jpg";else if("image/png".equals(mime))ext=".png";else if("image/webp".equals(mime))ext=".webp";else throw new IOException();
   }else{
    MediaExtractor check=new MediaExtractor();try{check.setDataSource(src.getPath());if(track(check,"video")<0)throw new IOException();}finally{check.release();}
   }
   ContentResolver cr=ctx.getContentResolver();ContentValues v=new ContentValues();
   v.put("_display_name","Lohit-"+System.currentTimeMillis()+ext);v.put("mime_type",mime);
   v.put("relative_path",(image?"Pictures":"Movies")+"/Lohit AI");v.put("is_pending",1);
   Uri dst=cr.insert(image?MediaStore.Images.Media.EXTERNAL_CONTENT_URI:MediaStore.Video.Media.EXTERNAL_CONTENT_URI,v);
   if(dst==null)throw new IOException();
   try{
    try(InputStream in=new FileInputStream(src);OutputStream out=cr.openOutputStream(dst)){
     byte[] b=new byte[65536];int n;while((n=in.read(b))!=-1)out.write(b,0,n);
    }
    v.clear();v.put("is_pending",0);if(cr.update(dst,v,null,null)==0)throw new IOException();
   }catch(Exception e){cr.delete(dst,null,null);throw e;}
  }finally{for(File f:temp)f.delete();}
 }
}

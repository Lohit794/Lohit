package in.lohit.illustratedword;

import android.content.res.AssetManager;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.util.LruCache;
import org.json.*;
import java.io.*;
import java.util.*;

final class Bible {
    final AssetManager assets;
    final JSONArray books, names, discoveries, films, topics;
    final LruCache<String,JSONObject> lastChapters = new LruCache<>(10);
    final LruCache<String,Bitmap> bitmaps = new LruCache<String,Bitmap>(16000){
        protected int sizeOf(String name,Bitmap b){return Math.max(1,b.getByteCount()/1024);}
    };
    Bible(AssetManager a){
        assets=a;
        books=array("books"); names=array("books-te");
        discoveries=array("genesis-te"); films=array("stories"); topics=array("topics");
    }
    String read(String name){
        try(InputStream in=assets.open(name); ByteArrayOutputStream buf=new ByteArrayOutputStream()){
            byte[] chunk=new byte[8192]; int n;
            while((n=in.read(chunk))!=-1)buf.write(chunk,0,n);
            return buf.toString("UTF-8");
        }catch(Exception e){throw new IllegalStateException(name,e);}
    }
    JSONArray array(String name){
        try{return new JSONArray(read("catalog/"+name+".json"));}
        catch(Exception e){throw new IllegalStateException(name,e);}
    }
    String name(int b,boolean te){return te?names.optString(b):books.optJSONObject(b).optString("name");}
    String code(int b){return books.optJSONObject(b).optString("code");}
    int count(int b){return books.optJSONObject(b).optInt("count");}
    int bound(int n,int lo,int hi){return Math.max(lo,Math.min(n,hi));}
    JSONObject data(int b,int n){
        String p="text/"+code(b)+"/"+n+".json";
        JSONObject result=lastChapters.get(p);
        if(result==null){
            try{result=new JSONObject(read(p));}catch(Exception e){throw new IllegalStateException(p,e);}
            lastChapters.put(p,result);
        }
        return result;
    }
    int[] adjacent(int b,int ch,int step){
        int next=ch+step;
        if(next<1){if(b==0)return null; b--;next=count(b);}
        else if(next>count(b)){if(b>=books.length()-1)return null;b++;next=1;}
        return new int[]{b,next};
    }
    Bitmap image(String path){return image(path,0);}
    Bitmap image(String path,int width){
        if(path.startsWith("/"))path=path.substring(1);
        String key=width>0?path+"#"+width:path;
        Bitmap bmp=bitmaps.get(key);
        if(bmp==null){
            BitmapFactory.Options options=new BitmapFactory.Options();
            if(width>0){
                options.inJustDecodeBounds=true;
                try(InputStream stream=assets.open(path)){BitmapFactory.decodeStream(stream,null,options);}
                catch(IOException e){throw new IllegalStateException(path,e);}
                options.inJustDecodeBounds=false;options.inSampleSize=1;
                while(Math.min(options.outWidth,options.outHeight)/options.inSampleSize>=width*2)options.inSampleSize*=2;
            }
            try(InputStream in=assets.open(path)){bmp=BitmapFactory.decodeStream(in,null,options);}
            catch(IOException e){throw new IllegalStateException(path,e);}
            if(bmp==null)throw new IllegalStateException(path);
            bitmaps.put(key,bmp);
        }
        return bmp;
    }
    int episode(int ch){return nearby(0,ch);}
    int nearby(int b,int n){
        int best=-1,diff=Integer.MAX_VALUE;
        for(int i=0;i<films.length();i++){
            JSONObject f=films.optJSONObject(i);
            if(f.optInt("book")!=b)continue;
            int delta=Math.max(0,Math.max(n-f.optInt("end"),f.optInt("chapter")-n));
            if(delta<diff){diff=delta;best=i;}
        }
        return best;
    }
    String title(int index,boolean te){return films.optJSONObject(index).optString(te?"te":"en");}
    String lines(int i,int j,boolean te){
        return films.optJSONObject(i).optJSONArray("frames").optJSONArray(j).optString(te?1:2);
    }
    String ref(int i,boolean te){
        JSONObject f=films.optJSONObject(i);
        int n=f.optInt("chapter"),end=f.optInt("end");
        return name(f.optInt("book"),te)+" "+n+(end>n?"–"+end:"");
    }
    int length(int i){
        JSONObject film=films.optJSONObject(i);return film.optInt("ms")*film.optJSONArray("frames").length();
    }
    int next(int i){
        int current=films.optJSONObject(i).optInt("book"),ch=films.optJSONObject(i).optInt("chapter");
        int best=-1,rank=Integer.MAX_VALUE;
        for(int k=0;k<films.length();k++){
            JSONObject f=films.optJSONObject(k);
            int b=f.optInt("book"),n=f.optInt("chapter");
            if(!(b>current||b==current&&n>ch))continue;
            int candidate=b*200+n;
            if(candidate<rank){rank=candidate;best=k;}
        }
        return best<0?0:best;
    }
    static final class Chapter{
        final int b,n;
        final boolean te;
        final JSONArray verses,spots,translated;
        final JSONObject art;
        final String name,title,heading;
        Chapter(Bible db,int book,int num,boolean lang){
            b=book;n=num;te=lang;
            JSONObject d=db.data(b,n);
            verses=d.optJSONArray(te?"telugu":"verses");
            art=d.optJSONObject("art");
            spots=art.optJSONArray("spots");
            JSONObject local=b==0?db.discoveries.optJSONObject(n-1):null;
            translated=local==null?null:local.optJSONArray("spots");
            name=db.name(b,te)+" "+num;
            heading=te?"":d.optString("heading");
            title=b==0?(te?local.optString("title"):art.optString("title")):
                (te?(b<39?"పాత నిబంధన":"కొత్త నిబంధన"):(b<39?"Old Testament":"New Testament"));
        }
        int at(int verse){
            for(int i=0;i<len();i++)if(number(i)>=verse)return i;
            return len()-1;
        }
        int len(){return verses.length();}
        int number(int i){return verses.optJSONArray(i).optInt(0);}
        String words(int i){return verses.optJSONArray(i).optString(1);}
        String spot(int i,int field){
            if(te && translated!=null && translated.optJSONArray(i)!=null)return translated.optJSONArray(i).optString(field);
            return spots.optJSONArray(i).optString(2+field);
        }
        String key(int i){return b+"/"+n+"/"+number(i);}
        ArrayList<Integer> pages(int limit){
            ArrayList<Integer> starts=new ArrayList<>();
            int used=0,first=0; starts.add(0);
            for(int i=0;i<len();i++){
                int size=words(i).length()+6;
                if(used>0 && (size+used>limit||i-first>=3)){first=i;starts.add(i);used=0;}
                used+=size;
            }
            starts.add(len());return starts;
        }
    }
}

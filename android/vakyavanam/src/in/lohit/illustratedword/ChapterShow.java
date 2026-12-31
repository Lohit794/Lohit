package in.lohit.illustratedword;
import android.content.res.*;
import android.graphics.*;
import android.graphics.drawable.*;
import android.media.*;
import android.os.*;
import android.view.*;
import android.widget.*;
import org.json.*;
import static in.lohit.illustratedword.StoryUI.*;

/** A spoken, illustrated presentation of every verse. Only nearby scenes are held in memory. */
final class ChapterShow {
    final ReaderActivity a;
    final FrameLayout root;
    Bible.Chapter book;
    final Bible db;
    final Handler h=new Handler(Looper.getMainLooper());
    final JSONObject film;
    final JSONObject topic;
    final JSONArray refs;
    int verse;
    String title(){return topic==null?book.name:topic.optString(a.te?"te":"en");}
    int count(){return refs==null?book.len():refs.length();}
    void selectVerse(){
        if(refs==null){verse=pos;return;}
        JSONArray slot=refs.optJSONArray(pos);
        int b=slot.optInt(0),n=slot.optInt(1);
        if(book==null||book.b!=b||book.n!=n)book=new Bible.Chapter(db,b,n,a.te);
        verse=book.at(slot.optInt(2));
    }
    ChapterShow(ReaderActivity activity,FrameLayout overlay,JSONObject theme){
        a=activity;root=overlay;db=a.db;topic=theme;film=null;refs=topic.optJSONArray("refs");
        pos=0;selectVerse();muted=a.prefs.getBoolean("mutedMusic",false);
    }
    FrameLayout scene;
    ImageView play,vol,first,last;
    TextView words,ref;
    ScrollView body;
    SeekBar bar;
    MediaPlayer music;
    boolean prepared,active,ended,muted,closed;
    int pos,token,sceneNo=-1;
    String t(String te,String en){return a.t(te,en);}
    ChapterShow(ReaderActivity activity,FrameLayout overlay,Bible.Chapter ch,int at){
        a=activity;root=overlay;db=a.db;book=ch;pos=at;verse=pos;topic=null;refs=null;
        JSONObject nearest=db.films.optJSONObject(db.nearby(ch.b,ch.n));
        film=(ch.n>=nearest.optInt("chapter")&&ch.n<=nearest.optInt("end"))?nearest:null;
        muted=a.prefs.getBoolean("mutedMusic",false);
    }
    void start(){active=true;layout();music();narrate();}
    void layout(){
        if(closed)return;
        root.removeAllViews();sceneNo=-1;root.setBackgroundColor(PINE);
        scene=a.attach(root,new FrameLayout(a),FILL,FILL,Gravity.CENTER,0,0,0,0);
        scene.setOnClickListener(v->toggle());
        View shade=a.attach(root,new View(a),FILL,FILL,Gravity.CENTER,0,0,0,0);
        shade.setBackground(new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM,new int[]{0xbe001f19,0x15001a17,0x120c2e20,0xb5001919,0xf506231f}));
        LinearLayout panel=a.col();
        a.attach(root,panel,FILL,FILL,Gravity.CENTER,0,0,0,0);
        panel.setPadding(a.safeL+a.dp(14),a.safeT+a.dp(6),a.safeR+a.dp(14),a.safeB+a.dp(10));
        LinearLayout head=a.add(panel,a.row(),FILL,47);
        a.add(head,a.circle("left",t("కథలు","Films"),42,23,WHITE,0x720d281d,a::videos),42,42);
        a.gap(head,8);TextView title=a.add(head,a.label(title(),18,WHITE,a.titleFont()),0,FILL,1);
        a.limit(title,2);title.setShadowLayer(4,1,1,Color.BLACK);
        vol=a.add(head,a.circle("volume",t("సంగీతం","Music"),42,20,WHITE,0x720d281d,()->{
            muted=!muted;a.prefs.edit().putBoolean("mutedMusic",muted).apply();sync();
        }),42,42);
        a.gap(head,6);a.add(head,a.circle("close",t("మూసివేయి","Close"),42,20,WHITE,0x720d281d,a::closePanel),42,42);
        a.add(panel,new Space(a),FILL,0,1);
        LinearLayout card=a.add(panel,a.col(),FILL,Math.min(Math.max(185,(int)(a.H*.42)),Math.min(398,a.H-78)));
        a.bg(card,0xe114322d,26);a.pad(card,17,12,17,7);
        LinearLayout row=a.add(card,a.row(),FILL,35);
        ref=a.add(row,a.label("",14,HONEY,a.heavy()),0,FILL,1);a.limit(ref,2);
        ref.setAutoSizeTextTypeUniformWithConfiguration(10,14,1,android.util.TypedValue.COMPLEX_UNIT_SP);
        a.add(row,a.circle("read",t("చదవండి","Read verse"),38,19,WHITE,CLEAR,()->a.jump(book.b,book.n,book.number(verse),true)),38,35);
        a.gap(card,5);body=a.add(card,new ScrollView(a),FILL,0,1);
        words=a.label("",a.H<470?17:Math.min(25,a.sizes[a.fontScale]+3),WHITE,a.body());
        words.setLineSpacing(a.dp(a.te?7:4),1.06f);
        body.addView(words,new FrameLayout.LayoutParams(FILL,WRAP));
        bar=a.add(card,new SeekBar(a),FILL,34);bar.setMax(count()-1);
        bar.setContentDescription(t("వచనం","Verse"));bar.setProgressTintList(ColorStateList.valueOf(HONEY));bar.setThumbTintList(ColorStateList.valueOf(HONEY));
        bar.setProgressBackgroundTintList(ColorStateList.valueOf(0x505affcc));a.pad(bar,8,1,8,1);
        bar.setOnSeekBarChangeListener(new SeekBar.OnSeekBarChangeListener(){
            public void onStartTrackingTouch(SeekBar b){quiet();}
            public void onProgressChanged(SeekBar b,int v,boolean u){if(u){pos=v;ended=false;show();}}
            public void onStopTrackingTouch(SeekBar b){if(active)narrate();}
        });
        LinearLayout transport=a.add(card,a.row(),FILL,50);transport.setGravity(Gravity.CENTER);
        first=a.add(transport,a.circle("backward",t("ముందరి వచనం","Previous verse"),45,22,WHITE,CLEAR,()->move(-1)),45,45);
        a.gap(transport,24);play=a.add(transport,a.circle("pause",t("ఆపండి","Pause"),48,22,PINE,HONEY,this::toggle),48,48);
        a.gap(transport,24);last=a.add(transport,a.circle("forward",t("తర్వాతి వచనం","Next verse"),45,22,WHITE,CLEAR,()->move(1)),45,45);
        show();
    }
    void quiet(){token++;h.removeCallbacksAndMessages(null);a.voice.stop();}
    void toggle(){
        if(active){pause();return;}
        if(ended){pos=0;ended=false;}
        active=true;narrate();
    }
    void pause(){if(closed)return;active=false;quiet();sync();}
    void move(int direction){
        if(closed)return;
        quiet();pos=db.bound(pos+direction,0,count()-1);ended=false;
        if(active)narrate();else show();
    }
    void show(){
        selectVerse();
        int frame=refs==null?pos/2:pos;
        if(frame!=sceneNo){
            sceneNo=frame;
            String path=book.art.optString("image_url");
            if(topic!=null){
                if(pos==0)path=topic.optString("poster");
                else if(scene.getChildCount()>0){
                    View previous=scene.getChildAt(scene.getChildCount()-1);
                    if(path.equals(previous.getTag()))path=topic.optString("poster");
                    if(path.equals(previous.getTag()))path="art/"+(51+(pos+book.b)%5)+".webp";
                }
            }else if(film!=null){
                JSONArray frames=film.optJSONArray("frames");
                int k=Math.min(frames.length()-1,(int)((long)pos*frames.length()/book.len()));
                if(book.b!=0||book.n==1)path=frames.optJSONArray(k).optString(0);
            }else if(frame%3!=0){
                String[] landscapes={"covers/ECC.webp","covers/ZEC.webp","covers/MAL.webp","stories/o16.webp","covers/HOS.webp","covers/2TH.webp","covers/ZEP.webp","art/53.webp","art/52.webp","covers/JAS.webp"};
                path=landscapes[(book.b*13+book.n*11+frame)%landscapes.length];
            }
            ImageView image=a.picture(path);image.setTag(path);
            if(scene.getChildCount()>1)scene.removeViewAt(0);
            a.attach(scene,image,FILL,FILL,Gravity.CENTER,0,0,0,0);
            if(a.motion){
                if(scene.getChildCount()>1){image.setAlpha(0f);}
                image.setScaleX(1.015f);image.setScaleY(1.015f);
                image.animate().alpha(1f).setDuration(550).withEndAction(()->{
                    if(!closed&&image.getParent()==scene)image.animate().scaleX(1.17f).scaleY(1.17f).translationX(a.dp(frame%2==0?8:-8)).setDuration(23500).start();
                }).start();
            }
        }
        words.setText(book.words(verse));body.scrollTo(0,0);
        ref.setText(topic==null?t("వచనం ","Verse ")+book.number(verse)+" / "+book.number(book.len()-1):
            book.name+":"+book.number(verse)+"   ·   "+(pos+1)+"/"+count());
        bar.setProgress(pos);first.setEnabled(pos>0);last.setEnabled(pos+1<count());
        first.setAlpha(first.isEnabled()?1:.34f);last.setAlpha(last.isEnabled()?1:.34f);sync();
    }
    void narrate(){
        if(closed||!active)return;
        int id=++token;show();
        a.voice.speak(book.words(verse),a.te,a.rates[a.rate],()->{
            if(closed||id!=token||!active)return;
            if(pos+1==count()){ended=true;active=false;sync();return;}
            h.postDelayed(()->{if(id==token&&active&&!closed){pos++;narrate();}},180);
        },()->{if(!closed&&id==token){pause();a.speechError();}});
    }
    void sync(){
        if(closed)return;
        root.setKeepScreenOn(active);a.imageIcon(vol,muted?"mute":"volume",WHITE);
        a.imageIcon(play,active?"pause":ended?"replay":"play",PINE);
        play.setContentDescription(active?t("ఆపండి","Pause"):t("వినండి","Play"));
        if(prepared&&music!=null){
            try{
                if(!muted&&active&&!a.paused){if(!music.isPlaying())music.start();}
                else if(music.isPlaying())music.pause();
            }catch(IllegalStateException ignored){}
        }
    }
    void music(){
        MediaPlayer p=new MediaPlayer();music=p;
        try(AssetFileDescriptor file=a.getAssets().openFd("music/forest.m4a")){
            p.setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_MUSIC).build());
            p.setDataSource(file.getFileDescriptor(),file.getStartOffset(),file.getLength());
            p.setLooping(true);p.setVolume(.076f,.076f);
            p.setOnPreparedListener(m->{if(!closed&&music==m){prepared=true;sync();}});
            p.setOnErrorListener((m,w,x)->{if(m==music){music=null;prepared=false;m.release();}return true;});
            p.prepareAsync();
        }catch(Exception e){p.release();music=null;}
    }
    void release(){
        closed=true;quiet();root.setKeepScreenOn(false);
        if(music!=null){music.release();music=null;}
    }
}

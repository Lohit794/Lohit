package in.lohit.illustratedword;

import android.content.res.AssetFileDescriptor;
import android.content.res.ColorStateList;
import android.graphics.*;
import android.media.*;
import android.os.*;
import android.view.*;
import android.widget.*;
import java.util.*;
import org.json.*;
import static in.lohit.illustratedword.StoryUI.*;

/** The video surface and audio are local. The player never opens a URL. */
final class Cinema implements TextureView.SurfaceTextureListener {
    final ReaderActivity a;
    final FrameLayout overlay;
    final Handler h=new Handler(Looper.getMainLooper());
    final Bible db;
    FrameLayout screen;
    LinearLayout box,trim,playerButtons;
    ImageView poster,play,vol,full;
    TextView time,caption,heading;
    LinearLayout talkButton;
    SeekBar position;
    TextureView texture;
    MediaPlayer media,music;
    boolean musicReady;
    TextView subtitle;
    int ms,scenes;
    Surface surface;
    int which,videoW=1280,videoH=720,last=-1,savedMs,duration=30000,token;
    boolean active,ready,ended,muted,fullscreen,windowedWide,voiceOn,spoken,holding,seek,closed;
    Cinema(ReaderActivity activity,FrameLayout parent){a=activity;overlay=parent;db=a.db;}
    String t(String te,String en){return a.t(te,en);}
    void open(int i){
        releasePlayer();which=i;closed=false;active=true;ended=false;voiceOn=true;savedMs=0;last=-1;
        JSONObject film=db.films.optJSONObject(i);
        duration=db.length(i);ms=film.optInt("ms");scenes=film.optJSONArray("frames").length();
        muted=a.prefs.getBoolean("mutedMusic",false);
        overlay.removeAllViews();overlay.setBackgroundColor(0xff101f1b);
        box=a.col();box.setGravity(Gravity.CENTER_HORIZONTAL|Gravity.CENTER_VERTICAL);
        a.attach(overlay,box,FILL,FILL,Gravity.CENTER,0,0,0,0);
        trim=a.add(box,a.row(),FILL,55);
        a.add(trim,a.circle("left",t("వీడియోలు","Videos"),42,24,WHITE,0x21ffffff,a::videos),42,42);
        a.gap(trim,8);
        heading=a.label(db.title(i,a.te),a.te?18:21,WHITE,a.titleFont());a.limit(heading,2);
        a.add(trim,heading,0,FILL,1);
        a.add(trim,a.circle("close",t("మూసివేయి","Close"),42,22,WHITE,0x21ffffff,a::closePanel),42,42);
        screen=a.add(box,new FrameLayout(a),FILL,200);a.bg(screen,Color.BLACK,15);screen.setClipToOutline(true);
        texture=new TextureView(a);texture.setSurfaceTextureListener(this);
        a.attach(screen,texture,FILL,FILL,Gravity.CENTER,0,0,0,0);
        poster=a.picture(film.optString("poster"));
        a.attach(screen,poster,FILL,FILL,Gravity.CENTER,0,0,0,0);
        subtitle=a.center(db.lines(i,0,a.te),a.te?16:17,WHITE,a.body());
        a.limit(subtitle,4);a.bg(subtitle,0xbb081d1c,10);a.pad(subtitle,11,6,11,6);
        a.attach(screen,subtitle,FILL,WRAP,Gravity.BOTTOM|Gravity.CENTER_HORIZONTAL,12,0,12,8);
        subtitle.setClickable(false);
        screen.setOnClickListener(v->toggle());
        LinearLayout rail=a.add(box,a.row(),FILL,53);
        play=a.circle("pause",t("ఆపండి","Pause"),41,19,WHITE,CLEAR,this::toggle);a.add(rail,play,41,41);
        time=a.add(rail,a.center("0:00",13,WHITE,a.bold),40,WRAP);
        position=a.add(rail,new SeekBar(a),0,FILL,1);
        position.setProgressTintList(ColorStateList.valueOf(HONEY));position.setThumbTintList(ColorStateList.valueOf(HONEY));
        position.setProgressBackgroundTintList(ColorStateList.valueOf(0xff687b6a));position.setMax(duration);
        position.setContentDescription(t("వీడియో సమయం","Video position"));
        position.setOnSeekBarChangeListener(new SeekBar.OnSeekBarChangeListener(){
            public void onStartTrackingTouch(SeekBar b){seek=true;clearVoice();if(ready&&media.isPlaying())media.pause();syncMusic();}
            public void onProgressChanged(SeekBar b,int ms,boolean u){if(u){time.setText(clock(ms));displayAt(ms);}}
            public void onStopTrackingTouch(SeekBar b){
                savedMs=b.getProgress();seek=false;ended=false;last=-1;
                if(ready){media.seekTo(savedMs,MediaPlayer.SEEK_CLOSEST);if(active)media.start();}
                controls();
            }
        });
        a.add(rail,a.center(clock(duration),13,WHITE,a.bold),38,WRAP);
        vol=a.circle(muted?"mute":"volume",t("సంగీతం","Music"),40,20,WHITE,CLEAR,()->{muted=!muted;a.prefs.edit().putBoolean("mutedMusic",muted).apply();volume();});
        a.add(rail,vol,40,41);
        full=a.circle("full",t("పెద్ద తెర","Fullscreen"),40,19,WHITE,CLEAR,()->{fullscreen=!fullscreen;relayout();});
        a.add(rail,full,40,41);
        playerButtons=a.add(box,a.col(),FILL,WRAP);
        LinearLayout row=a.add(playerButtons,a.row(),FILL,48);
        talkButton=a.action("sound",t("స్వరం ఆపండి","Voice off"),PINE,HONEY,28,this::toggleVoice);
        a.add(row,talkButton,0,45,1);a.gap(row,7);
        a.add(row,a.action("forward",t(db.next(i)==0?"మొదటి కథ":"తర్వాతి కథ",db.next(i)==0?"First story":"Next story"),WHITE,0x26ffffff,28,()->open(db.next(i))),0,45,1);
        a.gap(playerButtons,11);
        caption=a.center("",a.te?16:17,WHITE,a.body());caption.setLineSpacing(a.dp(5),1.02f);
        a.limit(caption,4);
        a.add(playerButtons,caption,FILL,112);
        a.gap(playerButtons,10);
        int ch=film.optInt("chapter"),book=film.optInt("book");
        a.add(playerButtons,a.action("read",db.name(book,a.te)+" "+ch,WHITE,GREEN,26,()->{a.expanded=false;a.jump(book,ch,1,false);}),FILL,45);
        relayout();
        screen.setContentDescription(db.title(i,a.te));
        caption.setText(db.lines(i,0,a.te));
        if(a.motion)a.fade(box);
    }
    void relayout(){
        if(closed)return;
        boolean wide=a.W>a.H;
        boolean mini=fullscreen||(wide&&!windowedWide)||a.H<320;
        int pad=mini?3:15;
        int width=Math.min(a.W-2*pad,mini?1600:700);
        int room=a.H-(mini?59:(a.H>598?341:228));
        int height=Math.max(84,Math.min(room,width*9/16));
        if(!mini&&height+341>a.H&&a.H>598)height=Math.min(height,a.H-341);
        overlay.setPadding(a.safeL+a.dp(pad),a.safeT,a.safeR+a.dp(pad),a.safeB);
        trim.setVisibility(mini?View.GONE:View.VISIBLE);
        playerButtons.setVisibility(mini?View.GONE:View.VISIBLE);
        boolean onPicture=mini||a.H<=598;
        caption.setVisibility(onPicture?View.GONE:View.VISIBLE);
        subtitle.setVisibility(onPicture?View.VISIBLE:View.GONE);
        subtitle.setTextSize(width>550?17:13);
        if(!mini&&a.H<=598)height=Math.min(height,a.H-228);
        ViewGroup.LayoutParams lp=screen.getLayoutParams();
        lp.height=a.dp(Math.min(a.H-52,Math.max(75,height)));lp.width=a.dp(Math.min(width,Math.round(height*16f/9)));screen.setLayoutParams(lp);
        a.imageIcon(full,mini?"exitfull":"full",WHITE);
        full.setContentDescription(mini?t("తిరిగి","Exit fullscreen"):t("పెద్ద తెర","Fullscreen"));
        full.setOnClickListener(v->{
            if(a.H<320){a.videos();return;}
            if(wide){windowedWide=mini;fullscreen=false;}
            else fullscreen=!fullscreen;
            relayout();
        });
    }
    boolean collapse(){
        if(fullscreen){fullscreen=false;windowedWide=a.W>a.H;relayout();return true;}
        return false;
    }
    void startMedia(){
        if(closed||media!=null)return;
        if(surface==null&&texture.isAvailable()&&texture.getSurfaceTexture()!=null)
            surface=new Surface(texture.getSurfaceTexture());
        if(surface==null)return;
        last=-1;
        final MediaPlayer p=new MediaPlayer();media=p;
        try{
            p.setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_MOVIE).build());
            String name=db.films.optJSONObject(which).optString("id");
            try(AssetFileDescriptor file=a.getAssets().openFd("films/"+name+".mp4")){
                p.setDataSource(file.getFileDescriptor(),file.getStartOffset(),file.getLength());
            }
            p.setSurface(surface);
            p.setOnPreparedListener(m->{
                if(closed||media!=p)return;
                ready=true;duration=m.getDuration();position.setMax(duration);
                if(savedMs>0)m.seekTo(savedMs,MediaPlayer.SEEK_CLOSEST);
                volume();if(active&&!a.paused)m.start();controls();tick.run();
            });
            p.setOnCompletionListener(m->{if(closed||media!=p)return;ended=true;active=false;clearVoice();controls();});
            p.setOnInfoListener((m,what,x)->{if(m==media&&what==MediaPlayer.MEDIA_INFO_VIDEO_RENDERING_START)poster.setVisibility(View.GONE);return false;});
            p.setOnErrorListener((m,what,x)->{if(p==media)error();return true;});
            p.prepareAsync();startMusic();
        }catch(Exception e){error();}
    }
    void error(){
        active=false;releasePlayer();controls();
        caption.setText(t("వీడియో తెరుచుకోలేదు. మళ్లీ ప్రయత్నించండి.","The video could not open. Tap Play to retry."));
        a.toast(caption.getText().toString());
    }
    void controls(){
        if(closed)return;
        screen.setKeepScreenOn(active);syncMusic();
        a.imageIcon(play,ended?"replay":active?"pause":"play",WHITE);
        play.setContentDescription(active?t("ఆపండి","Pause"):t("ప్లే చేయండి","Play"));
    }
    void startMusic(){
        if(music!=null||closed)return;
        MediaPlayer p=new MediaPlayer();music=p;
        try(AssetFileDescriptor file=a.getAssets().openFd("music/forest.m4a")){
            p.setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_MUSIC).build());
            p.setDataSource(file.getFileDescriptor(),file.getStartOffset(),file.getLength());
            p.setLooping(true);
            p.setOnPreparedListener(m->{
                if(closed||music!=p)return;
                musicReady=true;
                p.seekTo((which%4)*30000);syncMusic();
            });
            p.setOnErrorListener((m,w,x)->{if(music==p){musicReady=false;music=null;p.release();}return true;});
            p.prepareAsync();
        }catch(Exception e){music=null;p.release();}
    }
    void syncMusic(){
        if(!musicReady||music==null)return;
        try{
            float vol=voiceOn?.085f:.4f;
            music.setVolume(vol,vol);
            boolean should=active&&ready&&!closed&&!a.paused&&!muted&&!seek;
            if(should&&!music.isPlaying())music.start();
            else if(!should&&music.isPlaying())music.pause();
        }catch(IllegalStateException ignored){}
    }
    void displayAt(int at){
        int frame=Math.min(scenes-1,Math.max(0,at/ms));
        String text=db.lines(which,frame,a.te);caption.setText(text);subtitle.setText(text);
    }
    void volume(){
        if(ready){float f=a.te&&voiceOn?1f:0f;media.setVolume(f,f);}
        syncMusic();
        a.imageIcon(vol,muted?"mute":"volume",WHITE);
        vol.setContentDescription(muted?t("సంగీతం వినండి","Unmute music"):t("సంగీతం ఆపండి","Mute music"));
    }
    void toggle(){
        if(active){pause();return;}
        active=true;
        if(media==null)startMedia();
        if(ready){
            if(ended){last=-1;savedMs=0;media.seekTo(0,MediaPlayer.SEEK_CLOSEST);}
            media.start();
        }
        ended=false;controls();
    }
    void pause(){
        if(closed)return;
        active=false;clearVoice();last=-1;
        if(ready&&media.isPlaying())media.pause();controls();
    }
    void clearVoice(){token++;spoken=false;holding=false;a.voice.stop();}
    void toggleVoice(){
        voiceOn=!voiceOn;clearVoice();volume();
        ((TextView)talkButton.getChildAt(2)).setText(voiceOn?t("స్వరం ఆపండి","Voice off"):t("కథ వినండి","Hear story"));
        talkButton.setContentDescription(((TextView)talkButton.getChildAt(2)).getText());
        if(voiceOn&&!a.te)last=-1;
        if(voiceOn&&ended){toggle();return;}
        if(ready&&active)media.start();
        controls();
    }
    String clock(int ms){return String.format(Locale.US,"%d:%02d",ms/60000,ms/1000%60);}
    final Runnable tick=new Runnable(){
        public void run(){
            if(closed||!ready)return;
            if(!seek){
                int at=media.getCurrentPosition();
                time.setText(clock(at));position.setProgress(at);
                int cue=Math.min(scenes-1,Math.max(0,at/ms));
                if(active&&spoken&&voiceOn&&last>=0&&at>=(last+1)*ms-250&&!holding){
                    media.pause();holding=true;
                }
                if(active&&!holding&&cue!=last){
                    last=cue;String s=db.lines(which,cue,a.te);displayAt(at);
                    if(voiceOn&&!a.te){
                        int guard=++token;spoken=true;
                        a.voice.speak(s,a.te,1.05f,()->{
                            if(guard!=token||closed)return;
                            spoken=false;
                            if(holding){holding=false;if(active&&ready)media.start();}
                        },()->{if(guard==token&&!closed){a.speechError();if(voiceOn)toggleVoice();}});
                    }
                }
            }
            h.postDelayed(this,150);
        }
    };
    public void onSurfaceTextureAvailable(SurfaceTexture st,int w,int height){
        if(closed||texture.getSurfaceTexture()!=st)return;
        if(surface==null)surface=new Surface(st);
        startMedia();
    }
    public void onSurfaceTextureUpdated(SurfaceTexture st){}
    public void onSurfaceTextureSizeChanged(SurfaceTexture st,int w,int height){}
    public boolean onSurfaceTextureDestroyed(SurfaceTexture st){
        if(texture.getSurfaceTexture()==st){
            if(ready&&media!=null)savedMs=media.getCurrentPosition();
            releasePlayer();
        }
        return true;
    }
    void releasePlayer(){
        h.removeCallbacksAndMessages(null);
        ready=false;
        if(screen!=null)screen.setKeepScreenOn(false);
        if(media!=null){media.release();media=null;}
        if(music!=null){music.release();music=null;}musicReady=false;
        if(surface!=null){surface.release();surface=null;}
        clearVoice();
    }
    void release(){closed=true;releasePlayer();}
}

package in.lohit.illustratedword;

import android.content.*;
import android.content.res.Configuration;
import android.graphics.*;
import android.graphics.drawable.*;
import android.os.*;
import android.text.*;
import android.text.method.*;
import android.text.style.*;
import android.view.*;
import android.widget.*;
import java.util.*;
import org.json.*;

public final class ReaderActivity extends StoryUI implements Landscape.Events {
    Landscape art;
    Voice voice;
    Bible.Chapter chapter;
    boolean expanded,highlight,playing,motion,stars,hidden,paused;
    int index,page,fontScale,rate,readingToken;
    final float[] rates={.78f,.96f,1.17f};
    final int[] sizes={16,18,21,24};
    ArrayList<Integer> pages;
    LinkedHashSet<String> marks=new LinkedHashSet<>();
    LinearLayout header,card;
    TextView verses,counter;
    ImageView mark,prev,next;
    LinearLayout listen;
    ScrollView scroll;
    SeekBar progress;
    FrameLayout overlay;
    String panel="";
    CapLayout sheet;
    LinearLayout content;
    Cinema cinema;
    LibraryView library;
    ChapterShow show;
    int choice,category,spotIndex;
    boolean shift;
    String query="";
    boolean drawing,refreshing;
    int[] offsets;
    int lo,hi;
    int lastW,lastH;
    final Runnable resized=()->{
        refreshing=false;
        if(isDestroyed()||root.getWidth()<1||root.getHeight()<1)return;
        dimensions();
        if(W<1||H<1)return;
        if(cinema!=null){cinema.relayout();return;}
        if(show!=null){show.layout();return;}
        if(overlay!=null&&sheet!=null&&W==lastW){
            sheet.maxHeight=Math.max(dp(180),root.getHeight()-safeT-safeB-dp(34));
            overlay.setPadding(safeL,safeT,safeR,safeB);
            sheet.requestLayout();return;
        }
        String restore=panel;
        int saveChoice=choice,saveCategory=category,saveSpot=spotIndex;
        lastW=W;lastH=H;
        showReader();
        if(restore.length()>0){
            switch(restore){
                case "books":books(saveCategory);break;
                case "chapter":chapters(saveChoice);break;
                case "videos":videos();break;
                case "saved":saved();break;
                case "settings":settings();break;
                case "fact":spot(saveSpot);break;
                case "details":details();break;
            }
        }
    };
    @Override void layoutChange(){
        if(!refreshing){refreshing=true;root.post(resized);}
    }
    @Override public void onCreate(Bundle saved){
        super.onCreate(saved);
        setup();
        setVolumeControlStream(android.media.AudioManager.STREAM_MUSIC);
        int b=db.bound(prefs.getInt("b",0),0,65);
        int ch=db.bound(prefs.getInt("ch",1),1,db.count(b));
        chapter=new Bible.Chapter(db,b,ch,te);index=chapter.at(prefs.getInt("verse",1));
        highlight=prefs.getBoolean("selection",false);
        expanded=prefs.getBoolean("expanded",false);
        fontScale=prefs.getInt("size",1);rate=prefs.getInt("speed",1);
        motion=prefs.getBoolean("motion",true);stars=prefs.getBoolean("stars",true);
        String records=prefs.getString("marks","");
        if(!records.isEmpty())Collections.addAll(marks,records.split(","));
        art=new Landscape(this,db,this);
        main.addView(art,new FrameLayout.LayoutParams(FILL,FILL));
        voice=new Voice(this,root);voice.neural.male=prefs.getBoolean("male",false);
        root.postDelayed(()->{if(!isDestroyed())voice.prepare();},350);
        layoutChange();
    }
    void store(){
        prefs.edit().putInt("b",chapter.b).putInt("ch",chapter.n).putInt("verse",chapter.number(index)).putBoolean("te",te).putBoolean("selection",highlight)
          .putBoolean("expanded",expanded).putInt("size",fontScale).putInt("speed",rate).putBoolean("motion",motion).putBoolean("stars",stars).apply();
    }
    void jump(int b,int n,int verse,boolean focus){
        closePanel();stop();hidden=false;highlight=focus;
        chapter=new Bible.Chapter(db,b,n,te);index=chapter.at(verse);
        showReader();store();if(motion)fade(card);
    }
    void switchLanguage(){
        int v=chapter.number(index);te=!te; jump(chapter.b,chapter.n,v,highlight);
    }
    void showReader(){
        if(W<1||H<1)return;
        if(header!=null)main.removeView(header);
        if(card!=null)main.removeView(card);
        int insetT=unit(safeT),insetL=unit(safeL),insetR=unit(safeR),insetB=unit(safeB);
        int topGap=landscape()?4:9;
        int edge=W<360?8:12;
        int head=landscape()?43:48;
        int bottom=landscape()?7:12;
        boolean tight=W<368;
        boolean wide=W>=675&&H>500;
        boolean landscape=landscape();
        int width=Math.min(W-2*edge,landscape?Math.round(W*.55f):690);
        int available=H-topGap-head-bottom-10;
        int height=expanded?available:landscape?Math.min(available,320):Math.min(available,Math.max(238,Math.min(wide?367:349,Math.round(H*.398f)))+fontScale*6);
        if(!expanded&&H<580&&!landscape)height=Math.min(height,Math.max(200,H/2));
        height=Math.max(130,height);
        int sceneH=expanded?H:landscape?H:Math.min(H,H-height+Math.min(118,height/3));
        FrameLayout.LayoutParams artParams=(FrameLayout.LayoutParams)art.getLayoutParams();
        artParams.height=dp(sceneH)+safeT+safeB;
        artParams.width=FILL;
        if(landscape&&!expanded)artParams.width=dp(W-width+104);
        art.setLayoutParams(artParams);
        art.setScene(db,chapter,motion,stars&&!expanded,insetT+20);
        header=row();header.setGravity(Gravity.CENTER_VERTICAL);
        attach(main,header,FILL,head,Gravity.TOP|Gravity.START,edge+insetL,topGap+insetT,edge+insetR,0);
        LinearLayout logo=row();tap(logo,t("ఆదికాండము మొదటి అధ్యాయం","Return to Genesis"),CLEAR,12,()->{expanded=false;jump(0,1,1,false);});
        add(header,logo,0,FILL,1);
        if(W>=368){add(logo,icon("brand",0),wide?38:29,wide?38:29);clip(logo.getChildAt(0),25);gap(logo,6);}
        TextView brand=label(t("వాక్యవనం","Vakyavanam"),wide?23:(tight?14:16),WHITE,titleFont());
        brand.setAutoSizeTextTypeUniformWithConfiguration(11,wide?23:17,1,android.util.TypedValue.COMPLEX_UNIT_SP);
        brand.setShadowLayer(dp(4),0,dp(1),0x990c291d);limit(brand,1);add(logo,brand,0,FILL,1);
        int diameter=tight?33:wide?44:37;
        int between=tight?4:6;
        TextView lang=center(t("EN","తెలుగు"),te?14:12,PINE,te?bold:teBold);
        tap(lang,t("English","తెలుగు"),0xf9fffbec,40,this::switchLanguage);
        add(header,lang,te?diameter:diameter+13,diameter);
        String[] pictures={"books","film","library","settings"};
        String[] captions={t("గ్రంథాలు","Books"),t("వీడియోలు","Videos"),t("గుర్తులు","Bookmarks"),t("పఠన అమరికలు","Settings")};
        Runnable[] actions={()->books(chapter.b<39?0:1),this::videos,this::saved,this::settings};
        for(int i=0;i<4;i++){
            gap(header,between);
            ImageView tool=circle(pictures[i],captions[i],diameter,wide?23:19,PINE,0xf9fffbef,actions[i]);
            tool.setElevation(dp(1));add(header,tool,diameter,diameter);
        }
        card=col();card.setElevation(dp(7));
        GradientDrawable paper=new GradientDrawable(GradientDrawable.Orientation.TL_BR,new int[]{0xfafffbed,0xf7fffae8});
        paper.setCornerRadius(dp(26));paper.setStroke(dp(1),0xbcfffef7);
        card.setBackground(paper);
        int margin=landscape&&!expanded?edge:(W-width)/2;
        attach(main,card,width,height,Gravity.END|Gravity.BOTTOM,0,0,margin+insetR,bottom+insetB);
        pad(card,wide?24:(tight?12:15),height<240?7:13,wide?24:(tight?12:15),6);
        LinearLayout bar=add(card,row(),FILL,Math.min(60,height<232?43:57));
        LinearLayout caption=add(bar,col(),0,FILL,1);caption.setGravity(Gravity.CENTER_VERTICAL);
        tap(caption,t("అధ్యాయం ఎంచుకోండి, ","Choose chapter, ")+chapter.name,CLEAR,8,()->chapters(chapter.b));
        LinearLayout titleRow=add(caption,row());
        int size=width<321?16:19;
        TextView headText=label(chapter.name,size,PINE,titleFont());limit(headText,1);
        headText.setAutoSizeTextTypeUniformWithConfiguration(11,size,1,android.util.TypedValue.COMPLEX_UNIT_SP);
        add(titleRow,headText,WRAP,28,0);
        headText.setMaxWidth(dp(Math.max(85,width-(width<322?156:198))));
        gap(titleRow,3);add(titleRow,icon("down",PINE),17,17);
        if(height>=232){
            TextView sub=label(chapter.title,te?14:14.5f,BROWN,te?teRegular:serif);limit(sub,1); add(caption,sub,FILL,23);
        }
        gap(bar,3);
        boolean compact=width<322;
        listen=action(playing?"pause":"sound",compact?null:(playing?t("ఆపండి","Pause"):t("వినండి","Listen")),WHITE,playing?AMBER:GREEN,40,this::readToggle);
        listen.setContentDescription(playing?t("ఆపండి","Pause reading"):t("చదివి వినిపించు","Read aloud"));
        add(bar,listen,compact?39:WRAP,39);
        gap(bar,2);
        add(bar,circle(expanded?"collapse":"expand",expanded?t("కథకు తిరిగి","Story view"):t("పూర్తి అధ్యాయం","Full chapter"),36,18,PINE,CLEAR,()->{expanded=!expanded;showReader();store();}),36,38);
        gap(card,height<240?4:8);line(card);gap(card,height<240?4:8);
        scroll=add(card,new ScrollView(this),FILL,0,1);
        scroll.setVerticalScrollBarEnabled(true);scroll.setOverScrollMode(View.OVER_SCROLL_IF_CONTENT_SCROLLS);
        verses=label("",sizes[fontScale],INK,body());verses.setTextIsSelectable(false);
        verses.setTextLocale(te?new Locale("te","IN"):Locale.US);
        verses.setLineSpacing(dp(te?5:4),1.1f);verses.setHighlightColor(0x70ffdf89);
        verses.setMovementMethod(LinkMovementMethod.getInstance());
        verses.setBreakStrategy(Layout.BREAK_STRATEGY_SIMPLE);
        pad(verses,2,3,5,5);
        scroll.addView(verses,new FrameLayout.LayoutParams(FILL,WRAP));
        LinearLayout foot=add(card,row(),FILL,height<230?40:48);
        prev=circle("left",t("వెనుకకు","Previous"),37,21,PINE,SAGE,()->page(-1));
        add(foot,prev,37,37);gap(foot,7);
        counter=add(foot,label("",tight?11:12,MUTED,heavy()),WRAP,WRAP);
        progress=add(foot,new SeekBar(this),0,42,1);
        progress.setMax(chapter.len()-1);
        progress.setProgressTintList(android.content.res.ColorStateList.valueOf(0xff448568));
        progress.setThumbTintList(android.content.res.ColorStateList.valueOf(GREEN));
        progress.setThumbOffset(dp(6));progress.getThumb().setBounds(0,0,dp(11),dp(11));progress.setSplitTrack(false);
        pad(progress,10,0,10,0);
        progress.setContentDescription(t("వచనానికి వెళ్లండి","Go to verse"));
        progress.setOnSeekBarChangeListener(new SeekBar.OnSeekBarChangeListener(){
            public void onProgressChanged(SeekBar bar,int n,boolean user){if(user&&!drawing){halt();select(n,true);}}
            public void onStartTrackingTouch(SeekBar bar){}
            public void onStopTrackingTouch(SeekBar bar){store();}
        });
        mark=add(foot,circle("mark",t("వచనానికి గుర్తు","Bookmark verse"),36,20,PINE,CLEAR,this::toggleMark),36,40);
        gap(foot,4);
        next=circle("right",t("ముందుకు","Next"),37,21,PINE,SAGE,()->page(1));
        add(foot,next,37,37);
        int limit=Math.max(60,Math.round(Math.max(66,height-154)*width*(te?.0031f:.00355f)*324/(sizes[fontScale]*sizes[fontScale])));
        pages=chapter.pages(limit);
        render(true);setHidden(hidden);
    }
    void render(boolean scrollTo){
        drawing=true;
        page=0;
        while(page<pages.size()-2&&pages.get(page+1)<=index)page++;
        lo=expanded?0:pages.get(page);hi=expanded?chapter.len():pages.get(page+1);
        SpannableStringBuilder sb=new SpannableStringBuilder();offsets=new int[chapter.len()];
        if(expanded&&!chapter.heading.isEmpty()){
            sb.append(chapter.heading);sb.setSpan(new ForegroundColorSpan(BROWN),0,sb.length(),33);sb.append("\n\n");
        }
        for(int j=lo;j<hi;j++){
            final int at=j;
            int k=sb.length();offsets[j]=k;
            sb.append(Integer.toString(chapter.number(j))).append("\u00a0");
            sb.setSpan(new RelativeSizeSpan(.69f),k,sb.length(),33);
            sb.setSpan(new SuperscriptSpan(),k,sb.length(),33);
            sb.setSpan(new ForegroundColorSpan(BROWN),k,sb.length(),33);
            sb.setSpan(new StyleSpan(Typeface.BOLD),k,sb.length(),33);
            sb.append(chapter.words(j));
            if(j==index&&(playing||highlight))sb.setSpan(new BackgroundColorSpan(playing?0xffffe6a3:0xffcfebce),k,sb.length(),33);
            sb.setSpan(new ClickableSpan(){
                public void onClick(View v){select(at,false);}
                public void updateDrawState(TextPaint p){p.setUnderlineText(false);}
            },k,sb.length(),33);
            if(j<hi-1)sb.append(expanded?"\n\n":" ");
        }
        verses.setText(sb,TextView.BufferType.SPANNABLE);
        if(scrollTo){
            final TextView target=verses;final int order=index;
            verses.post(()->{
                if(verses!=target||order!=index||target.getLayout()==null)return;
                Layout l=target.getLayout();int y=l.getLineTop(l.getLineForOffset(offsets[order]));
                if(!expanded&&order==lo)scroll.scrollTo(0,0);
                else scroll.scrollTo(0,Math.max(0,y-dp(expanded?20:4)));
            });
        }
        int end=chapter.number(chapter.len()-1);
        String range=(expanded||playing||highlight)?""+chapter.number(index):chapter.number(lo)+(hi-lo>1?"–"+chapter.number(hi-1):"");
        counter.setText(range+" / "+end);progress.setProgress(index);
        prev.setEnabled(!((expanded||page==0)&&db.adjacent(chapter.b,chapter.n,-1)==null));
        next.setEnabled(!((expanded||page==pages.size()-2)&&db.adjacent(chapter.b,chapter.n,1)==null));
        next.setAlpha(next.isEnabled()?1:.4f);prev.setAlpha(prev.isEnabled()?1:.4f);
        syncMark();updateReader();drawing=false;
    }
    void setHidden(boolean value){
        hidden=value;
        if(header!=null)header.setVisibility(value?View.INVISIBLE:View.VISIBLE);
        if(card!=null)card.setVisibility(value?View.INVISIBLE:View.VISIBLE);
        if(art!=null){
            FrameLayout.LayoutParams params=(FrameLayout.LayoutParams)art.getLayoutParams();
            if(value){params.height=FILL;params.width=FILL;art.setLayoutParams(params);}
        }
    }
    public void toggle(){
        if(overlay!=null||expanded)return;
        if(hidden){hidden=false;showReader();}else setHidden(true);
    }
    public void page(int dir){
        if(overlay!=null)return;
        if(hidden){hidden=false;showReader();}
        stop();highlight=false;
        int p=page+dir;
        if(!expanded&&p>=0&&p<pages.size()-1){
            index=pages.get(p);render(true);store();if(motion)fade(verses);
        }else{
            int[] adj=db.adjacent(chapter.b,chapter.n,dir);if(adj==null){render(false);return;}
            jump(adj[0],adj[1],1,false);
            if(dir<0&&!expanded){index=pages.get(pages.size()-2);render(true);store();}
        }
    }
    void select(int i,boolean fromBar){
        boolean again=playing;
        if(again)stop();
        index=db.bound(i,0,chapter.len()-1);highlight=true;
        if(again)startReading();else render(true);
        if(!fromBar)store();
    }
    void syncMark(){
        boolean saved=marks.contains(chapter.key(index));
        imageIcon(mark,saved?"marked":"mark",saved?0xffab6418:PINE);
        mark.setContentDescription(saved?t("గుర్తు తొలగించండి","Remove bookmark"):t("వచనానికి గుర్తు పెట్టండి","Bookmark verse"));
    }
    void persistMarks(){prefs.edit().putString("marks",TextUtils.join(",",marks)).apply();}
    void toggleMark(){
        String key=chapter.key(index);boolean saved=marks.add(key);
        if(!saved)marks.remove(key);
        persistMarks();syncMark();
        toast(saved?chapter.name+":"+chapter.number(index)+t(" భద్రపరిచాం"," saved"):t("గుర్తు తీసేశాం","Bookmark removed"));
    }
    void updateReader(){
        if(listen==null)return;
        imageIcon((ImageView)listen.getChildAt(0),playing?"pause":"sound",WHITE);
        if(listen.getChildCount()==3)((TextView)listen.getChildAt(2)).setText(playing?t("ఆపండి","Pause"):t("వినండి","Listen"));
        tap(listen,playing?t("ఆపండి","Pause reading"):t("చదివి వినిపించు","Read aloud"),playing?AMBER:GREEN,35,this::readToggle);
    }
    void readToggle(){if(playing)halt();else startReading();}
    void stop(){readingToken++;playing=false;voice.stop();}
    void halt(){if(playing){stop();render(false);store();}}
    void startReading(){
        playing=true;highlight=true;
        int guard=++readingToken;render(true);store();
        voice.speak(chapter.words(index),te,rates[rate],()->{
            if(guard!=readingToken||paused||!playing)return;
            if(index+1>=chapter.len()){halt();return;}
            ui.postDelayed(()->{if(guard==readingToken&&!paused&&playing){index++;startReading();}},190);
        },()->{if(guard==readingToken){halt();speechError();}});
    }
    void speechError(){
        toast(t("తెలుగు స్వరం అందుబాటులో లేదు. ఫోన్‌లో తెలుగు పఠన స్వరాన్ని ఎంచుకోండి.","Select an English voice in Android text-to-speech settings."));
    }
    void closePanel(){
        if(overlay==null)return;
        voice.stop();
        if(library!=null)library.cancel();
        if(show!=null){show.release();show=null;}
        if(cinema!=null){cinema.release();cinema=null;}
        hideKeyboard();root.removeView(overlay);overlay=null;sheet=null;panel="";
        main.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_AUTO);
        art.running(!paused);
        if(!paused&&root.getHeight()>0&&(unit(root.getWidth()-safeL-safeR)!=lastW||unit(root.getHeight()-safeT-safeB)!=lastH))layoutChange();
    }
    void dialog(String kind,String title){
        halt();closePanel();panel=kind;art.running(false);
        main.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS);
        overlay=new FrameLayout(this);overlay.setBackgroundColor(0x8708241d);
        overlay.setPadding(safeL,safeT,safeR,safeB);
        root.addView(overlay,new FrameLayout.LayoutParams(FILL,FILL));
        overlay.setOnClickListener(v->closePanel());
        sheet=new CapLayout(this);sheet.maxHeight=dp(Math.max(167,H-32));
        sheet.setClickable(true);sheet.setElevation(dp(8));bg(sheet,PAPER,27);pad(sheet,16,13,16,16);
        if(Build.VERSION.SDK_INT>=28)sheet.setAccessibilityPaneTitle(title);
        int wide=kind.equals("books")||kind.equals("videos")?610:475;
        attach(overlay,sheet,Math.min(wide,W-26),WRAP,Gravity.CENTER,0,0,0,0);
        LinearLayout top=add(sheet,row(),FILL,49);
        TextView head=label(title,te?20:23,PINE,titleFont());limit(head,2);add(top,head,0,FILL,1);
        add(top,circle("close",t("మూసివేయి","Close"),39,19,PINE,SOFT,this::closePanel),39,39);gap(sheet,10);
        content=col();
        add(sheet,scroll(content),FILL,WRAP);
        if(motion)fade(overlay);
    }
    void books(int which){
        category=which;query="";dialog("books",t("బైబిల్ గ్రంథాలు","Books of the Bible"));
        sheet.removeViewAt(sheet.getChildCount()-1);
        LinearLayout tabs=add(sheet,row(),FILL,51);bg(tabs,SOFT,30);pad(tabs,4);
        TextView old=add(tabs,chip(t("పాత నిబంధన","Old Testament"),which==0,()->books(0)),0,FILL,1);
        TextView recent=add(tabs,chip(t("కొత్త నిబంధన","New Testament"),which==1,()->books(1)),0,FILL,1);
        if(which==1){tap(recent,recent.getText().toString(),HONEY,30,()->books(1));recent.setTextColor(PINE);}
        gap(sheet,12);
        LinearLayout finder=add(sheet,row(),FILL,45);bg(finder,0xfff2efde,18);pad(finder,12,0,5,0);
        add(finder,icon("search",MUTED),19,19);
        EditText search=add(finder,new EditText(this),0,FILL,1);
        search.setTextColor(INK);search.setTextSize(16);search.setTypeface(normal());search.setSingleLine(true);
        search.setHint(t("గ్రంథం వెతకండి","Find a book"));search.setHintTextColor(MUTED);
        search.setBackground(null);pad(search,10,3,3,3);
        search.setImeOptions(android.view.inputmethod.EditorInfo.IME_ACTION_DONE);
        ImageView clear=add(finder,circle("close",t("తుడిచివేయండి","Clear"),38,17,PINE,CLEAR,()->search.setText("")),38,38);
        clear.setVisibility(View.GONE);gap(sheet,10);
        content=col();ScrollView list=scroll(content);
        add(sheet,list,FILL,WRAP);
        search.addTextChangedListener(new TextWatcher(){
            public void beforeTextChanged(CharSequence s,int start,int count,int after){}
            public void afterTextChanged(Editable s){}
            public void onTextChanged(CharSequence s,int start,int before,int count){
                query=s.toString().trim().toLowerCase(Locale.ROOT);
                clear.setVisibility(query.isEmpty()?View.GONE:View.VISIBLE);
                old.setAlpha(query.isEmpty()?1:.65f);recent.setAlpha(old.getAlpha());
                if("books".equals(panel)){fillBooks();list.scrollTo(0,0);}
            }
        });
        fillBooks();
    }
    void fillBooks(){
        content.removeAllViews();
        int cols=W<390?2:W<600?3:4;
        int width=Math.min(W-26,610)-32;
        int thumb=(width-(cols-1)*10)/cols;
        int count=0;LinearLayout band=null;
        for(int b=0;b<db.books.length();b++){
            String name=db.name(b,te);
            if(query.isEmpty()?((b<39)!=(category==0)):
                !(db.name(b,true).contains(query)||db.name(b,false).toLowerCase(Locale.ROOT).contains(query)||
                   db.code(b).toLowerCase(Locale.ROOT).startsWith(query)))continue;
            if(count%cols==0){if(count>0)gap(content,9);band=add(content,row());band.setGravity(Gravity.TOP);}
            if(count%cols!=0)gap(band,10);
            int book=b;
            LinearLayout tile=add(band,col(),thumb,WRAP);
            tap(tile,name,CLEAR,15,()->chapters(book));
            ImageView pic=add(tile,picture("covers/"+db.code(b)+".webp"),FILL,Math.max(73,(int)(thumb*.76f)));
            clip(pic,15);gap(tile,5);
            TextView caption=center(name,te?14:15,PINE,heavy());limit(caption,2);
            add(tile,caption);
            count++;
        }
        if(count==0){gap(content,18);add(content,note(t("గ్రంథం దొరకలేదు. యోహాను లేదా కీర్తనలు అని వెతకండి.","No matching book. Try John or Psalms.")));gap(content,24);}
    }
    void chapters(int b){
        choice=b;dialog("chapter",t("అధ్యాయాలు","Chapters"));
        LinearLayout current=add(content,row());bg(current,SOFT,17);pad(current,10);
        ImageView img=add(current,picture("covers/"+db.code(b)+".webp"),74,68);clip(img,12);gap(current,14);
        LinearLayout note=add(current,col(),0,WRAP,1);
        add(note,label(db.name(b,te),te?17:19,PINE,titleFont()));
        gap(note,3);add(note,label(db.count(b)+t(db.count(b)==1?" అధ్యాయం":" అధ్యాయాలు",db.count(b)==1?" chapter":" chapters"),14,MUTED,normal()));
        gap(content,16);
        HorizontalScrollView strip=new HorizontalScrollView(this);strip.setHorizontalScrollBarEnabled(false);
        LinearLayout options=add(content,row());
        add(options,label(t("అధ్యాయం ఎంచుకోండి","Choose a chapter"),15),0,WRAP,1);
        for(int dir:new int[]{-1,1}){
            add(options,circle(dir<0?"left":"right",dir<0?t("వెనుకకు","Earlier"):t("ముందుకు","Later"),40,19,PINE,CLEAR,()->strip.smoothScrollBy(dir*strip.getWidth()*3/4,0)),40,40);
        }
        LinearLayout track=row();strip.addView(track,new FrameLayout.LayoutParams(WRAP,WRAP));
        for(int n=1;n<=db.count(b);n++){
            int ch=n;boolean selected=chapter.b==b&&chapter.n==ch;
            TextView choice=chip(""+ch,selected,()->{expanded=false;jump(b,ch,1,false);});
            choice.setTypeface(bold);choice.setTextSize(17);choice.setContentDescription(db.name(b,te)+" "+ch);
            pad(choice,1);
            add(track,choice,48,48);gap(track,7);
            if(selected)strip.post(()->strip.scrollTo(Math.max(0,choice.getLeft()-strip.getWidth()/2+dp(24)),0));
        }
        gap(content,6);add(content,strip,FILL,52);gap(content,14);
        int start=b==chapter.b?chapter.n:1;
        add(content,action("film",t("అధ్యాయం ","Chapter ")+start+t(" వినండి"," · Play"),WHITE,GREEN,26,()->watch(b,start,1)),FILL,44);gap(content,8);
        add(content,action("books",t("అన్ని గ్రంథాలు","All books"),GREEN,SAGE,26,()->books(b<39?0:1)),FILL,46);
    }
    public void spot(int j){
        spotIndex=j;
        if(hidden){hidden=false;showReader();}
        dialog("fact",chapter.spot(j,0));
        JSONArray detail=chapter.spots.optJSONArray(j);
        int v=detail.optInt(4);
        ImageView pic=add(content,picture(chapter.art.optString("image_url")),FILL,Math.min(192,Math.max(100,(W-58)*9/16)));clip(pic,15);
        gap(content,14);add(content,note(chapter.spot(j,1)));gap(content,17);
        add(content,action("read",chapter.name+":"+v,WHITE,GREEN,28,()->{closePanel();select(chapter.at(v),false);}),FILL,46);
        gap(content,6);
        add(content,action("film",t("కథ చూడండి","Watch this story"),GREEN,SAGE,25,()->play(db.episode(chapter.n))),FILL,44);
    }
    void videos(){
        if(library==null)library=new LibraryView(this);
        boolean fresh=overlay==null||!Arrays.asList("videos","film","watch").contains(panel);
        if(fresh){library.query="";library.filter=0;library.shown=10;library.topicsOnly=false;}
        library.open();
    }
    void watch(int b,int n,int v){presentation(b,n,v,-1);}
    void topic(int index){presentation(0,1,1,index);}
    void presentation(int b,int n,int v,int index){
        closePanel();halt();art.running(false);panel="watch";
        overlay=new FrameLayout(this);root.addView(overlay,new FrameLayout.LayoutParams(FILL,FILL));
        main.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS);
        if(index>=0)show=new ChapterShow(this,overlay,db.topics.optJSONObject(index));
        else{
            Bible.Chapter passage=new Bible.Chapter(db,b,n,te);
            show=new ChapterShow(this,overlay,passage,passage.at(v));
        }
        show.start();
    }
    void saved(){
        dialog("saved",t("గుర్తులు","Bookmarks"));
        if(marks.isEmpty()){
            gap(content,12);LinearLayout img=add(content,row());img.setGravity(Gravity.CENTER);
            add(img,icon("mark",GREEN),38,38);gap(content,12);
            add(content,center(t("వచనానికి గుర్తు పెట్టండి","Save a verse"),19,PINE,titleFont()));gap(content,9);
            add(content,note(t("వచనాన్ని తాకి కింద ఉన్న గుర్తు నొక్కండి. ఆ వచనం ఇక్కడ కనిపిస్తుంది.","Tap a verse and then the bookmark below it. Your saved verses will appear here.")));gap(content,18);
        }
        ArrayList<String> keys=new ArrayList<>(marks);Collections.reverse(keys);
        for(String key:keys){
            String[] a=key.split("/");
            if(a.length!=3)continue;
            int b=Integer.parseInt(a[0]),n=Integer.parseInt(a[1]),num=Integer.parseInt(a[2]);
            Bible.Chapter s=new Bible.Chapter(db,b,n,te);
            int k=s.at(num);
            String label=s.name+":"+s.number(k);
            LinearLayout row=add(content,row());pad(row,0,11,0,11);
            LinearLayout card=add(row,col(),0,WRAP,1);tap(card,label,CLEAR,15,()->{expanded=false;jump(b,n,num,true);});
            add(card,label(label,17));gap(card,4);
            TextView words=note(s.words(k));limit(words,3);add(card,words);
            add(row,circle("delete",t("తొలగించండి ","Remove ")+label,39,18,BROWN,SOFT,()->{
                marks.remove(key);persistMarks();syncMark();saved();
            }),39,39);line(content);
        }
    }
    void setting(String label, boolean value,Runnable act){
        LinearLayout r=add(content,row(),FILL,56);add(r,label(label,15),0,WRAP,1);
        TextView toggle=center(value?t("అవును","On"):t("లేదు","Off"),13,value?WHITE:MUTED,heavy());
        bg(toggle,value?GREEN:SOFT,18);add(r,toggle,64,34);tap(r,label+" "+toggle.getText(),CLEAR,10,act);
    }
    void settings(){
        dialog("settings",t("పఠన అమరికలు","Reading settings"));
        LinearLayout langs=add(content,row());
        TextView tl=add(langs,chip("తెలుగు",te,this::switchToTelugu),0,46,1);tl.setTypeface(teBold);gap(langs,6);
        TextView en=add(langs,chip("English",!te,()->{if(te)switchLanguage();}),0,46,1);en.setTypeface(bold);
        gap(content,11);
        LinearLayout size=add(content,row(),FILL,57);add(size,label(t("అక్షరాల పరిమాణం","Text size"),15),0,WRAP,1);
        for(int d:new int[]{-1,1}){
            ImageView ctrl=circle(d<0?"minus":"plus",d<0?t("చిన్న అక్షరాలు","Smaller text"):t("పెద్ద అక్షరాలు","Larger text"),39,19,PINE,SOFT,()->{fontScale=db.bound(fontScale+d,0,3);store();showReader();settings();});
            add(size,ctrl,39,39);ctrl.setEnabled(fontScale+d>=0&&fontScale+d<=3);if(!ctrl.isEnabled())ctrl.setAlpha(.35f);
            if(d<0)add(size,center(t("అఆ","Aa"),sizes[fontScale],PINE,body()),57,WRAP);
        }
        line(content);gap(content,12);add(content,label(t("పఠన వేగం","Reading speed"),15));gap(content,8);
        LinearLayout speeds=add(content,row());
        for(int j=0;j<3;j++){
            int k=j;if(k>0)gap(speeds,5);
            String name=(te?new String[]{"నెమ్మది","సాధారణ","వేగం"}:new String[]{"Slow","Usual","Fast"})[j];
            TextView c=chip(name,k==rate,()->{rate=k;store();settings();});pad(c,3,4,3,4);add(speeds,c,0,44,1);
        }
        if(te){
            gap(content,14);add(content,label("తెలుగు పఠన స్వరం",15));gap(content,7);
            LinearLayout voices=add(content,row());
            for(int i=0;i<2;i++){
                boolean male=i==1;
                if(male)gap(voices,6);
                add(voices,chip(male?"పురుష స్వరం":"స్త్రీ స్వరం",voice.neural.male==male,()->{
                    voice.stop();voice.neural.male=male;prefs.edit().putBoolean("male",male).apply();settings();
                }),0,43,1);
            }
            gap(content,8);
            add(content,action("sound","స్వరం వినండి",GREEN,SAGE,24,()->{
                voice.speak("యెహోవా నా కాపరి. నాకు లేమి కలుగదు.",true,rates[rate],()->{},this::speechError);
            }),FILL,42);
        }
        gap(content,12);line(content);
        setting(t("చిత్రం కదలిక","Scene animation"),motion,()->{motion=!motion;store();showReader();settings();});
        setting(t("వివరాల నక్షత్రాలు","Discovery stars"),stars,()->{stars=!stars;store();showReader();settings();});
        line(content);gap(content,14);
        add(content,note(t("వినాలనుకున్న వచనాన్ని తాకి ‘వినండి’ నొక్కండి. మీ గుర్తులు, చదివిన చోటు ఈ ఫోన్‌లోనే ఉంటాయి.","Tap a verse, then Listen to hear the chapter from there. Your place and bookmarks stay on this phone.")));
        gap(content,12);add(content,action("info",t("యాప్ గురించి","About this app"),GREEN,SAGE,30,this::details),FILL,44);
    }
    void switchToTelugu(){if(!te)switchLanguage();}
    void details(){
        dialog("details",t("వాక్యవనం","Vakyavanam"));
        add(content,note(t("తెలుగు పాత అనువాదం (1880), వరల్డ్ ఇంగ్లీష్ బైబిల్. రెండు భాషల్లోనూ 66 గ్రంథాలు, 1,189 అధ్యాయాలు ఉన్నాయి. కొన్ని వచనాల సంఖ్యలు వేరుగా ఉండవచ్చు.","Telugu BSI 1880 and the World English Bible. Both contain 66 books and 1,189 chapters. Verse numbering sometimes differs.")));
        gap(content,10);
        add(content,note(t("ఆదికాండంలోని 50 అధ్యాయాలకు ప్రత్యేక చిత్రాలు ఉన్నాయి. మిగిలిన అధ్యాయాలకు ఆయా గ్రంథాల ముఖచిత్రాలు వాడాం. వీడియోలు, చిత్రాల వివరణలు కథా సారాంశాలు. కొన్ని భాగాలు పెద్దలతో కలిసి చదవండి.","Each chapter of Genesis has its own illustration. Other chapters use the book cover. The videos and discovery notes are retellings. Some passages are best read with an adult.")));
        gap(content,10);add(content,note("World English Bible · eBible.org (public domain)\nTelugu BSI 1880 · Beblia (public domain)\nTelugu transcription repairs · Sajeeva Vahini\nNoto Telugu, Nunito, Lora, Fraunces · SIL OFL\nLucide icons · ISC\nmeSpeak 2.0.2 · github.com/mikolalysenko/mespeak\nEnglish worker · GPLv3\nIndic Tiny TTS Telugu · Sulabh Katiyar · AI4Bharat Rasa · CC BY 4.0\nhuggingface.co/sulabhkatiyar/indic-tiny-tts-telugu\nVocos · MIT · ONNX Runtime · Microsoft"));
        gap(content,12);add(content,action("left",t("అమరికలు","Settings"),GREEN,SAGE,26,this::settings),FILL,42);
    }
    void play(int i){
        closePanel();halt();art.running(false);panel="film";
        overlay=new FrameLayout(this);root.addView(overlay,new FrameLayout.LayoutParams(FILL,FILL));
        main.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS);
        cinema=new Cinema(this,overlay);cinema.open(i);
    }
    @Override public void onBackPressed(){
        if(cinema!=null){if(!cinema.collapse())videos();}
        else if(show!=null)videos();
        else if("chapter".equals(panel))books(choice<39?0:1);
        else if("details".equals(panel))settings();
        else if(overlay!=null)closePanel();
        else if(hidden)toggle();
        else if(expanded){expanded=false;showReader();store();}
        else if(playing)halt();
        else super.onBackPressed();
    }
    @Override protected void onPause(){
        paused=true;
        voice.stop();if(cinema!=null)cinema.pause();if(show!=null)show.pause();
        halt();store();art.running(false);super.onPause();
    }
    @Override protected void onResume(){super.onResume();paused=false;if(art!=null)art.running(overlay==null);}
    @Override protected void onDestroy(){
        ui.removeCallbacksAndMessages(null);
        if(cinema!=null)cinema.release();
        if(library!=null)library.release();if(show!=null)show.release();
        if(voice!=null)voice.release();
        if(db!=null)db.bitmaps.evictAll();
        super.onDestroy();
    }
}

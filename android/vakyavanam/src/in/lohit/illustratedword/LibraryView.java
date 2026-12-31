package in.lohit.illustratedword;

import android.graphics.*;
import android.text.*;
import android.view.*;
import android.widget.*;
import java.util.*;
import java.util.concurrent.*;
import org.json.*;
import static in.lohit.illustratedword.StoryUI.*;

/** Browse films and find narrated passages in the local canon without a network connection. */
final class LibraryView {
    final ReaderActivity a;
    final Bible db;
    final ExecutorService executor=Executors.newSingleThreadExecutor();
    volatile int generation;
    LinearLayout results,tabs;
    ScrollView scroll;
    EditText search;
    int filter=0,shown=10;
    boolean topicsOnly;
    LinearLayout swap;
    String query="";
    String t(String x,String y){return a.t(x,y);}
    LibraryView(ReaderActivity activity){a=activity;db=a.db;}
    void open(){
        a.dialog("videos",topicsOnly?t("అంశాలు","Topics"):t("వీడియో కథలు","Story films"));
        LinearLayout head=(LinearLayout)a.sheet.getChildAt(0);
        swap=a.action(topicsOnly?"film":"leaf",topicsOnly?t("వీడియోలు","Films"):t("అంశాలు","Topics"),PINE,HONEY,20,this::switchMode);
        a.pad(swap,11,3,11,3);
        LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(WRAP,a.dp(39));lp.rightMargin=a.dp(6);
        head.addView(swap,1,lp);
        a.sheet.removeViewAt(a.sheet.getChildCount()-1);
        LinearLayout bar=a.add(a.sheet,a.row(),FILL,44);
        a.bg(bar,SOFT,22);a.pad(bar,12,0,6,0);
        a.add(bar,a.icon("search",MUTED),19,19);
        search=a.add(bar,new EditText(a),0,FILL,1);search.setTypeface(a.normal());
        search.setSingleLine(true);search.setHint(topicsOnly?t("అంశం వెతకండి","Find a topic"):t("కథ, గ్రంథం లేదా పదం","Story, book or keyword"));
        search.setTextSize(15);search.setTextColor(PINE);search.setHintTextColor(MUTED);
        search.setText(query);search.setSelection(query.length());search.setBackground(null);a.pad(search,9,0,0,0);
        search.setImeOptions(android.view.inputmethod.EditorInfo.IME_ACTION_SEARCH);
        search.setOnEditorActionListener((v,id,e)->{a.hideKeyboard();return true;});
        ImageView clear=a.add(bar,a.circle("close",t("తుడవండి","Clear"),36,16,PINE,CLEAR,()->search.setText("")),36,36);
        clear.setVisibility(query.isEmpty()?View.GONE:View.VISIBLE);
        if(!topicsOnly){a.gap(a.sheet,8);tabs=a.add(a.sheet,a.row(),FILL,43);setTabs();}
        a.gap(a.sheet,12);
        results=a.col();scroll=a.scroll(results);a.add(a.sheet,scroll,FILL,WRAP);
        search.addTextChangedListener(new TextWatcher(){
            public void beforeTextChanged(CharSequence v,int s,int n,int z){}
            public void afterTextChanged(Editable x){}
            public void onTextChanged(CharSequence v,int st,int b,int n){
                query=v.toString().trim().toLowerCase(Locale.ROOT);
                clear.setVisibility(query.isEmpty()?View.GONE:View.VISIBLE);
                shown=10;display(false);
            }
        });
        display(false);
    }
    void switchMode(){
        a.hideKeyboard();query="";filter=0;shown=10;topicsOnly=!topicsOnly;open();
    }
    ArrayList<Integer> matchingTopics(String term){
        ArrayList<Integer> found=new ArrayList<>();
        for(int i=0;i<db.topics.length();i++){
            JSONObject topic=db.topics.optJSONObject(i);
            String words=topic.optString("te")+" "+topic.optString("en")+" "+topic.optString("tags");
            if(term.isEmpty()||words.toLowerCase(Locale.ROOT).contains(term))found.add(i);
        }
        return found;
    }
    void topicTile(LinearLayout group,int index){
        JSONObject row=db.topics.optJSONObject(index);
        String name=row.optString(a.te?"te":"en");
        LinearLayout tile=a.add(group,a.row(),FILL,76);
        a.tap(tile,name,SOFT,17,()->a.topic(index));a.pad(tile,7,7,11,7);
        ImageView image=a.add(tile,a.picture(row.optString("poster"),200),73,FILL);
        a.clip(image,13);a.gap(tile,11);
        LinearLayout info=a.add(tile,a.col(),0,WRAP,1);
        TextView label=a.add(info,a.label(name,16));a.limit(label,2);
        label.setAutoSizeTextTypeUniformWithConfiguration(12,16,1,android.util.TypedValue.COMPLEX_UNIT_SP);
        a.gap(info,3);
        a.add(info,a.label(row.optJSONArray("refs").length()+t(" వచనాలు"," verses"),13,MUTED,a.normal()));
        a.gap(tile,4);ImageView play=a.add(tile,a.icon("play",WHITE),32,32);a.bg(play,GREEN,20);a.pad(play,8);
        a.gap(group,9);
    }
    void addTopics(boolean restore,int y,int stamp){
        ArrayList<Integer> hits=matchingTopics(query);
        if(topicsOnly){
            a.add(results,a.label(hits.isEmpty()?t("వేరే పదంతో వెతకండి","Try another word"):
                hits.size()+t(" అంశాలు  ·  చిత్రాలతో పఠనం"," topics  ·  Illustrated readings"),14,MUTED,a.heavy()));a.gap(results,10);
        }
        int limit=topicsOnly?shown:2;
        for(int k=0;k<Math.min(limit,hits.size());k++)topicTile(results,hits.get(k));
        if(hits.size()>limit){
            a.add(results,a.action("down",t("మరిన్ని అంశాలు","More topics"),PINE,SAGE,23,()->{
                if(!topicsOnly){topicsOnly=true;shown=10;open();}
                else{shown+=10;display(true);}
            }),FILL,44);a.gap(results,12);
        }
        if(restore&&topicsOnly)scroll.post(()->{if(stamp==generation&&scroll!=null)scroll.scrollTo(0,y);});
    }
    void setTabs(){
        tabs.removeAllViews();
        for(int k=0;k<3;k++){
            int f=k;
            String label=(a.te?new String[]{"అన్నీ","పాత నిబంధన","కొత్త నిబంధన"}:new String[]{"All","Old Testament","New Testament"})[k];
            if(k>0)a.gap(tabs,4);
            TextView tab=a.chip(label,k==filter,()->{filter=f;shown=10;setTabs();a.hideKeyboard();display(false);});
            a.pad(tab,2,2,2,2);tab.setTextSize(a.W<365?12:13);a.add(tabs,tab,0,FILL,k==0?.61f:1);
        }
    }
    void cancel(){generation++;swap=null;search=null;results=null;tabs=null;scroll=null;}
    void release(){cancel();executor.shutdownNow();}
    boolean accepts(int b,int f){return f==0||(b<39?f==1:f==2);}
    ArrayList<Integer> matches(String q,int group){
        ArrayList<Integer> ids=new ArrayList<>();
        for(int i=0;i<db.films.length();i++){
            JSONObject film=db.films.optJSONObject(i);
            int book=film.optInt("book");
            if(!accepts(book,group))continue;
            String words=db.ref(i,false)+" "+db.ref(i,true)+" "+db.code(book)+" "+db.title(i,true)+" "+db.title(i,false)+" "+film.optJSONArray("frames").toString();
            if(q.isEmpty()||words.toLowerCase(Locale.ROOT).contains(q))ids.add(i);
        }
        ids.sort(Comparator.comparingInt(i->{
            JSONObject f=db.films.optJSONObject(i);
            int b=f.optInt("book");
            return (a.chapter.b==b?-20000:0)+b*200+f.optInt("chapter");
        }));
        return ids;
    }
    void display(boolean restore){
        if(results==null||!"videos".equals(a.panel))return;
        int stamp=++generation;
        int y=restore?scroll.getScrollY():0;
        results.removeAllViews();scroll.scrollTo(0,0);
        if(topicsOnly){addTopics(restore,y,stamp);return;}
        if(!query.isEmpty()&&filter==0)addTopics(false,0,stamp);
        if(query.isEmpty()){
            LinearLayout feature=a.row();a.pad(feature,13,9,9,9);
            String title=a.chapter.name;
            a.tap(feature,title,PINE,19,()->a.watch(a.chapter.b,a.chapter.n,a.chapter.number(a.index)));
            a.add(results,feature,FILL,73);
            ImageView icon=a.add(feature,a.picture(a.chapter.art.optString("image_url"),190),56,54);a.clip(icon,12);a.gap(feature,11);
            LinearLayout text=a.add(feature,a.col(),0,WRAP,1);
            a.limit(a.add(text,a.label(title,16,WHITE,a.heavy())),1);
            a.gap(text,3);
            a.limit(a.add(text,a.label(t("అధ్యాయం వినండి","Play this chapter"),13,HONEY,a.normal())),1);
            ImageView play=a.add(feature,a.icon("play",PINE),38,38);a.pad(play,10);a.bg(play,HONEY,25);
            a.gap(results,15);
        }
        ArrayList<Integer> ids=matches(query,filter);
        a.add(results,a.label(ids.size()+t(" వీడియో కథలు"," story films"),15,MUTED,a.heavy()));
        a.gap(results,9);
        int cols=a.W<325?1:2;
        int width=(Math.min(a.W-26,610)-32-(cols-1)*12)/cols;
        LinearLayout band=null;
        for(int i=0;i<Math.min(ids.size(),shown);i++){
            int id=ids.get(i);
            if(i%cols==0){
                if(i>0)a.gap(results,12);
                band=a.add(results,a.row());band.setGravity(Gravity.TOP);
            }else a.gap(band,12);
            LinearLayout tile=a.add(band,a.col(),width,WRAP);
            String name=db.title(id,a.te);a.tap(tile,name,CLEAR,13,()->a.play(id));
            FrameLayout photo=a.add(tile,new FrameLayout(a),FILL,Math.round(width*.63f));a.clip(photo,15);
            a.attach(photo,a.picture(db.films.optJSONObject(id).optString("poster"),320),FILL,FILL,Gravity.CENTER,0,0,0,0);
            ImageView play=a.attach(photo,a.icon("play",WHITE),36,36,Gravity.CENTER,0,0,0,0);a.bg(play,0xab0b2823,25);a.pad(play,10);
            TextView duration=a.center("0:"+db.length(id)/1000,11,WHITE,a.bold);a.bg(duration,0xcc102b20,10);
            a.attach(photo,duration,36,19,Gravity.BOTTOM|Gravity.END,0,0,5,5);
            a.gap(tile,6);TextView h=a.label(name,a.te?14:16,PINE,a.heavy());a.limit(h,2);a.add(tile,h);
            TextView ref=a.add(tile,a.label(db.ref(id,a.te),a.te?12:13,MUTED,a.normal()));a.limit(ref,2);
        }
        if(ids.size()>shown){
            a.gap(results,14);a.add(results,a.action("down",t("మరిన్ని కథలు","More films"),PINE,SAGE,23,()->{shown+=10;display(true);}),FILL,43);
        }
        if(restore)scroll.post(()->{if(stamp==generation&&scroll!=null)scroll.scrollTo(0,y);});
        if(!query.isEmpty()){
            a.gap(results,14);
            TextView label=a.add(results,a.label(t("వచనాలు వెతుకుతున్నాం…","Searching verses…"),15,MUTED,a.heavy()));
            String q=query;int group=filter;
            a.ui.postDelayed(()->{if(stamp==generation&&!executor.isShutdown())executor.execute(()->lookup(q,group,stamp,label,restore,y));},280);
        }
    }
    void lookup(String q,int group,int stamp,TextView label,boolean restore,int y){
        if(q.isEmpty()||stamp!=generation)return;
        ArrayList<int[]> hits=new ArrayList<>();
        boolean inTe=q.matches(".*[ఀ-౿].*");
        int max=shown+5;
        try{
            outer:for(int b=0;b<66;b++){
                if(!accepts(b,group))continue;
                String bn=db.name(b,inTe).toLowerCase(Locale.ROOT);
                boolean byBook=bn.contains(q)||db.code(b).equalsIgnoreCase(q);
                for(int n=1;n<=db.count(b);n++){
                    if(generation!=stamp)return;
                    if(byBook||(bn+" "+n).equals(q)|| (db.code(b)+" "+n).equalsIgnoreCase(q))hits.add(new int[]{b,n,1});
                    else{
                        String raw=db.read("text/"+db.code(b)+"/"+n+".json");
                        if(!raw.toLowerCase(Locale.ROOT).contains(q))continue;
                        JSONArray list=new JSONObject(raw).optJSONArray(inTe?"telugu":"verses");
                        for(int k=0;k<list.length();k++){
                            JSONArray entry=list.optJSONArray(k);
                            if(entry.optString(1).toLowerCase(Locale.ROOT).contains(q)){
                                hits.add(new int[]{b,n,entry.optInt(0)});break;
                            }
                        }
                    }
                    if(hits.size()>max)break outer;
                }
            }
        }catch(Exception e){a.ui.post(()->{if(stamp==generation)label.setText(t("మళ్లీ ప్రయత్నించండి","Try again"));});return;}
        a.ui.post(()->{
            if(generation!=stamp||results==null)return;
            label.setText(hits.isEmpty()?t("వేరే పదంతో వెతకండి","Try another word"):t("వచనం నుంచి వినండి","Play from a verse"));
            for(int k=0;k<Math.min(max,hits.size());k++){
                int[] h=hits.get(k);
                Bible.Chapter ch=new Bible.Chapter(db,h[0],h[1],inTe);
                int at=ch.at(h[2]);
                a.gap(results,8);
                LinearLayout tile=a.add(results,a.row());a.pad(tile,12);
                String ref=db.name(h[0],a.te)+" "+h[1]+":"+h[2];
                a.tap(tile,ref,SOFT,15,()->a.watch(h[0],h[1],h[2]));
                LinearLayout txt=a.add(tile,a.col(),0,WRAP,1);
                a.add(txt,a.label(ref,15));
                TextView verse=a.add(txt,a.label(ch.words(at),14,INK,inTe?a.teRegular:a.regular));a.limit(verse,2);
                a.gap(tile,9);a.add(tile,a.icon("play",GREEN),22,22);
            }
            if(hits.size()>max){
                a.gap(results,12);a.add(results,a.action("down",t("మరిన్ని వచనాలు","More results"),PINE,SAGE,22,()->{shown+=12;display(true);}),FILL,44);
            }
            if(restore)scroll.post(()->{if(stamp==generation&&scroll!=null)scroll.scrollTo(0,y);});
        });
    }
}

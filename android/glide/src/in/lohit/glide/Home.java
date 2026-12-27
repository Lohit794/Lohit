package in.lohit.glide;

import android.app.*;
import android.app.StatusBarManager;
import android.content.*;
import android.graphics.drawable.Icon;
import android.net.Uri;
import android.os.Bundle;
import android.provider.Settings;
import android.view.*;
import android.widget.*;
import java.io.*;
import static in.lohit.glide.Ui.*;

public final class Home extends Activity {
    private ScrollView scroll;
    private LinearLayout page;
    private boolean lastEnabled,lastRunning,lastLanguage,lastAI;
    @Override public void onCreate(Bundle b){
        super.onCreate(b);
        scroll=new ScrollView(this);
        scroll.setFillViewport(true);scroll.setBackgroundColor(PAGE);
        scroll.setOnApplyWindowInsetsListener((v,i)->{
            android.graphics.Insets sys=i.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout());
            v.setPadding(sys.left,sys.top,sys.right,sys.bottom);return i;
        });
        page=stack(this,0,0,0);pad(page,20,18,20,36);scroll.addView(page,new ScrollView.LayoutParams(F,W));
        setContentView(scroll);draw();
    }
    private final Runnable status=new Runnable(){public void run(){
        if(lastEnabled!=(Controls.current!=null)||lastRunning!=Controls.active()||lastLanguage!=telugu(Home.this)||lastAI!=Brain.available(Home.this))draw();
        scroll.postDelayed(this,600);
    }};
    @Override public void onResume(){super.onResume();scroll.removeCallbacks(status);status.run();}
    @Override public void onPause(){scroll.removeCallbacks(status);super.onPause();}
    private void draw(){
        page.removeAllViews();lastEnabled=Controls.current!=null;lastRunning=Controls.active();lastLanguage=telugu(this);lastAI=Brain.available(this);
        LinearLayout top=row(this);Wing icon=new Wing(this,false);
        top.addView(icon,d(this,40),d(this,40));gap(top,10);weight(top,text(this,"Glide",26,INK,true),1);
        top.addView(small(this,"   Help   ",SOFT,GREEN,this::help));add(page,top,0);
        FrameLayout hero=new FrameLayout(this);
        hero.setBackground(shape(this,DARK,28));hero.setClipToOutline(true);hero.addView(new Wing(this,true),F,F);
        LinearLayout body=stack(this,0,0,20);
        add(body,label(this,lastRunning?"●   SESSION ON":lastEnabled?"●   READY":"ON THIS PHONE",LIME),0);
        TextView headline=text(this,lastRunning?"You’re\nin control":lastEnabled?"Ready to\nglide":"Control by\nvoice or text",28,WHITE,true);
        headline.setLineSpacing(0,.98f);
        headline.setMaxWidth(d(this,215));
        LinearLayout header=row(this);weight(header,headline,68);weight(header,new Space(this),32);
        add(body,header,13);
        String explain=lastRunning?"Use the floating wing in any supported app.":lastEnabled?"Start to show Glide over your other apps.":"Enable Glide Controls to tap, type and read across apps.";
        add(body,text(this,explain,14,SUB,false),13);
        add(body,btn(this,lastRunning?"Stop session":lastEnabled?"Start session":"Enable controls",lastRunning?WARM:LIME,lastRunning?RED:DARK,this::toggle),18);
        hero.addView(body,F,W);add(page,hero,18);

        add(page,label(this,"QUICK START",MUTED),24);
        pair(page,btn(this,"Speak",DARK,WHITE,()->quick(true,"")),btn(this,"Type",WHITE,INK,()->quick(false,"")),10);
        add(page,text(this,"Open an app or search, even before setup.",13,MUTED,false),9);
        LinearLayout voice=stack(this,WHITE,22,16);
        add(voice,text(this,"Voice input",17,INK,true),0);
        pair(voice,small(this,"English",!lastLanguage?DARK:SOFT,!lastLanguage?WHITE:INK,()->setLang(false)),
            small(this,"తెలుగు",lastLanguage?DARK:SOFT,lastLanguage?WHITE:INK,()->setLang(true)),12);
        add(voice,text(this,"Android handles speech and may send audio to your speech provider. Use Type for private input.",13,MUTED,false),11);
        android.widget.Switch quick=new android.widget.Switch(this);
        quick.setText("Quick voice");quick.setTextSize(15);quick.setTextColor(INK);quick.setMinHeight(d(this,46));
        quick.setChecked(prefs(this).getBoolean("fastVoice",false));
        quick.setOnCheckedChangeListener((v,on)->prefs(this).edit().putBoolean("fastVoice",on).apply());
        add(voice,quick,10);
        add(voice,text(this,"Skip Run for single navigation or volume commands during a session. Taps and typing still need review.",13,MUTED,false),0);
        add(page,voice,18);
        add(page,label(this,"TRY A COMMAND",MUTED),23);
        LinearLayout examples=stack(this,WHITE,22,6);
        String[] samples=lastLanguage?new String[]{"యూట్యూబ్ తెరువు",lastRunning?"కిందికి స్క్రోల్ చేయి":"సెట్టింగ్స్ తెరువు",lastRunning?"స్క్రీన్ చదువు":"కెమెరా తెరువు"}:
                new String[]{"Open Settings","Search YouTube for RRB maths",lastRunning?"Open Settings then tap Display":"Maps Samalkot"};
        for(String s:samples){
            TextView t=btn(this,s,WHITE,INK,()->quick(false,s));t.setGravity(Gravity.CENTER_VERTICAL);add(examples,t,0);
        }
        add(page,examples,10);
        LinearLayout ai=stack(this,WHITE,22,16);
        add(ai,label(this,lastAI?"LOCAL AI   /   INCLUDED":"LOCAL AI   /   OPTIONAL",GREEN),0);
        add(ai,text(this,"Ask & Guide",21,INK,true),7);
        String state=lastAI?"Ask about visible text or find a button with the floating wing. The small Qwen3 model can be wrong. Check each suggestion.":"Add the verified Qwen3 0.6B model for screen questions and guided taps. Direct commands work without it.";
        add(ai,text(this,state,14,MUTED,false),7);
        if(!lastAI){
            add(ai,text(this,"Download 397 MB in your browser, then select the .gguf file here.",14,MUTED,false),8);
            pair(ai,small(this,"Download",DARK,WHITE,()->{
                try{startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse(Brain.URL)));}catch(Exception e){toast(this,"Install a browser to download the model.");}
            }),small(this,Brain.importing?"Importing…":"Import file",SOFT,INK,this::pick),14);
        }else if(!Brain.installed(this)) {
            add(ai,text(this,"First use needs about 420 MB of extra free space. You can try a question without Accessibility access.",13,MUTED,false),8);
        }
        if(lastAI && !lastRunning) add(ai,btn(this,"Ask offline",DARK,WHITE,()->startActivity(Prompt.quick(this,false,"").putExtra("mode",1))),13);
        add(page,ai,16);
        add(page,btn(this,"Add Quick Settings tile",SOFT,DARK,this::tile),16);
        pair(page,small(this,"Privacy",PAGE,GREEN,this::privacy),small(this,"About",PAGE,GREEN,this::about),10);
    }
    private void quick(boolean voice,String initial){
        if(Controls.active())Controls.current.open(0,voice,initial);
        else startActivity(Prompt.quick(this,voice,initial));
    }
    private void setLang(boolean te){language(this,te);draw();}
    private void toggle(){
        if(Controls.active()){Controls.current.end();draw();return;}
        if(Controls.current==null){
            new AlertDialog.Builder(this).setTitle("Enable Glide Controls?")
                .setMessage("Accessibility access lets Glide read visible text, tap buttons, scroll and replace text in other apps. Glide reads the screen on request during a session. No screen images are captured.\n\nIn Android Accessibility, find Glide Controls under downloaded or installed apps. Review Android’s warning. Return here and tap Start session.\n\nYou can keep using Quick Start without this permission.")
                .setPositiveButton("Open Accessibility",(v,id)->{
                    try{startActivity(new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS));}catch(Exception e){toast(this,"Find Accessibility in Settings.");}
                 }).setNegativeButton("Cancel",null).show();
            return;
        }
        Controls.current.begin();draw();
    }
    private void pick(){
        if(Brain.importing)return;
        try{startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("*/*").addCategory(Intent.CATEGORY_OPENABLE),19);}
        catch(Exception e){toast(this,"No file picker available.");}
    }
    @Override public void onActivityResult(int req,int result,Intent data){
        super.onActivityResult(req,result,data);
        if(req==19 && result==RESULT_OK && data!=null && data.getData()!=null) {
            Brain.loadFile(this,data.getData(),(ok,msg)->{if(!isDestroyed()&&!isFinishing()){draw();toast(this,msg);}});
            draw();toast(this,"Checking the model file…");
        }
    }
    private void tile(){
        try{getSystemService(StatusBarManager.class).requestAddTileService(new ComponentName(this,GlideTile.class),
            "Glide",Icon.createWithResource(this,R.drawable.tile),getMainExecutor(),r->toast(this,
                r==StatusBarManager.TILE_ADD_REQUEST_RESULT_TILE_ADDED?"Tile added":r==StatusBarManager.TILE_ADD_REQUEST_RESULT_TILE_ALREADY_ADDED?"Tile already added":"Use the edit button in Quick Settings."));}
        catch(Exception e){toast(this,"Use the edit button in Quick Settings.");}
    }
    private void help(){
        info(this,"How to use Glide",
            "Try Type → Open Settings first. For other apps, enable controls and start a session. Tap the wing for controls. Drag it to move or press and hold it to speak. If enabled, Quick voice runs single navigation and volume commands immediately.\n\n"+
            "Commands\nOpen Camera • Search for trains • Maps Samalkot • YouTube Telugu songs • Volume up • Scroll down • Swipe left • Back • Home • Recent apps\n\n"+
            "In a session\nSay “Tap Search” or choose Numbers and say “Tap 2”. Tap an input field first, then say “Type hello”. Review the replacement before confirming. Chain up to six commands using “then”.\n\n"+
            "తెలుగు\nయూట్యూబ్ తెరువు • స్క్రీన్ చదువు • కిందికి స్క్రోల్ చేయి • వెనక్కి వెళ్ళు • ఆపు\n\n"+
            "Ask offline answers a question without reading another app. During a session, Ask screen uses visible text to answer a question. Guide suggests a button for your goal. Verify the highlighted item. Choose Next step to look again. A small model can miss controls.\n\n"+
            "Glide stops on lock or after 10 minutes of inactivity. To disable access entirely, turn off Glide Controls in Accessibility. If Android restricts a sideloaded app, review its source and permissions before deciding whether to grant it access.");
    }
    private void privacy(){
        info(this,"Your controls","Glide has no internet or microphone permission. Commands and visible app text are processed locally. No screen recording or command history. Your language preference is saved.\n\nAndroid handles voice recognition separately and may send speech online. Searches open another app with your query. Read uses an installed offline voice if available.\n\nKeep Glide off on banking, login and private screens. Its sensitive-screen filters cannot catch every case. You control every proposed tap and text replacement. Tap Stop to end a session.");
    }
    private void about(){
        StringBuilder b=new StringBuilder("Glide 1.0 for Android 13+\nIndependent voice and text controls.\n\n");
        for(String name:new String[]{"NOTICE.txt","llama-MIT.txt","json-license.txt","Apache-2.0.txt"}){
            try(BufferedReader r=new BufferedReader(new InputStreamReader(getAssets().open(name)))){String s;while((s=r.readLine())!=null)b.append(s).append('\n');b.append('\n');}
            catch(Exception ignored){}
        }
        info(this,"About Glide",b.toString());
    }
}

package in.lohit.glide;

import android.app.*;
import android.content.*;
import android.os.*;
import android.speech.RecognizerIntent;
import android.text.InputFilter;
import android.view.*;
import android.view.inputmethod.EditorInfo;
import android.widget.*;
import java.util.*;
import java.util.concurrent.*;
import static in.lohit.glide.Ui.*;

public final class Prompt extends Activity {
    private int mode,session;
    private EditText field;
    private TextView go,feedback,voice;
    private boolean submitted,localRequest;
    static Intent quick(Context c,boolean speech,String initial) {
        return new Intent(c,Prompt.class).putExtra("speech",speech).putExtra("initial",initial);
    }
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        mode=getIntent().getIntExtra("mode",0);
        session=getIntent().getIntExtra("session",0);
        ScrollView scroll=new ScrollView(this);scroll.setBackground(shape(this,PAGE,24));
        LinearLayout p=stack(this,0,0,20);
        scroll.addView(p);setContentView(scroll);
        add(p,label(this,mode==0?"GLIDE  /  COMMAND":"GLIDE  /  LOCAL AI",GREEN),0);
        add(p,text(this,mode==1?(session==0?"Ask offline":"Ask about this screen"):mode==2?"Find a control":"What should I do?",21,INK,true),9);
        field=new EditText(this);field.setTextSize(17);field.setTextColor(INK);field.setHintTextColor(MUTED);
        field.setSingleLine();field.setImeOptions(EditorInfo.IME_ACTION_GO|EditorInfo.IME_FLAG_NO_PERSONALIZED_LEARNING);
        field.setFilters(new InputFilter[]{new InputFilter.LengthFilter(400)});field.setBackground(shape(this,WHITE,16));
        pad(field,14,16,14,16);
        field.setHint(mode==1?(session==0?"Why is the sky blue?":"What does this say?"):mode==2?"Check battery usage":telugu(this)?"యూట్యూబ్ తెరువు":"Open Settings");
        field.setText(getIntent().getStringExtra("initial"));field.setSelection(field.length());
        field.setOnEditorActionListener((v,id,event)->{if(id==EditorInfo.IME_ACTION_GO){submit();return true;}return false;});
        add(p,field,14);
        feedback=text(this,mode==0?(session==0?"Try Open Camera or Search for train times.":"Try Tap Search, Scroll down or Read screen."):session==0?"No screen access. This small AI can make mistakes.":"Glide uses the visible app’s text on this phone. Check the result.",14,MUTED,false);add(p,feedback,10);
        voice=small(this,telugu(this)?"మాట్లాడు":"Speak",SOFT,GREEN,this::listen);
        go=small(this,mode==1?"Ask":mode==2?"Guide":"Run",DARK,WHITE,this::submit);
        pair(p,voice,go,16);
        add(p,small(this,"Cancel",PAGE,MUTED,this::finish),3);
        if(state!=null)field.setText(state.getString("text",""));
        if(state==null && getIntent().getBooleanExtra("speech",false))listen();
        else if(field.length()==0){field.requestFocus();getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_STATE_ALWAYS_VISIBLE|WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE);}
    }
    @Override public void onSaveInstanceState(Bundle b){super.onSaveInstanceState(b);b.putString("text",field.getText().toString());}
    private void listen(){
        Intent i=new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
            .putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL,RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
            .putExtra(RecognizerIntent.EXTRA_LANGUAGE,languageTag(this))
            .putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE,true)
            .putExtra(RecognizerIntent.EXTRA_MAX_RESULTS,1)
            .putExtra(RecognizerIntent.EXTRA_PROMPT,field.getHint().toString());
        try{startActivityForResult(i,12);}
        catch(Exception e){feedback.setText("Voice input isn’t available. Use your keyboard or install a speech provider.");}
    }
    @Override public void onActivityResult(int req,int code,Intent data){
        super.onActivityResult(req,code,data);
        if(req==12 && code==RESULT_OK && data!=null){
            ArrayList<String> values=data.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
            if(values!=null&&!values.isEmpty()){
                field.setText(values.get(0));field.setSelection(field.length());
                if(session!=0 && mode==0 && prefs(this).getBoolean("fastVoice",false) && Command.instant(field.getText().toString())){
                    submit();return;
                }
                feedback.setText("Check the words, then tap "+go.getText()+".");return;
            }
        }
        feedback.setText("No speech received. Try again or type instead.");
    }
    private void submit(){
        if(submitted)return;
        String input=field.getText().toString().trim();
        if(input.isEmpty()){field.setError("Enter a request");return;}
        if(session!=0) {
            Controls c=Controls.current;
            if(c==null||!c.valid(session)){toast(this,"Session ended.");finish();return;}
            submitted=true;finish();c.fromPrompt(session,mode,input);return;
        }
        if(mode==1 && Brain.available(this)){
            if(localRequest)return;
            localRequest=true;
            go.setEnabled(false);voice.setEnabled(false);field.setEnabled(false);
            feedback.setText(Brain.installed(this)?"Thinking on this phone…":"Preparing the local model for first use…");
            Brain.run(this,input,"",0,(ok,value)->{
                if(isFinishing()||isDestroyed())return;
                localRequest=false;
                feedback.setText(value);go.setEnabled(true);voice.setEnabled(true);field.setEnabled(true);
                field.selectAll();
            });
            return;
        }
        List<Command> all=Command.sequence(input);
        if(all.size()!=1||!Launch.direct(all.get(0).op)){
            feedback.setText("Try “Open Settings” or “Search for trains”. Start a session for screen commands and AI.");return;
        }
        Command cmd=all.get(0);
        if(Launch.volume(this,cmd)){finish();return;}
        go.setEnabled(false);go.setText("Opening…");
        CompletableFuture.supplyAsync(()->Launch.intent(getApplicationContext(),cmd)).whenComplete((intent,err)->runOnUiThread(()->{
            if(isFinishing()||isDestroyed())return;
            go.setEnabled(true);go.setText("Run");
            if(intent==null){feedback.setText("No single app matched. Try its exact name.");return;}
            try{startActivity(intent);finish();}catch(Exception e){feedback.setText("No app could open this request.");}
        }));
    }
    @Override protected void onDestroy(){
        if(localRequest)Brain.close();
        if(!submitted && isFinishing() && Controls.current!=null && Controls.current.valid(session))Controls.current.promptCancelled(session);
        super.onDestroy();
    }
}

package in.lohit.glide;

import android.accessibilityservice.*;
import android.app.KeyguardManager;
import android.content.*;
import android.content.res.Configuration;
import android.graphics.*;
import android.os.*;
import android.speech.tts.*;
import android.view.accessibility.*;
import java.util.*;
import java.util.concurrent.*;
import java.util.function.Consumer;
import java.util.concurrent.atomic.AtomicInteger;
import static in.lohit.glide.Command.Op;
import static in.lohit.glide.Ui.*;

public final class Controls extends AccessibilityService {
    static volatile Controls current;
    private static final AtomicInteger nextSession=new AtomicInteger();
    private final Handler ui=new Handler(Looper.getMainLooper());
    private final ExecutorService worker=Executors.newSingleThreadExecutor();
    private final Runnable expire=this::end;
    private volatile int session,task;
    private Dock dock;
    private final Deque<Command> queue=new ArrayDeque<>();
    private List<Screen.Target> numbered;
    private TextToSpeech tts;
    private boolean ttsReady;
    private String pendingText;
    private boolean receiverRegistered;
    private final BroadcastReceiver screenOff=new BroadcastReceiver(){
        public void onReceive(Context c,Intent i){if(Intent.ACTION_SCREEN_OFF.equals(i.getAction()))end();}
    };
    static boolean active(){Controls c=current;return c!=null&&c.session!=0;}
    boolean valid(int ticket){return ticket!=0 && current==this && ticket==session;}
    @Override protected void onServiceConnected(){
        super.onServiceConnected();
        current=this;dock=new Dock(this);
        if(!receiverRegistered){registerReceiver(screenOff,new IntentFilter(Intent.ACTION_SCREEN_OFF),Context.RECEIVER_NOT_EXPORTED);receiverRegistered=true;}
    }
    @Override public void onAccessibilityEvent(AccessibilityEvent event) { /* No passive reads. */ }
    @Override public void onInterrupt(){end();}
    @Override public void onConfigurationChanged(Configuration conf){
        super.onConfigurationChanged(conf);
        if(valid(session)){resetTask();dock.fold();}
    }
    @Override public boolean onUnbind(Intent intent){end();if(current==this)current=null;return super.onUnbind(intent);}
    @Override public void onDestroy(){
        end();if(current==this)current=null;
        worker.shutdownNow();
        if(receiverRegistered){unregisterReceiver(screenOff);receiverRegistered=false;}
        super.onDestroy();
    }
    private boolean locked(){
        return getSystemService(KeyguardManager.class).isDeviceLocked()||!getSystemService(PowerManager.class).isInteractive();
    }
    void begin(){
        if(locked()||current!=this||session!=0)return;
        session=nextSession.incrementAndGet();extend();dock.fold();
        if(active())toast(this,"Tap the wing for controls. Hold to speak.");
    }
    void extend(){ui.removeCallbacks(expire);if(valid(session))ui.postDelayed(expire,600000);}
    void end(){
        session=0;resetTask();ui.removeCallbacksAndMessages(null);
        if(dock!=null)dock.clear();
        if(tts!=null){tts.shutdown();tts=null;ttsReady=false;}
        Brain.close();
    }
    void resetTask(){
        task++;queue.clear();Brain.stop();silence();invalidateNumbers();
    }
    private boolean live(int id){return id==task && valid(session) && !locked();}
    private void delay(long ms,Runnable next){int id=task;ui.postDelayed(()->{if(live(id))next.run();},ms);}
    void invalidateNumbers(){numbered=null;}
    void open(int mode,boolean speech,String initial){
        if(!valid(session)||locked())return;
        if(mode>0&&!Brain.available(this)){dock.message("Add the local AI model in Glide first. Voice and direct commands still work.");return;}
        extend();
        List<Screen.Target> saved=numbered;resetTask();numbered=saved;
        dock.clear();
        Intent i=Prompt.quick(this,speech,initial).putExtra("session",session).putExtra("mode",mode)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK|Intent.FLAG_ACTIVITY_EXCLUDE_FROM_RECENTS|Intent.FLAG_ACTIVITY_CLEAR_TASK);
        try{startActivity(i);}catch(Exception e){dock.message("Couldn’t open the input window. Reopen Glide and try again.");}
    }
    void promptCancelled(int s){if(valid(s))dock.menu();}
    void fromPrompt(int s,int mode,String input){
        if(!valid(s))return;
        delay(520,()->{
            if(mode==1)ask(input);
            else if(mode==2)guide(input,0);
            else command(input);
        });
    }
    void command(String raw){
        if(!valid(session)||locked())return;
        extend();List<Screen.Target> previous=numbered;
        resetTask();dock.unmark();
        List<Command> steps=Command.sequence(raw);
        if(steps.isEmpty()){dock.message("Try “Open YouTube”, “Tap Search” or “Scroll down”. For a question, choose Ask screen.");return;}
        if(steps.get(0).op==Op.TAP)numbered=previous;
        queue.addAll(steps);next();
    }
    private void next(){
        if(!live(task))return;
        if(queue.isEmpty()){dock.fold();return;}
        Command cmd=queue.removeFirst();
        if(cmd.op==Op.STOP){end();return;}
        if(Launch.direct(cmd.op)){
            if(Launch.volume(this,cmd)){complete(350);return;}
            int id=task;
            dock.pending("Finding the app…");
            worker.execute(()->{
                Intent intent;
                try{intent=Launch.intent(this,cmd);}catch(Exception e){intent=null;}
                final Intent target=intent;
                ui.post(()->{
                    if(!live(id))return;
                    if(target==null){fail("Couldn’t match a single app. Try its exact name.");return;}
                    try{startActivity(target.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));complete(1350);}
                    catch(Exception e){fail("No app could open this request.");}
                });
            });
            return;
        }
        switch(cmd.op){
            case HOME:global(GLOBAL_ACTION_HOME);return;
            case BACK:global(GLOBAL_ACTION_BACK);return;
            case RECENTS:global(GLOBAL_ACTION_RECENTS);return;
            case ASK:ask(cmd.arg);return;
            case GUIDE:guide(cmd.arg,0);return;
            case DOWN:case UP:case LEFT:case RIGHT:scan(s->scroll(s,cmd.op));return;
            case READ:scan(s->{
                if(s.lines.isEmpty()){fail("No accessible text. This may be an image, game or protected window.");return;}
                queue.clear();dock.reading("VISIBLE TEXT",s.visible(),true);
            });return;
            case NUMBERS:scan(this::number);return;
            case TYPE:case TAP:scan(s->choose(s,cmd));return;
            default:fail("Try a direct command or choose Guide me.");
        }
    }
    private void fail(String msg){resetTask();dock.message(msg);}
    private void complete(int wait){
        if(queue.isEmpty())dock.fold();
        else{dock.pending("Next command in a moment…");delay(wait,this::next);}
    }
    private void global(int which){
        if(performGlobalAction(which))complete(720);else fail("Android didn’t allow that navigation action.");
    }
    private void scan(Consumer<Screen> use){
        final int id=task;
        dock.pending("Reading visible controls…");
        worker.execute(()->{
            if(!live(id))return;
            Screen s=Screen.take(this);
            ui.post(()->{
                if(!live(id))return;
                if(!s.issue.isEmpty()){fail(s.issue);return;}
                use.accept(s);
            });
        });
    }
    private void scroll(Screen s,Op op){
        if((op==Op.DOWN||op==Op.UP)&&s.scroller!=null){
            try{if(s.scroller.performAction(op==Op.DOWN?AccessibilityNodeInfo.ACTION_SCROLL_FORWARD:AccessibilityNodeInfo.ACTION_SCROLL_BACKWARD)){
                complete(650);return;
            }}catch(Exception ignored){}
        }
        if(s.pkg.equals("com.android.settings")){fail("This list didn’t scroll. Try scrolling manually.");return;}
        Rect bounds=getSystemService(android.view.WindowManager.class).getCurrentWindowMetrics().getBounds();
        float w=bounds.width(),h=bounds.height();
        Path line=new Path();
        switch(op) {
            case UP:line.moveTo(w*.46f,h*.29f);line.lineTo(w*.46f,h*.70f);break;
            case DOWN:line.moveTo(w*.46f,h*.70f);line.lineTo(w*.46f,h*.29f);break;
            case LEFT:line.moveTo(w*.76f,h*.44f);line.lineTo(w*.23f,h*.44f);break;
            default:line.moveTo(w*.23f,h*.44f);line.lineTo(w*.76f,h*.44f);break;
        }
        GestureDescription gesture=new GestureDescription.Builder().addStroke(new GestureDescription.StrokeDescription(line,0,330)).build();
        dock.clear();int id=task;
        if(!dispatchGesture(gesture,new GestureResultCallback(){
            @Override public void onCompleted(GestureDescription g){if(live(id))complete(400);}
            @Override public void onCancelled(GestureDescription g){if(live(id))fail("Gesture cancelled.");}
        },ui))fail("This app didn’t accept a gesture.");
    }
    private void number(Screen s) {
        queue.clear();numbered=new ArrayList<>();
        for(Screen.Target t:s.controls)if(t.safe())numbered.add(t);
        if(numbered.isEmpty()){fail("No supported controls found.");return;}
        dock.numbers(numbered,false);
    }
    private void choose(Screen s,Command c) {
        Screen.Target selected;
        String value=null;
        if(c.op==Op.TYPE){
            selected=s.field();value=c.arg;
            if(selected==null){fail("Tap a regular text field in the app first. Passwords are excluded.");return;}
        }else if(numbered!=null && Command.norm(c.arg).matches("[0-9]{1,2}")){
            int n=Integer.parseInt(Command.norm(c.arg))-1;
            if(n<0||n>=numbered.size()){fail("Choose one of the numbers shown.");return;}
            selected=s.same(numbered.get(n));
        }else selected=s.find(c.arg);
        numbered=null;
        if(selected==null){fail("No unique matching button. Try Numbers, then “Tap 2”.");return;}
        if(!selected.safe()){fail("This action needs your direct touch. Use the app manually.");return;}
        propose(selected,value,null,0);
    }
    private void propose(Screen.Target chosen,String value,String goal,int step) {
        if(chosen.pkg.equals(getPackageName())){fail("Switch to the app you want to control first.");return;}
        if(chosen.pkg.equals("com.android.settings") && (chosen.edit || chosen.node.isCheckable())){
            fail("Change system switches and values manually.");return;
        }
        dock.review(chosen,value,()->scan(s->{
            Screen.Target target=s.same(chosen);
            if(target==null || !target.safe()){fail("The screen changed. Choose the control again.");return;}
            try{
                boolean success;
                if(value==null)success=target.node.performAction(AccessibilityNodeInfo.ACTION_CLICK);
                else {
                    if(!target.edit||target.node.isPassword()){fail("This field can’t be edited.");return;}
                    Bundle input=new Bundle();input.putCharSequence(AccessibilityNodeInfo.ACTION_ARGUMENT_SET_TEXT_CHARSEQUENCE,value);
                    success=target.node.performAction(AccessibilityNodeInfo.ACTION_SET_TEXT,input);
                }
                if(!success){fail("The app didn’t accept this action. Try it manually.");return;}
                if(goal!=null){dock.nextStep(goal,step+1);return;}
                complete(850);
            }catch(Exception e){fail("The control is no longer available. Try again.");}
        }));
    }
    private boolean model(){
        if(Brain.available(this))return true;
        fail("Add the local model on Glide’s home screen first.");return false;
    }
    private String thinking(){
        return Brain.installed(this)?"Thinking on this phone…":"Preparing the local model for first use…";
    }
    private void ask(String question){
        resetTask();extend();if(!model())return;
        scan(s->{
            if(s.lines.isEmpty()){fail("No visible text to use. Try another screen.");return;}
            int id=task;dock.pending(thinking());
            Brain.run(this,question,s.visible(),0,(ok,value)->{
                if(!live(id))return;
                if(ok)dock.reading("LOCAL AI",value,false);else fail(value);
            });
        });
    }
    void guide(String goal,int step){
        resetTask();extend();if(!model())return;
        scan(s->{
            List<Screen.Target> choices=new ArrayList<>();StringBuilder list=new StringBuilder();
            for(Screen.Target t:s.controls){
                if(!t.safe() || (t.pkg.equals("com.android.settings") && (t.node.isCheckable()||t.edit)))continue;
                choices.add(t);list.append(choices.size()).append(": ").append(Command.cap(t.label,50)).append('\n');
                if(list.length()>850||choices.size()>=24)break;
            }
            if(choices.isEmpty()){fail("No supported controls. You can scroll and try again.");return;}
            int id=task;dock.pending(thinking());
            Brain.run(this,goal,list.toString(),choices.size(),(ok,output)->{
                if(!live(id))return;
                if(!ok){fail(output);return;}
                int n;
                try{n=Integer.parseInt(output)-1;}catch(Exception e){n=-1;}
                if(n<0||n>=choices.size()){fail("No clear match. Try Numbers or a more specific goal.");return;}
                Screen.Target selected=choices.get(n);
                scan(fresh->{
                    Screen.Target t=fresh.same(selected);
                    if(t==null){fail("The screen changed. Try again.");return;}
                    propose(t,null,goal,step);
                });
            });
        });
    }
    void silence(){pendingText=null;if(tts!=null)tts.stop();}
    void speak(String value){
        extend();pendingText=value;
        if(tts==null){
            final int ticket=session;
            tts=new TextToSpeech(this,status->ui.post(()->{
                if(!valid(ticket)||tts==null)return;
                if(status!=TextToSpeech.SUCCESS){toast(this,"No offline voice available. Read the displayed text instead.");tts.shutdown();tts=null;return;}
                ttsReady=true;play();
            }));
        }else if(ttsReady)play();
    }
    private void play(){
        if(pendingText==null||tts==null)return;
        String language=telugu(this)?"te":"en";
        Voice choice=null;
        Set<Voice> available=tts.getVoices();
        if(available!=null)for(Voice v:available){
            if(v.isNetworkConnectionRequired()||!v.getLocale().getLanguage().equals(language)||(v.getFeatures()!=null&&v.getFeatures().contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED)))continue;
            choice=v;if("IN".equals(v.getLocale().getCountry()))break;
        }
        if(choice==null||tts.setVoice(choice)!=TextToSpeech.SUCCESS||tts.speak(pendingText,TextToSpeech.QUEUE_FLUSH,null,"glide")==TextToSpeech.ERROR)
            toast(this,"Install an offline "+(telugu(this)?"Telugu":"English")+" voice to hear this text.");
        pendingText=null;
    }
}

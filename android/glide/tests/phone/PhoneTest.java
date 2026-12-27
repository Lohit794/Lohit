package in.lohit.glide;
import android.view.accessibility.AccessibilityNodeInfo;import org.junit.*;import org.junit.runner.RunWith;
import org.robolectric.*;
import org.robolectric.annotation.*;
import android.app.*;import android.content.*;import android.graphics.*;import android.view.*;import android.widget.*;
import java.io.*;import java.util.*;
import static org.junit.Assert.*;
@RunWith(RobolectricTestRunner.class)
@Config(sdk=36, qualifiers="w393dp-h852dp-port-xxhdpi")
@GraphicsMode(GraphicsMode.Mode.NATIVE)
public class PhoneTest {
    static TextView find(View v,String label){
        if(v instanceof TextView && ((TextView)v).getText().toString().equals(label))return (TextView)v;
        if(v instanceof ViewGroup)for(int i=0;i<((ViewGroup)v).getChildCount();i++){TextView child=find(((ViewGroup)v).getChildAt(i),label);if(child!=null)return child;}
        return null;
    }
    static void capture(View v,String file)throws Exception{
        int w=1179,h=2556;
        v.measure(View.MeasureSpec.makeMeasureSpec(w,View.MeasureSpec.EXACTLY),View.MeasureSpec.makeMeasureSpec(h,View.MeasureSpec.EXACTLY));v.layout(0,0,w,h);
        Bitmap b=Bitmap.createBitmap(w,h,Bitmap.Config.ARGB_8888);Canvas c=new Canvas(b);v.draw(c);
        try(FileOutputStream f=new FileOutputStream(System.getProperty("glide.check.dir",".")+"/"+file+".png")){Bitmap.createScaledBitmap(b,590,1278,true).compress(Bitmap.CompressFormat.PNG,100,f);}
    }
    @Test public void phone()throws Exception{
        Home a=Robolectric.buildActivity(Home.class).setup().get();
        View v=((ViewGroup)a.findViewById(android.R.id.content)).getChildAt(0);
        assertNotNull(find(v,"Ask offline"));assertNotNull(find(v,"Enable controls"));assertNotNull(find(v,"Speak"));
        capture(v,"phone");
        find(v,"తెలుగు").performClick();assertTrue(Ui.telugu(a));
        assertNotNull(find(v,"యూట్యూబ్ తెరువు"));
        find(v,"English").performClick();assertFalse(Ui.telugu(a));
        find(v,"Open Settings").performClick();
        Intent i=Shadows.shadowOf(a).getNextStartedActivity();
        assertEquals("Open Settings",i.getStringExtra("initial"));
        Prompt p=Robolectric.buildActivity(Prompt.class,i).setup().get();
        View body=p.findViewById(android.R.id.content);
        assertNotNull(find(body,"Open Settings"));assertNotNull(find(body,"Run"));
        assertEquals(android.provider.Settings.ACTION_SETTINGS, Launch.intent(a,Command.parse("Open Settings")).getAction());
        assertTrue(Launch.intent(a,Command.parse("YouTube RRB maths")).getDataString().endsWith("RRB%20maths"));
        assertTrue(Launch.intent(a,Command.parse("Search for trains & buses")).getDataString().endsWith("trains%20%26%20buses"));
        assertTrue(Launch.intent(a,Command.parse("Maps Samalkot")).getDataString().endsWith("Samalkot"));
        find(v,"Enable controls").performClick();assertNotNull(org.robolectric.shadows.ShadowAlertDialog.getLatestAlertDialog());
    }
    private AccessibilityNodeInfo node(String title,boolean press) {
        AccessibilityNodeInfo n=AccessibilityNodeInfo.obtain();n.setPackageName("com.example.tasks");
        n.setText(title);n.setEnabled(true);n.setClickable(press);n.setVisibleToUser(true);n.setBoundsInScreen(new Rect(90,110,220,190));return n;
    }
    @Test public void screen()throws Exception{
        Controls c=Robolectric.buildService(Controls.class).create().get();
        c.onServiceConnected();c.begin();
        AccessibilityNodeInfo root=node("Test screen",false),button=node("Display",true),edit=node("Notes",true),manual=node("Delete",true);
        edit.setEditable(true);edit.setFocused(true);
        Shadows.shadowOf(root).addChild(button);Shadows.shadowOf(root).addChild(edit);Shadows.shadowOf(root).addChild(manual);
        Shadows.shadowOf(c).setRootInActiveWindow(root);
        Screen s=Screen.take(c);assertTrue(s.issue.isEmpty());assertEquals(3,s.controls.size());
        assertEquals("Notes",s.field().label);assertFalse(s.find("Delete").safe());assertEquals("Display",s.find("Displ").label);
        assertNotNull(Screen.take(c).same(s.find("Display")));
        assertTrue(s.visible().contains("Test screen"));
        AccessibilityNodeInfo pw=node("Private",true);pw.setPassword(true);Shadows.shadowOf(root).addChild(pw);
        s=Screen.take(c);assertFalse(s.issue.isEmpty());assertTrue(s.controls.isEmpty());assertTrue(s.lines.isEmpty());
        c.command("go home");assertEquals(1,Shadows.shadowOf(c).getGlobalActionsPerformed().size());
        c.end();c.onDestroy();
    }

    private View overlay(Controls c)throws Exception {
        java.lang.reflect.Field f=Controls.class.getDeclaredField("dock");f.setAccessible(true);
        java.lang.reflect.Field m=Dock.class.getDeclaredField("main");m.setAccessible(true);
        return (View)m.get(f.get(c));
    }
    private TextView until(Controls c,String label)throws Exception {
        for(int i=0;i<100;i++){
            Shadows.shadowOf(android.os.Looper.getMainLooper()).idle();
            TextView t=find(overlay(c),label);
            if(t!=null)return t;
            Thread.sleep(25);
        }
        throw new AssertionError("Missing "+label);
    }
    @Test public void actions()throws Exception{
        Controls c=Robolectric.buildService(Controls.class).create().get();
        c.onServiceConnected();c.begin();
        AccessibilityNodeInfo root=node("Demo",false),button=node("Display",true);
        Shadows.shadowOf(root).addChild(button);
        Shadows.shadowOf(c).setRootInActiveWindow(root);
        Shadows.shadowOf(button).setOnPerformActionListener((action,args)->true);
        c.command("tap Display");
        TextView yes=until(c,"Tap");assertTrue(Shadows.shadowOf(button).getPerformedActions().isEmpty());
        AccessibilityNodeInfo switched=node("Unrelated",true);
        Shadows.shadowOf(c).setRootInActiveWindow(switched);
        yes.performClick();until(c,"The screen changed. Choose the control again.");
        assertTrue(Shadows.shadowOf(button).getPerformedActions().isEmpty());assertTrue(Shadows.shadowOf(switched).getPerformedActions().isEmpty());
        Shadows.shadowOf(c).setRootInActiveWindow(root);
        c.command("tap Display");until(c,"Tap").performClick();
        for(int i=0;i<100&&Shadows.shadowOf(button).getPerformedActions().isEmpty();i++){
            Thread.sleep(25);Shadows.shadowOf(android.os.Looper.getMainLooper()).idle();
        }
        assertTrue(Shadows.shadowOf(button).getPerformedActions().contains(AccessibilityNodeInfo.ACTION_CLICK));
        AccessibilityNodeInfo field=node("Notes",true);
        field.setEditable(true);field.setFocused(true);
        Shadows.shadowOf(field).setOnPerformActionListener((action,args)->true);
        Shadows.shadowOf(c).setRootInActiveWindow(field);
        c.command("type hello");until(c,"Replace").performClick();
        for(int i=0;i<100&&Shadows.shadowOf(field).getPerformedActions().isEmpty();i++){
            Thread.sleep(25);Shadows.shadowOf(android.os.Looper.getMainLooper()).idle();
        }
        assertTrue(Shadows.shadowOf(field).getPerformedActions().contains(AccessibilityNodeInfo.ACTION_SET_TEXT));
        c.command("back then back");assertEquals(1,Shadows.shadowOf(c).getGlobalActionsPerformed().size());
        c.end();Shadows.shadowOf(android.os.Looper.getMainLooper()).idleFor(java.time.Duration.ofSeconds(3));assertEquals(1,Shadows.shadowOf(c).getGlobalActionsPerformed().size());
        c.onDestroy();
    }
    @Test public void voice()throws Exception {
        Home a=Robolectric.buildActivity(Home.class).setup().get();
        Controls c=Robolectric.buildService(Controls.class).create().get();
        c.onServiceConnected();c.begin();
        Ui.language(c,true);
        Ui.prefs(c).edit().putBoolean("fastVoice",true).apply();
        c.open(0,false,"");
        Intent i=Shadows.shadowOf(c).getNextStartedActivity();
        assertNotNull(i);
        Prompt p=Robolectric.buildActivity(Prompt.class,i).setup().get();
        find(p.findViewById(android.R.id.content),"మాట్లాడు").performClick();
        Intent speech=Shadows.shadowOf(p).getNextStartedActivityForResult().intent;
        assertEquals("te-IN",speech.getStringExtra(android.speech.RecognizerIntent.EXTRA_LANGUAGE));
        ArrayList<String> words=new ArrayList<>();words.add("వెనక్కి");
        p.onActivityResult(12,Activity.RESULT_OK,new Intent().putStringArrayListExtra(android.speech.RecognizerIntent.EXTRA_RESULTS,words));
        Shadows.shadowOf(android.os.Looper.getMainLooper()).idleFor(java.time.Duration.ofSeconds(1));
        assertEquals(1,Shadows.shadowOf(c).getGlobalActionsPerformed().size());c.onDestroy();
    }
    @Test public void service() throws Exception {
        Controls c=Robolectric.buildService(Controls.class).create().get();
        c.onServiceConnected();assertFalse(Controls.active());
        c.begin();assertTrue(Controls.active());
        c.command("gibberish");
        c.command("stop");assertFalse(Controls.active());
        c.begin();assertTrue(Controls.active());
        c.onInterrupt();assertFalse(Controls.active());c.onDestroy();
    }
}

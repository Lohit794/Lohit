package in.lohit.glide;

import android.graphics.Rect;
import android.os.*;
import android.view.accessibility.*;
import java.util.*;
import static in.lohit.glide.Command.*;

/** A bounded one-shot read. Traversal runs off the main thread, never on events. */
final class Screen {
    static final class Target {
        final Rect bounds;
        final String label,pkg;
        final int window;
        final boolean edit,focus;
        final AccessibilityNodeInfo node;
        Target(Screen s,AccessibilityNodeInfo n,String name,Rect r) {
            pkg=s.pkg;window=n.getWindowId();bounds=r;node=n;
            label=cap(clean(name),80);edit=n.isEditable();focus=n.isFocused();
        }
        boolean same(Target other) {
            return other!=null && pkg.equals(other.pkg) && window==other.window && label.equals(other.label) &&
                edit==other.edit && bounds.equals(other.bounds) && node.equals(other.node);
        }
        boolean safe() {return !manual(label) && !label.isEmpty();}
    }
    String pkg="",issue="";
    final List<Target> controls=new ArrayList<>();
    final Set<String> lines=new LinkedHashSet<>();
    AccessibilityNodeInfo scroller;
    private long end;
    private int visited;
    private static String val(CharSequence cs){return cs==null?"":cap(cs.toString(),250).trim();}
    private static String label(AccessibilityNodeInfo n){
        String name=val(n.getContentDescription());
        if(name.isEmpty())name=val(n.getText());
        if(name.isEmpty())name=val(n.getHintText());
        return name;
    }
    static Screen take(Controls service) {
        Screen s=new Screen();
        try {
            AccessibilityNodeInfo root=service.getRootInActiveWindow();
            if(root==null){s.issue="This app isn’t ready. Try again in a moment.";return s;}
            s.pkg=val(root.getPackageName());
            if(s.pkg.isEmpty()||privateApp(s.pkg)){s.issue="Private or system screen. Use it manually.";return s;}
            s.end=SystemClock.elapsedRealtime()+1800;
            s.visit(root,0);
            if(!s.issue.isEmpty()){s.controls.clear();s.lines.clear();s.scroller=null;}
        } catch(Exception e){s.issue="The screen changed. Please try again.";}
        return s;
    }
    private String visit(AccessibilityNodeInfo n,int depth){
        if(n==null || depth>24 || !issue.isEmpty())return "";
        if(++visited>340 || SystemClock.elapsedRealtime()>end)return "";
        if(!pkg.equals(val(n.getPackageName())))return "";
        boolean visible=n.isVisibleToUser();
        if(visible && n.isPassword()){issue="Password field detected. Use this screen manually.";return "";}
        String name=visible?label(n):"";
        if(visible && (privateLabel(name)||privateLabel(val(n.getHintText()))||privateLabel(val(n.getText())))){
            issue="This screen may be private. Use it manually.";return "";
        }
        if(!name.isEmpty() && lines.size()<70)lines.add(name);
        if(visible && n.isScrollable() && scroller==null)scroller=n;
        boolean target=visible && n.isEnabled() && (n.isClickable()||n.isEditable());
        String child="";
        for(int i=0;i<Math.min(100,n.getChildCount()) && visited<340 && issue.isEmpty();i++){
            if(SystemClock.elapsedRealtime()>end)break;
            String part=visit(n.getChild(i),depth+1);
            if(!part.isEmpty() && child.length()<65 && !part.equals(name))child=(child+" "+part).trim();
        }
        if(name.isEmpty())name=child;
        if(name.isEmpty()&&n.isEditable())name="Text field";
        if(target&&!name.isEmpty()&&controls.size()<36 && issue.isEmpty()) {
            Rect r=new Rect();n.getBoundsInScreen(r);
            if(!r.isEmpty())controls.add(new Target(this,n,name,r));
        }
        return name;
    }
    String visible(){return cap(String.join("\n",lines),2300);}
    Target same(Target previous){for(Target t:controls)if(t.same(previous))return t;return null;}
    Target field(){
        Target only=null;int count=0;
        for(Target t:controls)if(t.edit && t.safe()){if(t.focus)return t;only=t;count++;}
        return count==1?only:null;
    }
    Target find(String arg) {
        String q=norm(arg);
        if(q.isEmpty())return null;
        Target exact=null,partial=null;
        int ec=0,pc=0;
        for(Target t:controls) {
            String k=norm(t.label);
            if(k.equals(q)){exact=t;ec++;}
            else if(k.contains(q)){partial=t;pc++;}
        }
        return ec==1?exact:ec==0 && pc==1?partial:null;
    }
}

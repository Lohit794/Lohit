package in.lohit.glide;

import android.graphics.*;
import android.view.*;
import android.view.WindowManager.LayoutParams;
import android.widget.*;
import java.util.List;
import static in.lohit.glide.Ui.*;

final class Dock {
    private final Controls service;
    private final WindowManager wm;
    private View main,marks;
    private int x=-1,y=-1;
    private static final int PANEL=0xff245348;
    Dock(Controls c){service=c;wm=c.getSystemService(WindowManager.class);}
    private int dp(int n){return d(service,n);}
    private int width(){return wm.getCurrentWindowMetrics().getBounds().width();}
    private int height(){return wm.getCurrentWindowMetrics().getBounds().height();}
    private LayoutParams params(int w,int h){
        LayoutParams p=new LayoutParams(w,h,LayoutParams.TYPE_ACCESSIBILITY_OVERLAY,
            LayoutParams.FLAG_NOT_FOCUSABLE|LayoutParams.FLAG_NOT_TOUCH_MODAL|LayoutParams.FLAG_SECURE,PixelFormat.TRANSLUCENT);
        p.setTitle("Glide controls");p.gravity=Gravity.TOP|Gravity.LEFT;
        return p;
    }
    private void remove(View v){if(v!=null)try{wm.removeViewImmediate(v);}catch(RuntimeException ignored){}}
    void clear(){remove(main);main=null;unmark();}
    void unmark(){remove(marks);marks=null;}
    private void show(View view,LayoutParams p){
        remove(main);main=view;
        try{wm.addView(view,p);}catch(RuntimeException e){main=null;service.end();toast(service,"Unable to show controls. Reopen Glide.");}
    }
    void fold(){
        unmark();service.invalidateNumbers();
        Wing v=new Wing(service,false);
        v.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_YES);
        v.setContentDescription("Open Glide controls. Hold to speak.");v.setOnClickListener(t->menu());
        v.setOnLongClickListener(t->{service.open(0,true,"");return true;});
        v.setElevation(dp(5));v.setAlpha(.97f);
        LayoutParams p=params(dp(56),dp(56));
        int maxX=Math.max(0,width()-dp(60)),maxY=Math.max(0,height()-dp(144));
        p.x=x<0?Math.max(0,maxX-dp(12)):Math.min(x,maxX);p.y=y<0?(int)(maxY*.64f):Math.min(y,maxY);
        v.setOnTouchListener(new View.OnTouchListener() {
            float ax,ay;int ox,oy;boolean moved;
            private final Runnable hold=()->{if(!moved&&v==main&&Controls.active()){moved=true;v.performLongClick();}};
            public boolean onTouch(View touched,MotionEvent e){
                switch(e.getActionMasked()){
                case MotionEvent.ACTION_DOWN:ax=e.getRawX();ay=e.getRawY();ox=p.x;oy=p.y;moved=false;service.extend();v.postDelayed(hold,ViewConfiguration.getLongPressTimeout());return true;
                case MotionEvent.ACTION_MOVE:
                    float dx=e.getRawX()-ax,dy=e.getRawY()-ay;
                    if(Math.abs(dx)+Math.abs(dy)>dp(6))moved=true;
                    if(moved){
                        v.removeCallbacks(hold);
                        p.x=x=Math.max(0,Math.min(maxX,ox+(int)dx));p.y=y=Math.max(0,Math.min(maxY,oy+(int)dy));
                        try{wm.updateViewLayout(v,p);}catch(Exception ignored){}
                    }return true;
                case MotionEvent.ACTION_CANCEL:v.removeCallbacks(hold);return true;
                case MotionEvent.ACTION_UP:v.removeCallbacks(hold);if(!moved)touched.performClick();return true;
                default:return true;
                }
            }
        });
        show(v,p);
    }
    private TextView action(String title,Runnable fn){return small(service,title,PANEL,WHITE,fn);}
    private TextView primary(String title,Runnable fn){return small(service,title,LIME,DARK,fn);}
    private LinearLayout base(String title){
        LinearLayout box=stack(service,DARK,24,13);
        LinearLayout head=row(service);
        TextView heading=label(service,title,LIME);
        heading.setTextSize(12);weight(head,heading,1);
        head.addView(small(service,"  Stop  ",WARM,RED,service::end));
        add(box,head,0);
        return box;
    }
    private void panel(LinearLayout layout,boolean top) {
        if(!Controls.active())return;
        int w=Math.max(dp(160),Math.min(dp(344),width()-dp(24)));
        ScrollView holder=new ScrollView(service);holder.addView(layout);holder.setBackground(shape(service,DARK,24));holder.setClipToOutline(true);
        holder.measure(View.MeasureSpec.makeMeasureSpec(w,View.MeasureSpec.EXACTLY),View.MeasureSpec.makeMeasureSpec(Math.max(dp(100),height()-dp(125)),View.MeasureSpec.AT_MOST));
        LayoutParams p=params(w,holder.getMeasuredHeight());
        p.gravity=(top?Gravity.TOP:Gravity.BOTTOM)|Gravity.CENTER_HORIZONTAL;p.y=dp(14);
        show(holder,p);
    }
    private void three(LinearLayout box,View a,View b,View c){
        LinearLayout row=row(service);weight(row,a,1);gap(row,6);weight(row,b,1);gap(row,6);weight(row,c,1);add(box,row,7);
    }
    void menu(){
        service.resetTask();service.extend();unmark();
        LinearLayout box=base("GLIDE   /   "+(telugu(service)?"తెలుగు":"EN"));
        pair(box,primary("Speak",()->service.open(0,true,"")),action("Type",()->service.open(0,false,"")),9);
        three(box,action("Read",()->service.command("read")),action("Numbers",()->service.command("numbers")),action("Down ↓",()->service.command("down")));
        three(box,action("Back",()->service.command("back")),action("Home",()->service.command("home")),action("Up ↑",()->service.command("up")));
        pair(box,action("Ask screen",()->service.open(1,false,"")),action("Guide me",()->service.open(2,false,"")),7);
        pair(box,action(telugu(service)?"English":"తెలుగు",()->{language(service,!telugu(service));menu();}),action("Minimize",this::fold),7);
        panel(box,false);
    }
    void pending(String title) {
        unmark();LinearLayout b=base("GLIDE");
        add(b,text(service,title,15,WHITE,false),9);
        add(b,action("Cancel",this::menu),12);panel(b,false);
    }
    void message(String value) {
        unmark();LinearLayout box=base("GLIDE");
        add(box,text(service,value,15,WHITE,false),10);
        pair(box,action("Menu",this::menu),primary("Minimize",()->{service.resetTask();fold();}),14);panel(box,false);
    }
    void reading(String title,String value,boolean speak) {
        unmark();LinearLayout box=base(title);
        ScrollView scroll=new ScrollView(service);
        TextView output=text(service,value,16,WHITE,false);
        output.setLineSpacing(dp(4),1f);scroll.addView(output);
        int w=Math.min(dp(307),width()-dp(56));
        scroll.measure(View.MeasureSpec.makeMeasureSpec(Math.max(1,w),View.MeasureSpec.EXACTLY),View.MeasureSpec.makeMeasureSpec(dp(242),View.MeasureSpec.AT_MOST));
        gap(box,12);box.addView(scroll,F,scroll.getMeasuredHeight());
        if(!speak)add(box,text(service,"AI can make mistakes.",12,SUB,false),11);
        three(box,action("Read",()->service.speak(value)),action("Quiet",service::silence),primary("Done",this::menu));
        panel(box,false);
        if(speak)service.speak(value);
    }
    void numbers(List<Screen.Target> list,boolean top) {
        mark(list,null);
        LinearLayout b=base("SAY  “TAP 2”");
        three(b,primary("Speak",()->service.open(0,true,"")),action("Type",()->service.open(0,false,"")),action("Done",this::menu));
        add(b,action("Move panel",()->numbers(list,!top)),7);
        panel(b,top);
    }
    void review(Screen.Target t,String value,Runnable accept) {
        mark(null,t);LinearLayout b=base(value==null?"REVIEW TAP":"REVIEW TEXT");
        String details=value==null?"Tap “"+t.label+"”?":"Replace “"+t.label+"” with\n“"+value+"”?";
        add(b,text(service,details,16,WHITE,true),10);
        add(b,text(service,t.pkg,12,SUB,false),4);
        pair(b,action("Cancel",this::menu),primary(value==null?"Tap":"Replace",()->{service.extend();accept.run();}),13);
        panel(b,t.bounds.centerY()>height()/2);
    }
    void nextStep(String goal,int step) {
        unmark();LinearLayout b=base("GUIDE   /   "+step);
        add(b,text(service,Command.cap(goal,90),15,WHITE,true),8);
        pair(b,action("Done",this::menu),primary("Next step",()->service.guide(goal,step)),10);
        panel(b,false);
    }
    private void mark(List<Screen.Target> targets,Screen.Target focus){
        unmark();
        marks=new View(service){
            final Paint ink=new Paint(Paint.ANTI_ALIAS_FLAG);
            protected void onDraw(Canvas g){
                int[] offset=new int[2];getLocationOnScreen(offset);g.translate(-offset[0],-offset[1]);
                if(focus!=null){
                    RectF r=new RectF(focus.bounds);r.inset(-dp(1),-dp(1));
                    ink.setStyle(Paint.Style.STROKE);ink.setStrokeWidth(dp(5));ink.setColor(DARK);g.drawRoundRect(r,dp(9),dp(9),ink);
                    ink.setStrokeWidth(dp(3));ink.setColor(LIME);g.drawRoundRect(r,dp(9),dp(9),ink);return;
                }
                ink.setTextAlign(Paint.Align.CENTER);ink.setTypeface(Typeface.DEFAULT_BOLD);ink.setTextSize(dp(13));
                int radius=dp(13);
                for(int i=0;i<targets.size();i++){
                    Rect r=targets.get(i).bounds;
                    float cx=Math.max(radius,Math.min(getWidth()-radius,r.left+radius)),cy=r.centerY();
                    ink.setColor(DARK);g.drawCircle(cx,cy,radius,ink);ink.setColor(LIME);g.drawCircle(cx,cy,radius-dp(2),ink);
                    ink.setColor(DARK);g.drawText(""+(i+1),cx,cy-(ink.ascent()+ink.descent())/2,ink);
                }
            }
        };
        LayoutParams p=params(F,F);p.flags|=LayoutParams.FLAG_NOT_TOUCHABLE;
        try{wm.addView(marks,p);}catch(Exception e){marks=null;}
    }
}

package in.lohit.glide;
import android.app.*;
import android.content.*;
import android.graphics.*;
import android.graphics.drawable.*;
import android.view.*;
import android.widget.*;

final class Ui {
    static final int PAGE=0xfff4f6f2,INK=0xff13332e,DARK=0xff103a32, GREEN=0xff17614b,
            MUTED=0xff536862, LIME=0xffc6f881, SOFT=0xffe6eee7, WHITE=0xffffffff,
            SUB=0xffbad4c7, WARM=0xffffe4db, RED=0xff923827, LINE=0xffdce5dc;
    static final int F=-1,W=-2;
    static int d(Context c,int dp){return Math.round(dp*c.getResources().getDisplayMetrics().density);}
    static GradientDrawable shape(Context c,int bg,int r) {
        GradientDrawable g=new GradientDrawable();g.setCornerRadius(d(c,r));g.setColor(bg);return g;
    }
    static LinearLayout stack(Context c,int bg,int r,int p) {
        LinearLayout box=new LinearLayout(c);
        box.setOrientation(LinearLayout.VERTICAL);
        if(bg!=0)box.setBackground(shape(c,bg,r));
        pad(box,p,p,p,p);return box;
    }
    static LinearLayout row(Context c){
        LinearLayout box=stack(c,0,0,0);box.setOrientation(LinearLayout.HORIZONTAL);box.setGravity(Gravity.CENTER_VERTICAL);return box;
    }
    static void pad(View v,int a,int b,int c,int e){
        Context x=v.getContext();v.setPadding(d(x,a),d(x,b),d(x,c),d(x,e));
    }
    static void gap(LinearLayout parent,int amount){
        parent.addView(new Space(parent.getContext()),d(parent.getContext(),amount),d(parent.getContext(),amount));
    }
    static void add(LinearLayout box,View v,int top){
        if(top>0)gap(box,top);box.addView(v,new LinearLayout.LayoutParams(F,W));
    }
    static void weight(LinearLayout box,View v,float value){
        box.addView(v,new LinearLayout.LayoutParams(0,W,value));
    }
    static TextView text(Context c,String s,int sp,int color,boolean bold) {
        TextView v=new TextView(c);
        v.setText(s);v.setTextSize(sp);v.setTextColor(color);
        v.setTypeface(Typeface.create(bold?"sans-serif-medium":"sans-serif",Typeface.NORMAL));
        v.setIncludeFontPadding(false);v.setLineSpacing(d(c,2),1);v.setGravity(Gravity.CENTER_VERTICAL);
        return v;
    }
    static TextView label(Context c,String s,int color){
        TextView t=text(c,s,11,color,true);t.setLetterSpacing(.12f);return t;
    }
    static TextView btn(Context c,String title,int bg,int fg,Runnable action){
        TextView b=text(c,title,15,fg,true);
        b.setGravity(Gravity.CENTER);pad(b,12,10,12,10);b.setMinHeight(d(c,48));
        b.setBackground(new RippleDrawable(android.content.res.ColorStateList.valueOf(0x28000000),shape(c,bg,17),null));
        b.setFocusable(true);b.setOnClickListener(v->action.run());
        b.setAccessibilityDelegate(new View.AccessibilityDelegate(){
            public void onInitializeAccessibilityNodeInfo(View v,android.view.accessibility.AccessibilityNodeInfo n){
                super.onInitializeAccessibilityNodeInfo(v,n);n.setClassName("android.widget.Button");
            }
        });
        return b;
    }
    static TextView small(Context c,String title,int bg,int fg,Runnable action){
        TextView t=btn(c,title,bg,fg,action);t.setTextSize(14);pad(t,5,7,5,7);t.setMinHeight(d(c,44));return t;
    }
    static void pair(LinearLayout p,View a,View b,int top) {
        LinearLayout line=row(p.getContext());
        weight(line,a,1);gap(line,8);weight(line,b,1);add(p,line,top);
    }
    static void toast(Context c,String s){Toast.makeText(c,s,Toast.LENGTH_SHORT).show();}
    static SharedPreferences prefs(Context c){return c.getSharedPreferences("prefs",Context.MODE_PRIVATE);}
    static boolean telugu(Context c){return prefs(c).getBoolean("te",false);}
    static void language(Context c,boolean telugu){prefs(c).edit().putBoolean("te",telugu).apply();}
    static String languageTag(Context c){return telugu(c)?"te-IN":"en-IN";}
    static void info(Activity a,String title,String body){
        if(!a.isFinishing()&&!a.isDestroyed())new AlertDialog.Builder(a).setTitle(title).setMessage(body).setPositiveButton("OK",null).show();
    }
    static class Wing extends View {
        private final boolean art;
        private final Paint p=new Paint(Paint.ANTI_ALIAS_FLAG);
        Wing(Context c,boolean art){super(c);this.art=art;setImportantForAccessibility(IMPORTANT_FOR_ACCESSIBILITY_NO);}
        @Override protected void onDraw(Canvas g) {
            super.onDraw(g);float w=getWidth(),h=getHeight();
            float x=art?w*.8f:w/2,y=art?d(getContext(),65):h/2,r=art?Math.min(w*.125f,d(getContext(),42)):w*.5f;
            if(art){
                p.setStyle(Paint.Style.STROKE);p.setStrokeWidth(d(getContext(),1));
                p.setColor(0x403dac86);
                for(int i=0;i<11;i++){
                    Path wave=new Path();wave.moveTo(w*(.24f+i*.045f),h*1.24f);
                    wave.cubicTo(w*(.66f+i*.025f),h*(.68f-i*.019f),w*(.52f+i*.03f),h*(.23f-i*.02f),w*(.91f+i*.026f),-h*.2f);
                    g.drawPath(wave,p);
                }
                p.setColor(0x7374d0a2);g.drawCircle(x,y,r*1.18f,p);
            }
            p.setStyle(Paint.Style.FILL);p.setColor(art?LIME:DARK);g.drawCircle(x,y,r,p);
            g.save();g.translate(x-r,y-r);g.scale(2*r/100,2*r/100);
            Path wing=new Path();wing.moveTo(19,52);wing.lineTo(79,23);wing.lineTo(52,80);wing.lineTo(44,58);wing.lineTo(64,38);wing.lineTo(41,54);wing.close();
            p.setColor(art?DARK:LIME);g.drawPath(wing,p);
            Path trail=new Path();trail.moveTo(28,60);trail.lineTo(39,62);trail.lineTo(42,72);trail.lineTo(23,78);trail.close();
            p.setColor(art?0xff4b895d:0xff64be98);g.drawPath(trail,p);
            g.restore();
        }
    }
}

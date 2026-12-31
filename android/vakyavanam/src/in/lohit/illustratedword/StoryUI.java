package in.lohit.illustratedword;

import android.app.*;
import android.content.*;
import android.content.res.*;
import android.graphics.*;
import android.graphics.drawable.*;
import android.os.*;
import android.text.*;
import android.util.*;
import android.view.*;
import android.view.inputmethod.*;
import android.widget.*;
import java.util.Locale;

abstract class StoryUI extends Activity {
    static final int FILL=-1,WRAP=-2;
    static final int PINE=0xff193f34, GREEN=0xff1b6047, HONEY=0xffffda81, PAPER=0xfffffbed, WHITE=0xfffffef4, SAGE=0xffe1eddf, MUTED=0xff596e5d, BROWN=0xff89632c, INK=0xff28271f, SOFT=0xfff1efdf, HAIR=0x24556051, CLEAR=0, AMBER=0xff9d5528;
    FrameLayout root,main;
    SharedPreferences prefs;
    Bible db;
    boolean te;
    Handler ui=new Handler(Looper.getMainLooper());
    Typeface serif,display,regular,bold,teRegular,teBold,teSerif;
    int safeT,safeB,safeL,safeR,W,H;
    int dp(float v){return Math.round(getResources().getDisplayMetrics().density*v);}
    int unit(double number){return (int)Math.round(number/getResources().getDisplayMetrics().density);}
    String t(String a,String b){return te?a:b;}
    Typeface body(){return te?teSerif:serif;}
    Typeface normal(){return te?teRegular:regular;}
    Typeface heavy(){return te?teBold:bold;}
    Typeface titleFont(){return te?teBold:display;}
    Typeface font(String file){return Typeface.createFromAsset(getAssets(),"fonts/"+file+".ttf");}
    boolean landscape(){return W>H&&H<600;}
    void setup(){
        prefs=getSharedPreferences("reading",MODE_PRIVATE);
        te=prefs.getBoolean("te",true);
        db=new Bible(getAssets());
        regular=font("Nunito_400Regular"); bold=font("Nunito_700Bold"); display=font("Fraunces_700Bold");serif=font("Lora_400Regular");
        teRegular=font("NotoSansTelugu-Regular");teBold=font("NotoSansTelugu-Bold");teSerif=font("NotoSerifTelugu-Regular");
        Window win=getWindow();
        if(Build.VERSION.SDK_INT>=30)win.setDecorFitsSystemWindows(false);
        else win.getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE|View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);
        win.setStatusBarColor(Color.TRANSPARENT);
        root=new FrameLayout(this);root.setBackgroundColor(0xff194735);
        main=new FrameLayout(this);root.addView(main,new FrameLayout.LayoutParams(FILL,FILL));
        setContentView(root);
        root.setOnApplyWindowInsetsListener((v,insets)->{
            int l=0,r=0,u=0,b=0;
            if(Build.VERSION.SDK_INT>=30){
                Insets z=insets.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
                l=z.left;u=z.top;r=z.right;b=z.bottom;
            }else{
                u=insets.getSystemWindowInsetTop();l=insets.getSystemWindowInsetLeft();
                r=insets.getSystemWindowInsetRight();
            }
            boolean change=l!=safeL||r!=safeR||u!=safeT||b!=safeB;
            safeL=l;safeT=u;safeR=r;safeB=b;
            if(change&&root.getWidth()>0)layoutChange();
            return insets;
        });
        root.addOnLayoutChangeListener((v,l,t,r,b,ll,tt,rr,bb)->{
            if((r-l!=rr-ll||b-t!=bb-tt)&&r>l&&b>t)layoutChange();
        });
        root.requestApplyInsets();
    }
    abstract void layoutChange();
    void dimensions(){
        W=unit(root.getWidth()-safeL-safeR);
        H=unit(root.getHeight()-safeT-safeB);
    }
    void pad(View v,int l,int u,int r,int b){v.setPadding(dp(l),dp(u),dp(r),dp(b));}
    void pad(View v,int d){pad(v,d,d,d,d);}
    LinearLayout row(){
        LinearLayout l=new LinearLayout(this);
        l.setOrientation(LinearLayout.HORIZONTAL);l.setGravity(Gravity.CENTER_VERTICAL);
        l.setBaselineAligned(false);return l;
    }
    LinearLayout col(){
        LinearLayout l=new LinearLayout(this);l.setOrientation(LinearLayout.VERTICAL);
        l.setGravity(Gravity.START);return l;
    }
    int size(int n){return n<=0?n:dp(n);}
    <T extends View> T add(LinearLayout box,T v,int w,int h,float wt){
        box.addView(v,new LinearLayout.LayoutParams(size(w),size(h),wt));return v;
    }
    <T extends View> T add(LinearLayout box,T v,int w,int h){return add(box,v,w,h,0);}
    <T extends View> T add(LinearLayout box,T v){return add(box,v,FILL,WRAP);}
    <T extends View> T attach(FrameLayout box,T v,int w,int h,int gravity,int left,int top,int right,int bottom){
        FrameLayout.LayoutParams params=new FrameLayout.LayoutParams(size(w),size(h),gravity);
        params.setMargins(dp(left),dp(top),dp(right),dp(bottom));
        box.addView(v,params);return v;
    }
    void gap(LinearLayout b,int n){
        if(b.getOrientation()==LinearLayout.VERTICAL)add(b,new Space(this),FILL,n);else add(b,new Space(this),n,1);
    }
    GradientDrawable fill(int color,int radius){
        GradientDrawable g=new GradientDrawable();g.setColor(color);g.setCornerRadius(dp(radius));return g;
    }
    void bg(View v,int color,int radius){v.setBackground(fill(color,radius));}
    void clip(View v,int radius){bg(v,0xffd7dfc2,radius);v.setClipToOutline(true);}
    void tap(View v,String desc,int color,int radius,Runnable f){
        v.setContentDescription(desc);v.setFocusable(true);
        GradientDrawable mask=fill(Color.WHITE,radius);
        v.setBackground(new RippleDrawable(ColorStateList.valueOf(0x30458461),fill(color,radius),mask));
        v.setOnClickListener(x->f.run());
    }
    TextView label(CharSequence s,float sp,int color,Typeface font){
        TextView v=new TextView(this);
        v.setTextColor(color);v.setTypeface(font);v.setTextSize(TypedValue.COMPLEX_UNIT_SP,sp);
        v.setTextLocale(te?new Locale("te","IN"):Locale.US);
        v.setIncludeFontPadding(false);v.setText(s);
        v.setGravity(Gravity.CENTER_VERTICAL|Gravity.START);v.setLineSpacing(dp(te?2:1),1.03f);return v;
    }
    TextView label(String s,float sz){return label(s,sz,PINE,heavy());}
    void limit(TextView v,int n){v.setMaxLines(n);v.setEllipsize(TextUtils.TruncateAt.END);}
    TextView center(String s,float sz,int color,Typeface font){
        TextView v=label(s,sz,color,font);v.setGravity(Gravity.CENTER);return v;
    }
    TextView chip(String s,boolean on,Runnable f){
        TextView v=center(s,te?14:15,on?WHITE:PINE,heavy());pad(v,8,6,8,6);limit(v,2);
        tap(v,s,on?GREEN:SOFT,34,f);v.setSelected(on);v.setMinHeight(dp(43));return v;
    }
    ImageView picture(String path){return picture(path,0);}
    ImageView picture(String path,int width){
        ImageView v=new ImageView(this);v.setScaleType(ImageView.ScaleType.CENTER_CROP);
        v.setImageBitmap(db.image(path,width));return v;
    }
    ImageView icon(String name,int color){
        ImageView v=new ImageView(this);imageIcon(v,name,color);return v;
    }
    void imageIcon(ImageView v,String name,int color){
        v.setScaleType(ImageView.ScaleType.FIT_CENTER);v.setImageBitmap(db.image("icons/"+name+".png"));
        if(color!=0)v.setColorFilter(color,PorterDuff.Mode.SRC_IN);
        else v.clearColorFilter();
    }
    ImageView circle(String name,String desc,int side,int inner,int ink,int color,Runnable f){
        ImageView v=icon(name,ink);pad(v,(side-inner)/2);tap(v,desc,color,side,f);return v;
    }
    LinearLayout action(String icon,String caption,int fg,int color,int radius,Runnable f){
        LinearLayout l=row();l.setGravity(Gravity.CENTER);pad(l,10,5,10,5);
        if(icon!=null)add(l,icon(icon,fg),19,19);
        if(caption!=null){
            if(icon!=null)gap(l,6);
            TextView text=center(caption,te?14:15,fg,heavy());limit(text,1);
            add(l,text,WRAP,WRAP);
        }
        tap(l,caption,color,radius,f);return l;
    }
    TextView note(String s){
        TextView v=label(s,te?15:16,INK,normal());
        v.setLineSpacing(dp(te?5:4),1.08f);return v;
    }
    View line(LinearLayout box){
        View v=new View(this);v.setBackgroundColor(HAIR);return add(box,v,FILL,1);
    }
    ScrollView scroll(LinearLayout contents){
        ScrollView s=new ScrollView(this);s.setOverScrollMode(View.OVER_SCROLL_IF_CONTENT_SCROLLS);
        s.setVerticalScrollBarEnabled(false);s.addView(contents,new FrameLayout.LayoutParams(FILL,WRAP));return s;
    }
    void fade(View v){v.setAlpha(0);v.animate().alpha(1).setDuration(180).start();}
    void toast(String message){Toast.makeText(this,message,Toast.LENGTH_SHORT).show();}
    void hideKeyboard(){
        InputMethodManager m=(InputMethodManager)getSystemService(INPUT_METHOD_SERVICE);
        if(m!=null)m.hideSoftInputFromWindow(root.getWindowToken(),0);
    }
    static final class CapLayout extends LinearLayout{
        int maxHeight;
        CapLayout(Context c){super(c);setOrientation(VERTICAL);}
        protected void onMeasure(int w,int h){
            int px=MeasureSpec.getSize(h);
            super.onMeasure(w,MeasureSpec.makeMeasureSpec(Math.min(px,maxHeight),MeasureSpec.AT_MOST));
        }
    }
}

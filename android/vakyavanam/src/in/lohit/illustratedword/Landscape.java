package in.lohit.illustratedword;

import android.animation.ValueAnimator;
import android.content.Context;
import android.graphics.*;
import android.os.SystemClock;
import android.view.*;
import android.widget.*;
import java.util.ArrayList;
import java.util.List;
import org.json.*;

final class Landscape extends FrameLayout {
    interface Events { void spot(int index); void page(int direction); void toggle(); }
    private final float density;
    private final Paint p=new Paint(Paint.ANTI_ALIAS_FLAG|Paint.FILTER_BITMAP_FLAG|Paint.DITHER_FLAG);
    private final Paint particle=new Paint(Paint.ANTI_ALIAS_FLAG);
    private final RectF rect=new RectF();
    private final List<PointF> marks=new ArrayList<>();
    private Bitmap image,star,previous;
    private Shader shade;
    private int focus=50,lastFocus=50;
    private final GestureDetector gestures;
    private long start,transition;
    private final Events events;
    private boolean motion=true,visible=true;
    private int safeTop=0;
    Landscape(Context ctx, Bible bible, Events events){
        super(ctx);
        setWillNotDraw(false);
        this.events=events;
        density=getResources().getDisplayMetrics().density;
        star=bible.image("icons/spark.png");
        gestures=new GestureDetector(ctx,new GestureDetector.SimpleOnGestureListener(){
            public boolean onDown(android.view.MotionEvent e){return true;}
            public boolean onSingleTapConfirmed(android.view.MotionEvent e){events.toggle();return true;}
            public boolean onFling(android.view.MotionEvent a,android.view.MotionEvent b,float x,float y){
                if(a==null||b==null)return false;
                float dx=b.getX()-a.getX(),dy=b.getY()-a.getY();
                if(Math.abs(dx)>density*46&&Math.abs(dx)>Math.abs(dy)*1.5f){events.page(dx>0?-1:1);return true;}
                return false;
            }
        });
        start=SystemClock.uptimeMillis();
        setBackgroundColor(0xff27543e);
    }
    public boolean onTouchEvent(MotionEvent e){return gestures.onTouchEvent(e);}
    void setScene(Bible db,Bible.Chapter c,boolean move,boolean stars,int top){
        safeTop=top;
        motion=move && ValueAnimator.areAnimatorsEnabled();
        Bitmap next=db.image(c.art.optString("image_url"));
        if(image!=next){
            previous=motion?image:null; lastFocus=focus; image=next;
            start=transition=SystemClock.uptimeMillis();
        }
        if(!motion)previous=null;
        focus=c.art.optInt("focus",50);
        removeAllViews();marks.clear();
        if(stars)for(int k=0;k<c.spots.length();k++){
            JSONArray spot=c.spots.optJSONArray(k);
            final int index=k;
            marks.add(new PointF((float)spot.optDouble(0)/100,(float)spot.optDouble(1)/100));
            Beacon button=new Beacon(getContext());
            button.setContentDescription(c.spot(k,0));
            button.setFocusable(true);
            button.setOnClickListener(v->events.spot(index));
            int side=Math.round(54*density);
            addView(button,new FrameLayout.LayoutParams(side,side));
        }
        requestLayout();invalidate();
    }
    protected void onSizeChanged(int w,int h,int oldW,int oldH){
        super.onSizeChanged(w,h,oldW,oldH);
        shade=new LinearGradient(0,0,0,Math.max(1,h),new int[]{0xa200211d,0x25112e20,0x00000000,0x00000000,0x33132c23,0xd216352c},new float[]{0,.155f,.32f,.62f,.82f,1},Shader.TileMode.CLAMP);
    }
    private void place(Bitmap source,int focal,float t){
        int w=getWidth(),h=getHeight();
        float mag=Math.max((float)w/source.getWidth(),(float)h/source.getHeight())*(1+.064f*t);
        float b=mag*source.getWidth(),d=mag*source.getHeight();
        float left=(w-b)*Math.min(1,Math.max(0,focal/100f+.008f*t));
        float y=(h-d)*.32f;
        rect.set(left,y,left+b,y+d);
    }
    void running(boolean active){visible=active;invalidate();}
    protected void onDraw(Canvas c){
        super.onDraw(c);
        if(image==null)return;
        long now=SystemClock.uptimeMillis();
        float t=motion?(float)(.5-.5*Math.cos((now-start)*Math.PI/24500)):0;
        if(previous!=null && now-transition<500){
            place(previous,lastFocus,t);c.drawBitmap(previous,null,rect,p);
            p.setAlpha((int)((now-transition)*255/500));
        }else previous=null;
        place(image,focus,t);c.drawBitmap(image,null,rect,p);p.setAlpha(255);
        for(int i=0;i<getChildCount();i++){
            PointF q=marks.get(i);Beacon b=(Beacon)getChildAt(i);
            float x=rect.left+q.x*rect.width(), y=rect.top+q.y*rect.height();
            boolean fits=x>=17*density&&x<=getWidth()-17*density&&y>safeTop+42*density&&y<getHeight()-40*density;
            if(marks.size()==1){
                fits=true;
                x=Math.max(density*27,Math.min(x,getWidth()-27*density));
                y=Math.max(safeTop+30*density,Math.min(y,getHeight()-53*density));
            }
            b.setVisibility(fits?VISIBLE:INVISIBLE);
            if(!fits)continue;
            b.setTranslationX(x-27*density);b.setTranslationY(y-27*density);
            b.pulse=motion?((now-start+580*i)%3200)/3200f:.3f;
            b.invalidate();
        }
        if(motion)for(int i=0;i<18;i++){
            float u=((now-start+i*1079)%(6900+390*i))/(6900f+390*i);
            float x=getWidth()*((i*39%97)/100f+.11f*u), y=getHeight()*(.97f-((i*67)%73)/100f-.22f*u);
            int a=(int)(Math.sin(Math.PI*u)*173);
            particle.setColor(Color.argb(a,255,249,179));c.drawCircle(x,y,density*(i%3+.94f)*.73f,particle);
        }
        particle.setAlpha(255);particle.setShader(shade);c.drawRect(0,0,getWidth(),getHeight(),particle);particle.setShader(null);
        if(visible&&motion&&isShown())postInvalidateDelayed(42);
    }
    private class Beacon extends View{
        float pulse;
        Paint pen=new Paint(Paint.ANTI_ALIAS_FLAG|Paint.FILTER_BITMAP_FLAG);
        RectF dst=new RectF(18,18,36,36);
        Beacon(Context ctx){super(ctx);}
        protected void onDraw(Canvas canvas){
            canvas.save();canvas.scale(density,density);
            pen.setStyle(Paint.Style.FILL);pen.setColor(0x77ffdb70);canvas.drawCircle(27,27,21,pen);
            pen.setStyle(Paint.Style.STROKE);pen.setStrokeWidth(1.4f);
            pen.setColor(Color.argb((int)(220*(1-pulse)),255,254,206));canvas.drawCircle(27,27,18+9*pulse,pen);
            pen.setStyle(Paint.Style.FILL);pen.setColor(isPressed()?0xffca8c28:0xffffbd43);canvas.drawCircle(27,27,15,pen);
            pen.setColor(0xfffffdf4);pen.setStyle(Paint.Style.STROKE);pen.setStrokeWidth(2.1f);canvas.drawCircle(27,27,15.5f,pen);
            canvas.drawBitmap(star,null,dst,pen);canvas.restore();
        }
    }
}

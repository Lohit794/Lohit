package in.lohit.illustratedword;
import android.view.*;
import android.os.*;
import android.graphics.*;
import android.widget.*;
import android.content.res.AssetFileDescriptor;
import java.io.*;
import java.util.*;
import static org.junit.Assert.*;
import org.junit.*;
import org.junit.runner.RunWith;
import org.robolectric.*;
import org.robolectric.annotation.*;
import org.robolectric.android.controller.ActivityController;

@RunWith(RobolectricTestRunner.class)
@Config(sdk=35,qualifiers="w393dp-h852dp-xxhdpi")
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@LooperMode(LooperMode.Mode.PAUSED)
public class BibleTest {
    static void idle(){Shadows.shadowOf(Looper.getMainLooper()).idle();}
    static void snap(ReaderActivity a,String name)throws Exception{
        idle();
        int w=a.root.getWidth(),h=a.root.getHeight();
        assertTrue(w>0&&h>0);
        a.root.measure(View.MeasureSpec.makeMeasureSpec(w,View.MeasureSpec.EXACTLY),View.MeasureSpec.makeMeasureSpec(h,View.MeasureSpec.EXACTLY));
        a.root.layout(0,0,w,h);
        Bitmap pic=Bitmap.createBitmap(w,h,Bitmap.Config.ARGB_8888);
        a.root.draw(new Canvas(pic));
        File f=new File(System.getProperty("screens","apkQA"),"screen-"+name+".png");
        if(f.getParentFile().isDirectory())
        try(OutputStream stream=new FileOutputStream(f)){pic.compress(Bitmap.CompressFormat.PNG,95,stream);}
        pic.recycle();
    }
    @Test public void reading()throws Exception{
        try(ActivityController<ReaderActivity> flow=Robolectric.buildActivity(ReaderActivity.class).setup()){
            ReaderActivity a=flow.get();idle();
            assertEquals("in.lohit.illustratedword",a.getPackageName());
            assertEquals(35,a.getApplicationInfo().targetSdkVersion);
            assertTrue(a.te);assertTrue(a.verses.getText().toString().contains("ఆదియందు"));
            assertEquals(31,a.chapter.len());assertEquals(3,a.art.getChildCount());
            snap(a,"te");
            a.art.getChildAt(1).performClick();assertEquals("fact",a.panel);snap(a,"fact");a.onBackPressed();
            assertNull(a.overlay);
            a.next.performClick();assertTrue(a.index>0);a.prev.performClick();assertEquals(0,a.index);
            a.select(10,false);a.mark.performClick();assertTrue(a.marks.contains("0/1/11"));
            a.switchLanguage();assertFalse(a.te);assertEquals(11,a.chapter.number(a.index));snap(a,"en");
            a.books(0);snap(a,"books");a.chapters(0);snap(a,"chapters");a.closePanel();
            a.jump(42,3,16,true);assertEquals("John 3",a.chapter.name);assertEquals(16,a.chapter.number(a.index));
            a.switchLanguage();assertEquals("యోహాను 3",a.chapter.name);snap(a,"john");
            a.settings();snap(a,"prefs");a.saved();snap(a,"saved");a.closePanel();
            flow.recreate();idle();a=flow.get();assertTrue(a.te);assertEquals(42,a.chapter.b);assertEquals(16,a.chapter.number(a.index));
            assertTrue(a.marks.contains("0/1/11"));
            a.expanded=true;a.jump(0,50,1,false);a.page(1);assertEquals(1,a.chapter.b);assertEquals(1,a.chapter.n);a.page(-1);assertEquals(50,a.chapter.n);
            a.videos();snap(a,"stories");a.play(2);snap(a,"movie");
            assertNotNull(a.cinema);assertEquals(2,a.cinema.which);
            a.onBackPressed();assertEquals("videos",a.panel);a.onBackPressed();assertEquals("",a.panel);
            a.toggleMark();a.toggleMark();
        }
    }
    @Test @Config(qualifiers="w320dp-h610dp-xhdpi") public void compact()throws Exception{
        try(ActivityController<ReaderActivity> flow=Robolectric.buildActivity(ReaderActivity.class).setup()){
            ReaderActivity a=flow.get();idle();a.jump(0,1,1,false);snap(a,"small");assertTrue(a.verses.getHeight()>0);
            a.switchLanguage();snap(a,"small-en");a.switchLanguage();a.chapters(0);snap(a,"small-chapters");
            a.videos();snap(a,"small-stories");a.library.switchMode();snap(a,"small-topics");a.play(1);snap(a,"small-movie");
        }
    }
    @Test @Config(qualifiers="w810dp-h370dp-land-xhdpi") public void landscape()throws Exception{
        try(ActivityController<ReaderActivity> flow=Robolectric.buildActivity(ReaderActivity.class).setup()){
            ReaderActivity a=flow.get();idle();
            assertTrue(a.W>a.H);snap(a,"wide");
            a.play(0);snap(a,"wide-movie");
            assertEquals(View.GONE,a.cinema.playerButtons.getVisibility());
            a.cinema.full.performClick();snap(a,"wide-exit");
            assertEquals(View.VISIBLE,a.cinema.playerButtons.getVisibility());
            a.cinema.full.performClick();assertEquals(View.GONE,a.cinema.playerButtons.getVisibility());
        }
    }
    @Test public void packageAssets()throws Exception{
        Bible db=new Bible(RuntimeEnvironment.getApplication().getAssets());
        int chapters=0,en=0,te=0;Set<String> links=new HashSet<>();
        for(int b=0;b<66;b++){
            assertNotNull(db.image("covers/"+db.code(b)+".webp"));
            for(int n=1;n<=db.count(b);n++){
                Bible.Chapter x=new Bible.Chapter(db,b,n,false);
                Bible.Chapter y=new Bible.Chapter(db,b,n,true);
                chapters++;en+=x.len();te+=y.len();
                assertTrue(x.len()>0&&y.len()>0);
                if(b==0){
                    assertTrue(x.spots.length()>0);links.add(x.art.getString("image_url"));
                    assertNotNull(db.image(x.art.getString("image_url")));
                    assertFalse(y.spot(0,0).isEmpty());
                }
                assertEquals((Integer)y.len(),y.pages(130).get(y.pages(130).size()-1));
            }
        }
        assertEquals(50,links.size());assertEquals(1189,chapters);assertEquals(31098,en);assertEquals(31102,te);
        assertTrue(new Bible.Chapter(db,13,35,true).words(26).contains("సమస్త"));
        assertTrue(new Bible.Chapter(db,18,77,true).words(12).contains("పరిశుద్ధమైనది"));
        assertTrue(new Bible.Chapter(db,57,13,true).words(24).contains("కృప"));
        assertEquals(88,db.films.length());
        Set<Integer> order=new HashSet<>(),allbooks=new HashSet<>();
        int f=0;
        for(int i=0;i<db.films.length();i++){
            order.add(f);f=db.next(f);
            String id=db.films.getJSONObject(i).getString("id");
            int b=db.films.getJSONObject(i).getInt("book"),n=db.films.getJSONObject(i).getInt("chapter");
            allbooks.add(b);
            assertEquals(i,db.nearby(b,n));
            assertTrue(db.length(i)==18000||db.length(i)==30000);
            try(AssetFileDescriptor fd=db.assets.openFd("films/"+id+".mp4")){assertTrue(fd.getLength()>280000L);}
            for(int k=0;k<db.films.getJSONObject(i).getJSONArray("frames").length();k++){
                assertTrue(db.lines(i,k,true).length()>5);assertTrue(db.lines(i,k,false).length()>5);
            }
        }
        assertEquals(88,order.size());assertEquals(0,f);assertEquals(66,allbooks.size());
        for(String name:new String[]{"vocoder","flow_decoder","text_encoder"}){
            try(AssetFileDescriptor fd=db.assets.openFd("telugu/onnx/"+name+".onnx")){assertTrue(fd.getLength()>16000000L);}
        }
    }
    @Test public void newReader()throws Exception{
        try(ActivityController<ReaderActivity> flow=Robolectric.buildActivity(ReaderActivity.class).setup()){
            ReaderActivity a=flow.get();idle();a.videos();
            assertEquals(88,a.library.matches("",0).size());
            assertEquals(50,a.library.matches("",1).size());
            assertEquals(38,a.library.matches("",2).size());
            for(int n:a.library.matches("",1))assertTrue(a.db.films.getJSONObject(n).getInt("book")<39);
            for(int n:a.library.matches("",2))assertTrue(a.db.films.getJSONObject(n).getInt("book")>=39);
            assertTrue(a.library.matches("moses",0).contains(8));
            assertTrue(a.library.matches("సమరయుడు",0).contains(48));
            a.library.search.setText("యేసు");snap(a,"search");a.library.search.setText("");
            a.play(48);snap(a,"samaritan");assertTrue(a.cinema.voiceOn);assertEquals(18000,a.cinema.duration);
            a.cinema.displayAt(8200);assertTrue(a.cinema.caption.getText().toString().contains("సమరయుడు"));
            a.cinema.toggleVoice();assertFalse(a.cinema.voiceOn);a.cinema.toggleVoice();assertTrue(a.cinema.voiceOn);
            a.closePanel();a.watch(42,3,16);a.show.pause();snap(a,"watch");
            assertEquals(16,a.show.book.number(a.show.pos));a.show.move(1);assertEquals(17,a.show.book.number(a.show.pos));
            a.onBackPressed();assertEquals("videos",a.panel);
            a.closePanel();a.switchLanguage();snap(a,"english");a.videos();snap(a,"english-library");
            a.play(72);snap(a,"river");assertEquals(65,a.db.films.getJSONObject(72).getInt("book"));
            a.closePanel();a.switchLanguage();a.settings();snap(a,"settings2");
        }
    }

    @Test public void topicalReadings()throws Exception{
        try(ActivityController<ReaderActivity> flow=Robolectric.buildActivity(ReaderActivity.class).setup()){
            ReaderActivity a=flow.get();idle();a.videos();a.library.swap.performClick();
            assertTrue(a.library.topicsOnly);
            assertEquals(74,a.db.topics.length());
            assertTrue(a.library.matchingTopics("ప్రేమ").contains(0));
            assertTrue(a.library.matchingTopics("prayer").contains(2));
            snap(a,"topics");
            for(int i=0;i<a.db.topics.length();i++){
                org.json.JSONObject row=a.db.topics.optJSONObject(i);
                assertNotNull(a.db.image(row.optString("poster"),180));
                for(boolean telugu:new boolean[]{true,false}){
                    a.te=telugu;
                    ChapterShow player=new ChapterShow(a,new FrameLayout(a),row);
                    for(int v=0;v<player.count();v++){
                        player.pos=v;player.selectVerse();
                        org.json.JSONArray ref=row.getJSONArray("refs").getJSONArray(v);
                        assertEquals(ref.getInt(0),player.book.b);
                        assertEquals(ref.getInt(1),player.book.n);
                        assertEquals(ref.getInt(2),player.book.number(player.verse));
                        assertTrue(player.book.words(player.verse).length()>0);
                    }
                }
            }
            a.te=true;a.library.search.setText("ప్రేమ");idle();
            a.library.results.getChildAt(2).performClick();assertNotNull(a.show);
            a.show.pause();assertEquals(61,a.show.book.b);assertEquals(19,a.show.book.number(a.show.verse));
            a.show.move(1);snap(a,"love");assertEquals(45,a.show.book.b);assertEquals(4,a.show.book.number(a.show.verse));
            a.show.move(1);assertEquals(42,a.show.book.b);assertEquals(12,a.show.book.number(a.show.verse));
            a.onBackPressed();assertTrue(a.library.topicsOnly);assertEquals("ప్రేమ",a.library.query);
            a.library.swap.performClick();assertFalse(a.library.topicsOnly);
        }
    }
}

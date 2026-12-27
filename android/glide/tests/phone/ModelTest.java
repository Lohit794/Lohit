package in.lohit.glide;
import org.junit.*;import org.junit.runner.RunWith;
import org.robolectric.*;
import org.robolectric.annotation.*;
import android.app.*;import android.content.*;import android.os.*;
import static org.junit.Assert.*;
import java.io.File;
import java.util.concurrent.atomic.AtomicReference;
@RunWith(RobolectricTestRunner.class)
@Config(sdk=36)
public class ModelTest {
    private static void check(Context c,String goal,String screen,int count,String right)throws Exception{
        AtomicReference<String> data=new AtomicReference<>();
        Brain.run(c,goal,screen,count,(ok,text)->data.set(text));
        long start=System.nanoTime();
        while(data.get()==null && (System.nanoTime()-start)<65000000000L){
            Thread.sleep(80);Shadows.shadowOf(Looper.getMainLooper()).idle();
        }
        System.out.println(goal+" -> "+data.get());
        assertNotNull(data.get());assertTrue(data.get().contains(right));
    }
    @Test public void ai() throws Exception{
        Context c=RuntimeEnvironment.getApplication();
        assertTrue(Brain.bundled(c));
        check(c,"Check battery usage","1: Sound\n2: Apps\n3: Battery\n4: Security",4,"3");
        assertTrue(Brain.installed(c));
        check(c,"What time is the train?","Train to Samalkot. Departure 09:45. Coach S3.",0,"09:45");
        check(c,"What is 5 + 2?","",0,"7");
        Brain.close();
    }
}

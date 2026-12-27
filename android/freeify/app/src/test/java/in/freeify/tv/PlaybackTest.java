package in.freeify.tv;
import android.os.Looper;
import android.view.ViewGroup;
import android.webkit.WebView;
import androidx.media3.exoplayer.ExoPlayer;
import androidx.media3.exoplayer.trackselection.DefaultTrackSelector;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.Shadows;
import org.robolectric.annotation.Config;
import java.lang.reflect.Field;
import static org.junit.Assert.*;

@RunWith(RobolectricTestRunner.class)
@Config(sdk=33)
public class PlaybackTest {
    private static Object get(Object o,String name)throws Exception {
        Field f=o.getClass().getDeclaredField(name);f.setAccessible(true);return f.get(o);
    }
    private static void flush(){Shadows.shadowOf(Looper.getMainLooper()).idle();}
    @Test public void canCreatePlayerSwitchModesAndRelease()throws Exception{
        try (var host=Robolectric.buildActivity(MainActivity.class).setup()){
            var a=host.get();
            var ui=(WebView)get(a,"ui");
            assertTrue(ui.getSettings().getJavaScriptEnabled());
            assertFalse(ui.getSettings().getAllowFileAccess());
            var bridge=a.new Bridge();
            // .invalid is reserved. This exercises the player without relying on any TV provider.
            bridge.act("{\"op\":\"tune\",\"token\":1,\"url\":\"https://example.invalid/master.m3u8\",\"quality\":\"saver\"}");
            flush();
            var player=(ExoPlayer)get(a,"player");
            assertNotNull(player);
            var selector=(DefaultTrackSelector)get(a,"selector");
            assertTrue(selector.getParameters().forceLowestBitrate);
            assertEquals(1,player.getMediaItemCount());
            bridge.act("{\"op\":\"quality\",\"value\":\"best\"}");flush();
            assertTrue(selector.getParameters().forceHighestSupportedBitrate);
            assertFalse(selector.getParameters().forceLowestBitrate);
            bridge.act("{\"op\":\"quality\",\"value\":\"360\"}");flush();
            assertEquals(360,selector.getParameters().maxVideoHeight);
            bridge.act("{\"op\":\"speed\",\"value\":1.5}");flush();
            assertEquals(1.5f,player.getPlaybackParameters().speed,.001f);
            bridge.act("{\"op\":\"light\",\"value\":65}");flush();
            assertEquals(.65f,a.getWindow().getAttributes().screenBrightness,.01f);
            bridge.act("{\"op\":\"tune\",\"token\":2,\"url\":\"https://example.invalid/channel2.m3u8\",\"quality\":\"auto\"}");flush();
            assertSame(player,get(a,"player"));
            assertEquals(720,selector.getParameters().maxVideoHeight);
            assertTrue(player.getCurrentMediaItem().localConfiguration.uri.toString().endsWith("channel2.m3u8"));
            bridge.act("{\"op\":\"close\"}");flush();
            assertNull(get(a,"player"));
            assertEquals(-1f,a.getWindow().getAttributes().screenBrightness,.01f);
        }
    }
}

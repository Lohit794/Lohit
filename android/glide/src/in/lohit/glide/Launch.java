package in.lohit.glide;
import android.content.*;
import android.content.pm.*;
import android.media.AudioManager;
import android.net.Uri;
import android.provider.Settings;
import java.util.*;

final class Launch {
    static Intent intent(Context c,Command cmd) {
        String q=cmd.arg;
        switch(cmd.op) {
            case OPEN:
                String key=Command.appAlias(q);
                if(key.equals("settings"))return new Intent(Settings.ACTION_SETTINGS);
                if(Command.any(key,"wi fi","wifi","wifi settings","wi fi settings"))return new Intent(Settings.ACTION_WIFI_SETTINGS);
                if(Command.any(key,"bluetooth","bluetooth settings"))return new Intent(Settings.ACTION_BLUETOOTH_SETTINGS);
                if(Command.any(key,"display settings","display"))return new Intent(Settings.ACTION_DISPLAY_SETTINGS);
                if(Command.any(key,"battery settings","battery"))return new Intent(Settings.ACTION_BATTERY_SAVER_SETTINGS);
                if(Command.any(key,"sound settings","sound"))return new Intent(Settings.ACTION_SOUND_SETTINGS);
                if(key.equals("camera"))return new Intent("android.media.action.STILL_IMAGE_CAMERA");
                if(key.isEmpty())return null;
                PackageManager pm=c.getPackageManager();
                Intent launcher=new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER);
                Map<String,Intent> exact=new LinkedHashMap<>(),partial=new LinkedHashMap<>();
                for(ResolveInfo app:pm.queryIntentActivities(launcher,0)) {
                    String name=Command.norm(app.loadLabel(pm).toString());
                    String pkg=app.activityInfo.packageName;
                    Intent i=Intent.makeMainActivity(new ComponentName(pkg,app.activityInfo.name));
                    if(name.replace(" ","").equals(key.replace(" ","")))exact.put(pkg,i);
                    else if(name.contains(key)&&key.length()>2)partial.put(pkg,i);
                }
                if(exact.size()==1)return exact.values().iterator().next();
                if(exact.size()>1)return null;
                if(partial.size()==1)return partial.values().iterator().next();
                if(key.equals("youtube"))return new Intent(Intent.ACTION_VIEW,Uri.parse("https://www.youtube.com/"));
                return null;
            case WEB:return new Intent(Intent.ACTION_VIEW,Uri.parse("https://www.google.com/search?q="+Uri.encode(q)));
            case YOUTUBE:
                Intent video=new Intent(Intent.ACTION_VIEW,Uri.parse("https://www.youtube.com/results?search_query="+Uri.encode(q)));
                if(c.getPackageManager().getLaunchIntentForPackage("com.google.android.youtube")!=null)video.setPackage("com.google.android.youtube");
                return video;
            case MAP:return new Intent(Intent.ACTION_VIEW,Uri.parse("https://www.google.com/maps/search/?api=1&query="+Uri.encode(q)));
            default:return null;
        }
    }
    static boolean direct(Command.Op op){
        switch(op){case OPEN:case WEB:case YOUTUBE:case MAP:case LOUDER:case QUIETER:return true;default:return false;}
    }
    static boolean volume(Context c,Command cmd) {
        if(cmd.op!=Command.Op.LOUDER&&cmd.op!=Command.Op.QUIETER)return false;
        c.getSystemService(AudioManager.class).adjustStreamVolume(AudioManager.STREAM_MUSIC,
            cmd.op==Command.Op.LOUDER?AudioManager.ADJUST_RAISE:AudioManager.ADJUST_LOWER,AudioManager.FLAG_SHOW_UI);
        return true;
    }
}

package in.jobbell.app;
import android.content.*;
public final class DailyReceiver extends BroadcastReceiver{
    public void onReceive(Context raw,Intent intent){
        Context c=raw.getApplicationContext();PendingResult r=goAsync();
        Store.main.execute(()->{try{Alerts.schedule(c);Alerts.daily(c);}catch(Exception ignored){}finally{r.finish();}});
    }
}

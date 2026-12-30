package in.jobbell.app;
import android.app.job.*;
public final class RefreshService extends JobService {
    private volatile JobParameters active;
    public boolean onStartJob(JobParameters p){
        active=p;Store.sync(this,false,()->{if(active==p){active=null;jobFinished(p,false);}});return true;
    }
    public boolean onStopJob(JobParameters p){active=null;return true;}
}

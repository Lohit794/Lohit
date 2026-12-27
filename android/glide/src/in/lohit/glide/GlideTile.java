package in.lohit.glide;
import android.app.PendingIntent;
import android.content.Intent;
import android.service.quicksettings.*;
public final class GlideTile extends TileService {
    @Override public void onStartListening(){refresh();}
    void refresh(){
        Tile t=getQsTile();if(t==null)return;
        t.setState(Controls.active()?Tile.STATE_ACTIVE:Tile.STATE_INACTIVE);
        t.setLabel("Glide");t.setSubtitle(Controls.active()?"Stop session":"Start session");t.updateTile();
    }
    @Override public void onClick(){
        if(Controls.active()){Controls.current.end();refresh();return;}
        if(isLocked())return;
        if(Controls.current!=null){Controls.current.begin();refresh();return;}
        Intent i=new Intent(this,Home.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        if(android.os.Build.VERSION.SDK_INT>=34)startActivityAndCollapse(PendingIntent.getActivity(this,0,i,PendingIntent.FLAG_IMMUTABLE));
        else startActivityAndCollapse(i);
    }
}

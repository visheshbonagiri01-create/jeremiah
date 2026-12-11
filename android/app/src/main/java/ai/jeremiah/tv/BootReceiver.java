package ai.jeremiah.tv;
import android.content.*;
public class BootReceiver extends BroadcastReceiver {
  @Override public void onReceive(Context c, Intent i) {
    Intent a = new Intent(c, MainActivity.class); a.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK); c.startActivity(a);
  }
}

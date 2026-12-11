package ai.jeremiah.tv;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.view.KeyEvent;
import android.view.View;
import android.view.WindowManager;
import android.webkit.*;
import java.util.Locale;

public class MainActivity extends Activity {
  static final String URL = "https://visheshbonagiri01-create.github.io/jeremiah/#tv";
  WebView web; TextToSpeech tts;

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    web = new WebView(this);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setMediaPlaybackRequiresUserGesture(false);
    s.setCacheMode(WebSettings.LOAD_DEFAULT);
    web.setWebViewClient(new WebViewClient() {
      @Override public boolean shouldOverrideUrlLoading(WebView v, String u) {
        if (u.startsWith("https://visheshbonagiri01-create.github.io/") || u.contains("accounts.spotify.com")) return false;
        try { startActivity(new Intent(Intent.ACTION_VIEW, android.net.Uri.parse(u))); } catch (Exception e) {}
        return true;
      }
    });
    web.addJavascriptInterface(new Bridge(), "Android");
    web.setSystemUiVisibility(View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
    setContentView(web);
    tts = new TextToSpeech(this, st -> { if (st == TextToSpeech.SUCCESS) tts.setLanguage(Locale.UK); });
    web.loadUrl(URL);
  }

  class Bridge {
    @JavascriptInterface public boolean launch(String pkgs) {
      PackageManager pm = getPackageManager();
      for (String p : pkgs.split(",")) {
        Intent i = pm.getLeanbackLaunchIntentForPackage(p.trim());
        if (i == null) i = pm.getLaunchIntentForPackage(p.trim());
        if (i != null) { i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK); startActivity(i); return true; }
      }
      return false;
    }
    @JavascriptInterface public void speak(String t) { if (tts != null) tts.speak(t, TextToSpeech.QUEUE_FLUSH, null, "j"); }
    @JavascriptInterface public void stop() { if (tts != null) tts.stop(); }
    @JavascriptInterface public void reload() { runOnUiThread(() -> web.reload()); }
  }

  // Back button: let the page handle it (opens the menu) instead of closing the app
  @Override public void onBackPressed() {
    web.evaluateJavascript("document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))", null);
  }
  @Override public boolean dispatchKeyEvent(KeyEvent e) {
    if (e.getKeyCode() == KeyEvent.KEYCODE_MENU && e.getAction() == KeyEvent.ACTION_UP) { web.reload(); return true; }
    return super.dispatchKeyEvent(e);
  }
  @Override protected void onResume() { super.onResume(); if (web != null) web.evaluateJavascript("window.onAppResume&&onAppResume()", null); }
  @Override protected void onDestroy() { if (tts != null) tts.shutdown(); super.onDestroy(); }
}

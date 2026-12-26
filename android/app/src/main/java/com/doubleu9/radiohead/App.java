package com.doubleu9.radiohead;

import android.app.Application;
import android.content.Intent;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;
import com.doubleu9.radiohead.core.LocalSite;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;
import org.json.JSONObject;

/** Holds the site's server and what is playing, for the screen and the notification. */
public class App extends Application {
  static final String TAG = "Radiohead";

  final Handler main = new Handler(Looper.getMainLooper());
  LocalSite site;
  Library library;

  // Only touched on the main thread
  JSONObject media = new JSONObject();
  int saving;
  String savingTitle = "";
  MainActivity screen;

  @Override public void onCreate() {
    super.onCreate();
    library = new Library(this);
    site = new LocalSite(getFilesDir(), BuildConfig.VERSION_CODE, new LocalSite.Phone() {
      @Override public void onMedia(JSONObject next) {
        main.post(() -> {
          media = next;
          update();
        });
      }

      @Override public void onSaving(int waiting, String title) {
        main.post(() -> {
          saving = waiting;
          savingTitle = title;
          if (waiting > 0 && screen != null) screen.askToNotify();
          update();
        });
      }

      @Override public InputStream asset(String name) throws IOException {
        return getAssets().open(name);
      }

      @Override public void choose(boolean folder) {
        main.post(() -> {
          if (screen != null) screen.choose(folder);
        });
      }

      @Override public FileInputStream open(String id) throws IOException {
        return library.open(id);
      }
    });
    try {
      site.start();
    } catch (IOException error) {
      throw new IllegalStateException("No free port", error);
    }
  }

  boolean isPlaying() {
    return media.optString("state").equals("playing");
  }

  boolean hasSong() {
    return !media.optString("title").isEmpty() && !media.optString("state").equals("none");
  }

  /** The page that played is gone, and its music with it. */
  void pageClosed() {
    media = new JSONObject();
    update();
  }

  private void update() {
    if (PlayerService.running != null) {
      PlayerService.running.update();
      return;
    }
    if (!isPlaying() && saving == 0) return;
    try {
      startForegroundService(new Intent(this, PlayerService.class));
    } catch (IllegalStateException error) {
      // Android refuses this while the app is out of sight. The next change on screen tries again.
      Log.w(TAG, "The notification has to wait", error);
    }
  }

  /** Passes a button of the notification, the lock screen or headphones to the page. */
  void control(String action, double seconds) {
    if (screen != null) screen.control(action, seconds);
  }
}

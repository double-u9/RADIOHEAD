package com.doubleu9.radiohead;

import android.annotation.SuppressLint;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.ServiceInfo;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.drawable.Icon;
import android.media.AudioManager;
import android.media.MediaMetadata;
import android.media.session.MediaSession;
import android.media.session.PlaybackState;
import android.os.IBinder;
import android.os.PowerManager;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.json.JSONObject;

/** Keeps the music and the downloads going with the screen off, and shows them in the notification. */
public class PlayerService extends Service {
  static PlayerService running;

  private static final int ID = 1;
  private static final String CHANNEL = "player";
  private static final long PAUSED_FOR_MS = 20 * 60_000;
  private static final int COVER_PX = 640;

  private App app;
  private MediaSession session;
  private PowerManager.WakeLock awake;
  private final ExecutorService covers = Executors.newSingleThreadExecutor();
  private String coverOf = "";
  private Bitmap cover;
  private boolean isForeground;
  private final Runnable stopLater = this::stop;

  /** Unplugged headphones must not send the song to the speaker */
  private final BroadcastReceiver unplugged = new BroadcastReceiver() {
    @Override public void onReceive(Context context, Intent intent) {
      app.control("pause", 0);
    }
  };

  @Override public IBinder onBind(Intent intent) {
    return null;
  }

  @Override public void onCreate() {
    super.onCreate();
    app = (App) getApplication();
    running = this;
    getSystemService(NotificationManager.class).createNotificationChannel(
        new NotificationChannel(CHANNEL, "Music and downloads", NotificationManager.IMPORTANCE_LOW));
    awake = getSystemService(PowerManager.class).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "radiohead:player");
    awake.setReferenceCounted(false);
    registerReceiver(unplugged, new IntentFilter(AudioManager.ACTION_AUDIO_BECOMING_NOISY));

    session = new MediaSession(this, "Radiohead");
    session.setSessionActivity(openApp());
    session.setCallback(new MediaSession.Callback() {
      @Override public void onPlay() {
        app.control("play", 0);
      }

      @Override public void onPause() {
        app.control("pause", 0);
      }

      @Override public void onStop() {
        app.control("pause", 0);
      }

      @Override public void onSkipToNext() {
        app.control("nexttrack", 0);
      }

      @Override public void onSkipToPrevious() {
        app.control("previoustrack", 0);
      }

      @Override public void onSeekTo(long position) {
        app.control("seekto", position / 1000.0);
      }
    });
  }

  @Override public int onStartCommand(Intent intent, int flags, int startId) {
    String action = intent == null ? null : intent.getAction();
    if (action != null) app.control(action, 0);
    isForeground = false; // every start has to be answered with startForeground
    update();
    return START_NOT_STICKY;
  }

  /** The app was swiped away, and the page that plays went with it. */
  @Override public void onTaskRemoved(Intent intent) {
    stop();
  }

  /** Android 15 gives downloads six hours a day. What is left carries on when the app is opened. */
  @Override public void onTimeout(int startId, int type) {
    stop();
  }

  private void stop() {
    stopForeground(STOP_FOREGROUND_REMOVE);
    stopSelf();
  }

  @Override public void onDestroy() {
    running = null;
    app.main.removeCallbacks(stopLater);
    unregisterReceiver(unplugged);
    session.release();
    awake.release();
    covers.shutdownNow();
    super.onDestroy();
  }

  private PendingIntent openApp() {
    return PendingIntent.getActivity(this, 0, new Intent(this, MainActivity.class), PendingIntent.FLAG_IMMUTABLE);
  }

  @SuppressLint("WakelockTimeout") // released when the music and the downloads end
  void update() {
    boolean isPlaying = app.isPlaying();
    boolean isSaving = app.saving > 0;
    if (isPlaying || isSaving) awake.acquire();
    else awake.release();

    if (app.hasSong()) describe(app.media);
    session.setActive(app.hasSong());

    int type = 0;
    if (app.hasSong()) type |= ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK;
    if (isSaving || type == 0) type |= ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC;
    Notification notification = app.hasSong() ? player(isPlaying) : saving();
    if (!isForeground || getForegroundServiceType() != type) {
      startForeground(ID, notification, type);
      isForeground = true;
    } else {
      getSystemService(NotificationManager.class).notify(ID, notification);
    }

    app.main.removeCallbacks(stopLater);
    if (!isPlaying && !isSaving) app.main.postDelayed(stopLater, app.hasSong() ? PAUSED_FOR_MS : 0);
  }

  private void describe(JSONObject media) {
    String artwork = media.optString("artwork");
    if (!artwork.equals(coverOf)) {
      coverOf = artwork;
      cover = null;
      covers.execute(() -> {
        Bitmap found = shrink(app.site.picture(artwork));
        app.main.post(() -> {
          if (running != this || !artwork.equals(coverOf) || found == null) return;
          cover = found;
          update();
        });
      });
    }
    MediaMetadata.Builder about = new MediaMetadata.Builder()
        .putString(MediaMetadata.METADATA_KEY_TITLE, media.optString("title"))
        .putString(MediaMetadata.METADATA_KEY_ARTIST, media.optString("artist"))
        .putString(MediaMetadata.METADATA_KEY_ALBUM, media.optString("album"))
        .putLong(MediaMetadata.METADATA_KEY_DURATION, (long) (media.optDouble("duration", 0) * 1000));
    if (cover != null) about.putBitmap(MediaMetadata.METADATA_KEY_ALBUM_ART, cover);
    session.setMetadata(about.build());
    session.setPlaybackState(new PlaybackState.Builder()
        .setActions(PlaybackState.ACTION_PLAY | PlaybackState.ACTION_PAUSE | PlaybackState.ACTION_PLAY_PAUSE
            | PlaybackState.ACTION_STOP | PlaybackState.ACTION_SEEK_TO | PlaybackState.ACTION_SKIP_TO_NEXT
            | PlaybackState.ACTION_SKIP_TO_PREVIOUS)
        .setState(app.isPlaying() ? PlaybackState.STATE_PLAYING : PlaybackState.STATE_PAUSED,
            (long) (media.optDouble("position", 0) * 1000), app.isPlaying() ? 1 : 0)
        .build());
  }

  private static Bitmap shrink(byte[] picture) {
    if (picture == null) return null;
    BitmapFactory.Options options = new BitmapFactory.Options();
    options.inJustDecodeBounds = true;
    BitmapFactory.decodeByteArray(picture, 0, picture.length, options);
    options.inSampleSize = 1;
    while (Math.max(options.outWidth, options.outHeight) / (options.inSampleSize * 2) >= COVER_PX) options.inSampleSize *= 2;
    options.inJustDecodeBounds = false;
    return BitmapFactory.decodeByteArray(picture, 0, picture.length, options);
  }

  private Notification.Builder blank() {
    return new Notification.Builder(this, CHANNEL)
        .setContentIntent(openApp())
        .setVisibility(Notification.VISIBILITY_PUBLIC)
        .setOnlyAlertOnce(true)
        .setShowWhen(false);
  }

  private Notification player(boolean isPlaying) {
    return blank()
        .setSmallIcon(isPlaying ? R.drawable.ic_play : R.drawable.ic_pause)
        .setContentTitle(app.media.optString("title"))
        .setContentText(app.media.optString("album"))
        .setSubText(app.saving > 0 ? "Saving " + app.saving : null)
        .setLargeIcon(cover)
        .setOngoing(isPlaying)
        .addAction(button(R.drawable.ic_previous, "Previous", "previoustrack"))
        .addAction(isPlaying
            ? button(R.drawable.ic_pause, "Pause", "pause")
            : button(R.drawable.ic_play, "Play", "play"))
        .addAction(button(R.drawable.ic_next, "Next", "nexttrack"))
        .setStyle(new Notification.MediaStyle()
            .setMediaSession(session.getSessionToken())
            .setShowActionsInCompactView(0, 1, 2))
        .build();
  }

  private Notification.Action button(int icon, String title, String action) {
    PendingIntent intent = PendingIntent.getService(this, icon,
        new Intent(this, PlayerService.class).setAction(action), PendingIntent.FLAG_IMMUTABLE);
    return new Notification.Action.Builder(Icon.createWithResource(this, icon), title, intent).build();
  }

  private Notification saving() {
    return blank()
        .setSmallIcon(R.drawable.ic_save)
        .setContentTitle(app.saving == 1 ? "Saving 1 song" : "Saving " + app.saving + " songs")
        .setContentText(app.savingTitle)
        .setProgress(0, 0, true)
        .setOngoing(true)
        .build();
  }
}

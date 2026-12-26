package com.doubleu9.radiohead;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.CookieManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import java.util.Locale;

/** The site, full screen. */
public class MainActivity extends Activity {
  private static final int CHOOSE_FOLDER = 2;
  private static final int CHOOSE_FILES = 3;

  private App app;
  private FrameLayout frame;
  private WebView web;
  /** A film that fills the screen */
  private View film;

  @Override protected void onCreate(Bundle saved) {
    super.onCreate(saved);
    app = (App) getApplication();
    app.screen = this;

    frame = new FrameLayout(this);
    frame.setBackgroundColor(Color.BLACK);
    setContentView(frame);
    if (Build.VERSION.SDK_INT >= 30) {
      getWindow().setDecorFitsSystemWindows(false);
      frame.setOnApplyWindowInsetsListener((view, insets) -> {
        Insets bars = film != null
            ? Insets.NONE
            : insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
        view.setPadding(bars.left, bars.top, bars.right, bars.bottom);
        return WindowInsets.CONSUMED;
      });
    }
    // The page is black, so the clock and the battery are white
    getWindow().getDecorView().setSystemUiVisibility(0);

    CookieManager cookies = CookieManager.getInstance();
    cookies.setCookie(app.site.url(), app.site.cookie(), done -> {
      if (!isDestroyed()) open();
    });
  }

  @SuppressLint("SetJavaScriptEnabled") // the site is an app of its own
  private void open() {
    web = new WebView(this);
    web.setBackgroundColor(Color.BLACK);
    web.setOverScrollMode(View.OVER_SCROLL_NEVER);
    WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG);
    // The page keeps the music going when it is out of sight
    web.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, false);
    WebSettings settings = web.getSettings();
    settings.setJavaScriptEnabled(true);
    settings.setDomStorageEnabled(true);
    settings.setMediaPlaybackRequiresUserGesture(false); // the notification has a play button too
    settings.setTextZoom(100);
    settings.setAllowFileAccess(false);
    settings.setAllowContentAccess(false);

    web.setWebViewClient(new WebViewClient() {
      @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
        Uri url = request.getUrl();
        if (!request.isForMainFrame() || url.toString().startsWith(app.site.url() + "/")) return false;
        try {
          startActivity(new Intent(Intent.ACTION_VIEW, url).addCategory(Intent.CATEGORY_BROWSABLE));
        } catch (ActivityNotFoundException error) {
          // No app opens this kind of link
        }
        return true;
      }

      @Override public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
        // The phone ran out of memory. Start the page again instead of closing the app.
        frame.removeAllViews();
        film = null;
        view.destroy();
        open();
        return true;
      }
    });
    web.setWebChromeClient(new WebChromeClient() {
      private CustomViewCallback done;

      @Override public void onShowCustomView(View view, CustomViewCallback callback) {
        film = view;
        done = callback;
        frame.addView(view, full());
        showBars(false);
      }

      @Override public void onHideCustomView() {
        if (film == null) return;
        frame.removeView(film);
        film = null;
        done.onCustomViewHidden();
        showBars(true);
      }
    });

    frame.addView(web, full());
    web.loadUrl(app.site.url());
  }

  private static ViewGroup.LayoutParams full() {
    return new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT);
  }

  private void showBars(boolean shown) {
    if (Build.VERSION.SDK_INT < 30) return;
    WindowInsetsController bars = getWindow().getInsetsController();
    if (bars == null) return;
    bars.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
    if (shown) bars.show(WindowInsets.Type.systemBars());
    else bars.hide(WindowInsets.Type.systemBars());
    frame.requestApplyInsets();
  }

  void control(String action, double seconds) {
    if (web == null) return;
    web.evaluateJavascript(
        String.format(Locale.ROOT, "window.RadioheadApp && RadioheadApp.control('%s', %.3f)", action, seconds), null);
  }

  /** Asks for a folder of songs, or for single files. */
  void choose(boolean folder) {
    Intent ask = folder
        ? new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE)
        : new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("audio/*")
            .putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
    try {
      startActivityForResult(ask, folder ? CHOOSE_FOLDER : CHOOSE_FILES);
    } catch (ActivityNotFoundException error) {
      // A phone without a file manager
    }
  }

  @Override protected void onActivityResult(int request, int result, Intent data) {
    super.onActivityResult(request, result, data);
    if (result != RESULT_OK || data == null) return;
    if (request == CHOOSE_FOLDER && data.getData() != null) app.library.addFolder(data.getData());
    if (request == CHOOSE_FILES) app.library.addFiles(data);
  }

  void askToNotify() {
    if (Build.VERSION.SDK_INT < 33) return;
    if (checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED) return;
    // Asked once: after a no, Android does not show it again
    requestPermissions(new String[] {Manifest.permission.POST_NOTIFICATIONS}, 1);
  }

  /** Closes what is open, then goes back a page, then leaves the music playing behind the home screen. */
  @SuppressLint("GestureBackNavigation") // still the way for apps made for Android 15
  @Override public void onBackPressed() {
    if (web == null) {
      super.onBackPressed();
      return;
    }
    if (film != null) {
      web.getWebChromeClient().onHideCustomView();
      return;
    }
    web.evaluateJavascript("!!window.RadioheadApp && RadioheadApp.back()", closed -> {
      if ("true".equals(closed)) return;
      if (web.canGoBack()) web.goBack();
      else moveTaskToBack(true);
    });
  }

  @Override protected void onDestroy() {
    if (app.screen == this) {
      app.screen = null;
      app.pageClosed();
    }
    if (web != null) web.destroy();
    super.onDestroy();
  }
}

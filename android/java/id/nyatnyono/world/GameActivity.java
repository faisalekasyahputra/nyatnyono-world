package id.nyatnyono.world;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.util.AndroidRuntimeException;
import android.view.DisplayCutout;
import android.view.KeyCharacterMap;
import android.view.KeyEvent;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;
import android.window.OnBackInvokedDispatcher;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Collections;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * A full-screen window around the web edition. Pages, pictures and models travel inside
 * the app, so it asks for no permissions and works without a connection.
 */
public final class GameActivity extends Activity {
 // Google keeps this address free for pages that live inside an app. It gives the game
 // a secure origin of its own, which JavaScript modules and saved games need.
 private static final String HOST = "appassets.androidplatform.net";
 private static final String HOME = "https://" + HOST + "/";
 // The pages use CSS and JavaScript that older engines do not know.
 private static final int OLDEST_ENGINE = 108;

 private FrameLayout frame;
 private WebView web;
 private AlertDialog notice;
 private boolean asking, showing;
 private int losses;
 private long lastLoss;

 @Override
 protected void onCreate(Bundle saved) {
  super.onCreate(saved);
  frame = new FrameLayout(this);
  frame.setKeepScreenOn(true);
  frame.setBackgroundColor(Color.BLACK);
  frame.setOnApplyWindowInsetsListener((view, insets) -> fit(view, insets));
  if (Build.VERSION.SDK_INT >= 28) {
   WindowManager.LayoutParams window = getWindow().getAttributes();
   window.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
   getWindow().setAttributes(window);
  }
  setContentView(frame);
  if (Build.VERSION.SDK_INT >= 33) {
   getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::back);
  }
 }

 private void open() {
  try {
   web = new WebView(this);
  } catch (AndroidRuntimeException missing) {
   web = null;
   explain(false);
   return;
  }
  boolean testing = (getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0;
  WebView.setWebContentsDebuggingEnabled(testing);
  WebSettings settings = web.getSettings();
  settings.setJavaScriptEnabled(true);
  settings.setDomStorageEnabled(true);
  settings.setMediaPlaybackRequiresUserGesture(false);
  settings.setUseWideViewPort(true);
  settings.setLoadWithOverviewMode(true);
  settings.setSupportZoom(false);
  // The game has its own text size; a large system font would push buttons off the screen.
  settings.setTextZoom(100);
  settings.setAllowFileAccess(false);
  settings.setAllowContentAccess(false);
  settings.setGeolocationEnabled(false);
  web.setBackgroundColor(getColor(R.color.village));
  web.setOverScrollMode(View.OVER_SCROLL_NEVER);
  web.setVerticalScrollBarEnabled(false);
  web.setHorizontalScrollBarEnabled(false);
  // Holding the throttle must not start a text selection. Text fields keep their paste menu.
  web.setOnLongClickListener(view -> web.getHitTestResult().getType() != WebView.HitTestResult.EDIT_TEXT_TYPE);
  if (Build.VERSION.SDK_INT >= 26) web.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, true);
  web.addJavascriptInterface(new Bridge(), "NyatnyonoApp");
  web.setWebViewClient(new Village());
  frame.addView(web, new FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
  Matcher engine = Pattern.compile("Chrome/(\\d+)").matcher(settings.getUserAgentString());
  if (engine.find() && Integer.parseInt(engine.group(1)) < OLDEST_ENGINE) explain(true);
  else start();
 }

 private void start() {
  web.loadUrl(HOME);
  web.requestFocus();
 }

 private void explain(boolean canTry) {
  if (notice != null && notice.isShowing()) return;
  AlertDialog.Builder box = new AlertDialog.Builder(this)
   .setTitle(R.string.old_title)
   .setMessage(R.string.old_text)
   .setCancelable(false)
   .setPositiveButton(R.string.old_update, (dialog, which) -> {
    leaveTo(Uri.parse("market://details?id=com.google.android.webview"));
    finish();
   });
  if (canTry) box.setNegativeButton(R.string.old_try, (dialog, which) -> start());
  notice = box.show();
 }

 /** Three times in a few minutes means that this phone cannot hold the village right now. */
 private void tired() {
  losses = 0;
  notice = new AlertDialog.Builder(this)
   .setTitle(R.string.tired_title)
   .setMessage(R.string.tired_text)
   .setCancelable(false)
   .setPositiveButton(R.string.tired_again, (dialog, which) -> open())
   .setNegativeButton(R.string.tired_leave, (dialog, which) -> finish())
   .show();
 }

 private void leaveTo(Uri address) {
  try {
   startActivity(new Intent(Intent.ACTION_VIEW, address));
  } catch (ActivityNotFoundException none) {
   Toast.makeText(this, R.string.no_browser, Toast.LENGTH_LONG).show();
  }
 }

 /** Keeps the game clear of the camera hole and above the keyboard. */
 private WindowInsets fit(View view, WindowInsets insets) {
  int left = 0, top = 0, right = 0, bottom = 0;
  if (Build.VERSION.SDK_INT >= 30) {
   Insets edge = insets.getInsets(WindowInsets.Type.displayCutout());
   left = edge.left;
   top = edge.top;
   right = edge.right;
   bottom = Math.max(edge.bottom, insets.getInsets(WindowInsets.Type.ime()).bottom);
  } else {
   DisplayCutout edge = Build.VERSION.SDK_INT >= 28 ? insets.getDisplayCutout() : null;
   if (edge != null) {
    left = edge.getSafeInsetLeft();
    top = edge.getSafeInsetTop();
    right = edge.getSafeInsetRight();
    bottom = edge.getSafeInsetBottom();
   }
   // The bars are hidden, so a tall inset at the bottom can only be the keyboard.
   int lower = insets.getSystemWindowInsetBottom();
   if (lower > view.getRootView().getHeight() / 4) bottom = lower;
  }
  view.setPadding(left, top, right, bottom);
  return Build.VERSION.SDK_INT >= 30 ? WindowInsets.CONSUMED : insets.consumeSystemWindowInsets();
 }

 private void immerse() {
  Window window = getWindow();
  if (Build.VERSION.SDK_INT >= 30) {
   window.setDecorFitsSystemWindows(false);
   WindowInsetsController bars = window.getInsetsController();
   if (bars == null) return;
   bars.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
   bars.hide(WindowInsets.Type.systemBars());
  } else {
   window.getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
    | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
    | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
  }
 }

 @Override
 public void onWindowFocusChanged(boolean focused) {
  super.onWindowFocusChanged(focused);
  if (focused) immerse();
 }

 /**
  * Escape opens the pause menu, or closes the window on top. The map pages have no
  * pause menu, so there the back key returns to the game.
  */
 private void back() {
  // A page that is still being built cannot answer yet. The second press leaves.
  if (web == null || asking) {
   leave();
   return;
  }
  asking = true;
  web.evaluateJavascript("!document.getElementById('loading')&&(document.body.hasAttribute('data-world')||!!document.querySelector('dialog[open]'))", answer -> {
   asking = false;
   if (web == null) return;
   if ("true".equals(answer)) {
    web.requestFocus();
    press(KeyEvent.ACTION_DOWN);
    press(KeyEvent.ACTION_UP);
   } else if (web.canGoBack()) web.goBack();
   else if (!"/".equals(Uri.parse(String.valueOf(web.getUrl())).getPath())) web.loadUrl(HOME);
   else leave();
  });
 }

 /**
  * Steps aside instead of shutting down. The game has saved itself by then, and it is
  * there at once when the player returns. Tearing the engine down here can also crash it.
  */
 private void leave() {
  moveTaskToBack(true);
 }

 /** Escape as a real keyboard sends it. The game reads the position of the key, which is its scan code: 1. */
 private void press(int action) {
  long now = SystemClock.uptimeMillis();
  web.dispatchKeyEvent(new KeyEvent(now, now, action, KeyEvent.KEYCODE_ESCAPE, 0, 0, KeyCharacterMap.VIRTUAL_KEYBOARD, 1));
 }

 @Override
 public void onBackPressed() {
  back();
 }

 @Override
 protected void onPause() {
  super.onPause();
  showing = false;
  // The game hears that it is hidden: it saves, falls silent and stops drawing.
  if (web != null) web.onPause();
 }

 @Override
 protected void onResume() {
  super.onResume();
  showing = true;
  if (web != null) web.onResume();
  else if (notice == null || !notice.isShowing()) open();
 }

 @Override
 protected void onDestroy() {
  if (web != null) {
   frame.removeView(web);
   web.destroy();
   web = null;
  }
  super.onDestroy();
 }

 /** What the page may ask of the app: only to leave. */
 private final class Bridge {
  @JavascriptInterface
  public void keluar() {
   runOnUiThread(GameActivity.this::leave);
  }
 }

 private final class Village extends WebViewClient {
  @Override
  public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
   Uri address = request.getUrl();
   if (!HOST.equals(address.getHost())) return null;
   String path = address.getPath();
   String file = path == null || path.equals("/") ? "index.html" : path.substring(1);
   // Addresses carry no extension: /peta is peta.html.
   if (file.indexOf('.') < 0) file += ".html";
   try {
    return new WebResourceResponse(type(file), file.endsWith("html") || file.endsWith("js") ? "utf-8" : null, getAssets().open("www/" + file));
   } catch (IOException missing) {
    return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
   }
  }

  private String type(String file) {
   switch (file.substring(file.lastIndexOf('.') + 1)) {
    case "html": return "text/html";
    case "js": return "text/javascript";
    case "jpg": return "image/jpeg";
    case "png": return "image/png";
    case "svg": return "image/svg+xml";
    case "woff2": return "font/woff2";
    case "glb": return "model/gltf-binary";
    case "txt": return "text/plain";
    default: return "application/octet-stream";
   }
  }

  @Override
  public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
   // Street View and map credits open in the phone's own browser.
   if (HOST.equals(request.getUrl().getHost())) return false;
   leaveTo(request.getUrl());
   return true;
  }

  @Override
  public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
   // Android took the page's memory back. Open it again: the game continues from its last save.
   frame.removeView(view);
   view.destroy();
   if (view != web) return true;
   web = null;
   long now = SystemClock.elapsedRealtime();
   losses = now - lastLoss < 180000 ? losses + 1 : 1;
   lastLoss = now;
   if (losses > 2) tired();
   else if (showing) open();
   return true;
  }
 }
}

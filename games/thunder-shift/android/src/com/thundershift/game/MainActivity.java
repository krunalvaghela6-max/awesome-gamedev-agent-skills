package com.thundershift.game;

import android.app.Activity;
import android.content.ContentValues;
import android.content.Context;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.net.Uri;
import android.os.Bundle;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.Surface;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.OutputStream;

/** Fullscreen shell. The game is bundled in assets and served from a private https origin, so it runs offline. */
public class MainActivity extends Activity implements SensorEventListener {
    private static final String HOST = "appassets.androidplatform.net";
    private static final String HOME = "https://" + HOST + "/index.html";

    private WebView web;
    private SensorManager sensors;
    private Sensor gravity;
    private volatile float tiltDegrees;
    private long lastCrash;
    private Ads ads;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        WindowManager.LayoutParams lp = getWindow().getAttributes();
        lp.preferredRefreshRate = 60f; // steady pacing and less heat on 90/120 Hz panels
        getWindow().setAttributes(lp);
        sensors = (SensorManager) getSystemService(Context.SENSOR_SERVICE);
        gravity = sensors.getDefaultSensor(Sensor.TYPE_GRAVITY);
        if (gravity == null) gravity = sensors.getDefaultSensor(Sensor.TYPE_ACCELEROMETER);
        ads = new Ads(this, event -> runOnUiThread(() -> {
            if (web != null) web.evaluateJavascript("window.thunderAd&&thunderAd('" + event + "')", null);
        }));
        openGame();
    }

    private void openGame() {
        web = new WebView(this);
        web.setBackgroundColor(0xFF070A13);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setHapticFeedbackEnabled(false);
        web.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, false);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setSupportZoom(false);
        s.setTextZoom(100);
        web.addJavascriptInterface(new Bridge(), "ThunderApp");
        web.setWebViewClient(new Client());
        setContentView(web, new ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        web.requestFocus();
        hideBars();
        web.loadUrl(HOME);
    }

    @SuppressWarnings("deprecation")
    private void hideBars() {
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }

    private class Client extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri uri = request.getUrl();
            if (HOST.equals(uri.getHost()) && "/index.html".equals(uri.getPath())) {
                try {
                    return new WebResourceResponse("text/html", "utf-8", getAssets().open("index.html"));
                } catch (IOException e) {
                    // Falls through to the empty response.
                }
            }
            // Nothing else is ever fetched: the game is a single offline file.
            return new WebResourceResponse("text/plain", "utf-8", new ByteArrayInputStream(new byte[0]));
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            return !HOST.equals(request.getUrl().getHost());
        }

        @Override
        public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
            // Low memory can end the renderer. Reopen the game instead of closing the app.
            if (view != web) return true;
            ((ViewGroup) view.getParent()).removeView(view);
            view.destroy();
            web = null;
            long now = System.currentTimeMillis();
            if (now - lastCrash < 20000) finish();
            else {
                lastCrash = now;
                openGame();
            }
            return true;
        }
    }

    private class Bridge {
        @JavascriptInterface
        public boolean hasTilt() {
            return gravity != null;
        }

        @JavascriptInterface
        public boolean adReady(String type) {
            return ads.ready(type);
        }

        @JavascriptInterface
        public void showAd(String type) {
            ads.show(type);
        }

        @JavascriptInterface
        public boolean privacyNeeded() {
            return ads.privacyNeeded();
        }

        @JavascriptInterface
        public void openPrivacy() {
            ads.openPrivacy();
        }

        /** Degrees the screen is rolled like a steering wheel. Positive is right. */
        @JavascriptInterface
        public float tilt() {
            return tiltDegrees;
        }

        @JavascriptInterface
        public boolean savePhoto(String name, String base64) {
            Uri uri = null;
            try {
                ContentValues v = new ContentValues();
                v.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
                v.put(MediaStore.MediaColumns.MIME_TYPE, "image/png");
                v.put(MediaStore.MediaColumns.RELATIVE_PATH, "Pictures/Thunder Shift");
                uri = getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v);
                if (uri == null) return false;
                try (OutputStream out = getContentResolver().openOutputStream(uri)) {
                    out.write(Base64.decode(base64, Base64.DEFAULT));
                }
                return true;
            } catch (Exception e) {
                if (uri != null) getContentResolver().delete(uri, null, null);
                return false;
            }
        }
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onSensorChanged(SensorEvent e) {
        float x = e.values[0], y = e.values[1], z = e.values[2];
        double g = Math.sqrt(x * x + y * y + z * z);
        if (g < 1) return;
        double right; // how far the screen's right edge points up
        switch (getWindowManager().getDefaultDisplay().getRotation()) {
            case Surface.ROTATION_90: right = -y; break;
            case Surface.ROTATION_180: right = -x; break;
            case Surface.ROTATION_270: right = y; break;
            default: right = x;
        }
        tiltDegrees = (float) -Math.toDegrees(Math.asin(Math.max(-1, Math.min(1, right / g))));
    }

    @Override
    public void onAccuracyChanged(Sensor sensor, int accuracy) {}

    @Override
    public void onWindowFocusChanged(boolean focus) {
        super.onWindowFocusChanged(focus);
        if (focus) hideBars();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (gravity != null) sensors.registerListener(this, gravity, SensorManager.SENSOR_DELAY_GAME);
        hideBars();
        if (web != null) {
            web.onResume();
            web.evaluateJavascript("window.thunderSleep&&thunderSleep(false)", null);
        }
    }

    @Override
    protected void onPause() {
        sensors.unregisterListener(this);
        if (web != null) {
            web.evaluateJavascript("window.thunderSleep&&thunderSleep(true)", null);
            web.onPause();
        }
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        if (web != null) {
            ((ViewGroup) web.getParent()).removeView(web);
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        if (web == null) {
            finish();
            return;
        }
        // Back pauses a race or closes a menu. From the home screen it leaves the app.
        web.evaluateJavascript("window.thunderBack?thunderBack():true", new ValueCallback<String>() {
            @Override
            public void onReceiveValue(String atHome) {
                if (!"false".equals(atHome)) moveTaskToBack(true);
            }
        });
    }
}

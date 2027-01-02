package com.thundershift.game;

import android.Manifest;
import android.app.Activity;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.media.MediaScannerConnection;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.Display;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStream;

/** Shows the game, which is one HTML file in the app's assets. */
public class MainActivity extends Activity {
    static final String PAGE = "file:///android_asset/index.html";
    WebView web;
    volatile boolean full = true;

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        calmScreen();
        // Only test builds (THUNDER_DEBUG=1) may be inspected from a computer.
        if ((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0) WebView.setWebContentsDebuggingEnabled(true);
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(8, 20, 36));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        // The save game lives in the page's local storage.
        settings.setDomStorageEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setUseWideViewPort(true);
        settings.setSupportZoom(false);
        settings.setTextZoom(100);
        web.setWebViewClient(new Client());
        web.addJavascriptInterface(new Shell(), "ThunderShell");
        setContentView(web);
        web.requestFocus();
        bars();
        web.loadUrl(PAGE);
    }

    /**
     * Asks for the screen rhythm nearest to 60 a second at the present size. At 90 or 120 a phone must finish each
     * picture in 11 or 8 ms, which the game does not need and a small phone cannot keep up.
     */
    void calmScreen() {
        try {
            Display display = getWindowManager().getDefaultDisplay();
            Display.Mode now = display.getMode(), best = null;
            for (Display.Mode mode : display.getSupportedModes()) {
                if (mode.getPhysicalWidth() != now.getPhysicalWidth() || mode.getPhysicalHeight() != now.getPhysicalHeight()) continue;
                if (mode.getRefreshRate() < 59f) continue;
                if (best == null || mode.getRefreshRate() < best.getRefreshRate()) best = mode;
            }
            if (best == null) return;
            WindowManager.LayoutParams wish = getWindow().getAttributes();
            wish.preferredDisplayModeId = best.getModeId();
            wish.preferredRefreshRate = best.getRefreshRate();
            getWindow().setAttributes(wish);
        } catch (RuntimeException ignored) {
            // The game also keeps an even rhythm on a faster screen.
        }
    }

    void bars() {
        getWindow().getDecorView().setSystemUiVisibility(full
                ? View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                    | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                : View.SYSTEM_UI_FLAG_VISIBLE);
    }

    @Override
    public void onWindowFocusChanged(boolean focus) {
        super.onWindowFocusChanged(focus);
        if (focus) bars();
    }

    @Override
    protected void onPause() {
        // The page sees that it is hidden, pauses the race and stops its sound.
        web.onPause();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
    }

    @Override
    protected void onDestroy() {
        web.destroy();
        super.onDestroy();
    }

    @Override
    public void onBackPressed() {
        web.evaluateJavascript("!!(window.thunderBack&&window.thunderBack())", new ValueCallback<String>() {
            @Override
            public void onReceiveValue(String handled) {
                if (!"true".equals(handled)) finish();
            }
        });
    }

    void say(final String text) {
        runOnUiThread(new Runnable() {
            @Override
            public void run() {
                Toast.makeText(MainActivity.this, text, Toast.LENGTH_SHORT).show();
            }
        });
    }

    /** Puts a picture in Pictures/Thunder Shift, where the gallery finds it. */
    void store(String name, byte[] png) throws IOException {
        if (Build.VERSION.SDK_INT >= 29) {
            ContentResolver resolver = getContentResolver();
            ContentValues values = new ContentValues();
            values.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
            values.put(MediaStore.MediaColumns.MIME_TYPE, "image/png");
            values.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_PICTURES + "/Thunder Shift");
            Uri uri = resolver.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values);
            if (uri == null) throw new IOException("no place for the photo");
            try (OutputStream out = resolver.openOutputStream(uri)) {
                out.write(png);
            }
            return;
        }
        File folder = new File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_PICTURES), "Thunder Shift");
        if (!folder.isDirectory() && !folder.mkdirs()) throw new IOException("no folder for the photo");
        File file = new File(folder, name.replace(".png", "-" + System.currentTimeMillis() + ".png"));
        try (OutputStream out = new FileOutputStream(file)) {
            out.write(png);
        }
        MediaScannerConnection.scanFile(this, new String[] {file.getPath()}, new String[] {"image/png"}, null);
    }

    /** Called by the page as window.ThunderShell, on a background thread. */
    class Shell {
        @JavascriptInterface
        public boolean isFull() {
            return full;
        }

        @JavascriptInterface
        public void toggleFull() {
            full = !full;
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    bars();
                }
            });
        }

        @JavascriptInterface
        public void savePhoto(String name, String base64) {
            if (Build.VERSION.SDK_INT < 29
                    && checkSelfPermission(Manifest.permission.WRITE_EXTERNAL_STORAGE) != PackageManager.PERMISSION_GRANTED) {
                requestPermissions(new String[] {Manifest.permission.WRITE_EXTERNAL_STORAGE}, 1);
                say("Allow storage, then press Download again");
                return;
            }
            try {
                store(name.replaceAll("[^A-Za-z0-9.-]", "-"), Base64.decode(base64, Base64.DEFAULT));
                say("Photo saved in Pictures");
            } catch (IOException | RuntimeException e) {
                say("The photo could not be saved");
            }
        }
    }

    class Client extends WebViewClient {
        @Override
        public boolean shouldOverrideUrlLoading(WebView view, String url) {
            return !PAGE.equals(url);
        }

        /** Android may stop the page to free memory. Start it again instead of closing the app. */
        @Override
        public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
            recreate();
            return true;
        }
    }
}

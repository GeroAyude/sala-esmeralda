package com.guero.menteagil;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Intent;
import android.content.res.AssetManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowInsetsController;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;

public class MainActivity extends Activity {
    private static final String VIRTUAL_HOST = "menteagil.local";
    private static final int FILE_CHOOSER_REQ = 1042;

    private WebView webView;
    private ValueCallback<Uri[]> fileCallback;
    private Vibrator vibrator;

    private static final Map<String, String> MIME_TYPES = new HashMap<>();
    static {
        MIME_TYPES.put("html", "text/html");
        MIME_TYPES.put("js", "application/javascript");
        MIME_TYPES.put("mjs", "application/javascript");
        MIME_TYPES.put("css", "text/css");
        MIME_TYPES.put("json", "application/json");
        MIME_TYPES.put("svg", "image/svg+xml");
        MIME_TYPES.put("png", "image/png");
        MIME_TYPES.put("jpg", "image/jpeg");
        MIME_TYPES.put("webp", "image/webp");
        MIME_TYPES.put("woff2", "font/woff2");
        MIME_TYPES.put("woff", "font/woff");
        MIME_TYPES.put("ttf", "font/ttf");
    }

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        vibrator = (Vibrator) getSystemService(VIBRATOR_SERVICE);

        webView = new WebView(this);
        webView.setLayoutParams(new ViewGroup.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT,
            ViewGroup.LayoutParams.MATCH_PARENT
        ));
        webView.setFitsSystemWindows(true);
        webView.setBackgroundColor(Color.parseColor("#EFE8DC"));
        webView.setOverScrollMode(WebView.OVER_SCROLL_NEVER);
        webView.setVerticalScrollBarEnabled(false);
        webView.setHorizontalScrollBarEnabled(false);
        webView.setLayerType(View.LAYER_TYPE_HARDWARE, null);

        WebSettings ws = webView.getSettings();
        ws.setJavaScriptEnabled(true);
        ws.setDomStorageEnabled(true);
        ws.setDatabaseEnabled(true);
        ws.setAllowFileAccess(false);
        ws.setAllowContentAccess(true);
        ws.setMediaPlaybackRequiresUserGesture(false);
        ws.setBuiltInZoomControls(false);
        ws.setDisplayZoomControls(false);

        webView.addJavascriptInterface(new NativeBridge(), "MenteNative");

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri url = request.getUrl();
                if (url != null && VIRTUAL_HOST.equalsIgnoreCase(url.getHost())) {
                    String path = url.getPath();
                    if (path == null || path.isEmpty() || "/".equals(path)) {
                        path = "/index.html";
                    }
                    String clean = path.replaceAll("^/+", "");
                    if (clean.contains("..")) {
                        return null;
                    }
                    AssetManager am = getAssets();
                    try {
                        InputStream is = am.open("www/" + clean);
                        String mime = guessMime(clean);
                        String enc = mime.startsWith("text/") || mime.contains("javascript") || mime.contains("json") || mime.contains("svg")
                            ? "utf-8" : null;
                        return new WebResourceResponse(mime, enc, is);
                    } catch (IOException ignored) {
                        return null;
                    }
                }
                return super.shouldInterceptRequest(view, request);
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri url = request.getUrl();
                return url == null || !VIRTUAL_HOST.equalsIgnoreCase(url.getHost());
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> filePathCallback, FileChooserParams fileChooserParams) {
                if (fileCallback != null) {
                    fileCallback.onReceiveValue(null);
                }
                fileCallback = filePathCallback;
                Intent intent = fileChooserParams.createIntent();
                try {
                    startActivityForResult(intent, FILE_CHOOSER_REQ);
                } catch (Exception e) {
                    fileCallback = null;
                    return false;
                }
                return true;
            }
        });

        setContentView(webView);
        applySystemBars(Color.parseColor("#EFE8DC"), true);
        webView.loadUrl("https://" + VIRTUAL_HOST + "/index.html");
    }

    @SuppressWarnings("deprecation")
    private void applySystemBars(int bgColor, boolean darkIcons) {
        Window win = getWindow();
        if (win != null) {
            win.setStatusBarColor(bgColor);
            win.setNavigationBarColor(bgColor);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                WindowInsetsController ctrl = win.getInsetsController();
                if (ctrl != null) {
                    int mask = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                        | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
                    ctrl.setSystemBarsAppearance(darkIcons ? mask : 0, mask);
                }
            } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                View decor = win.getDecorView();
                int flags = decor.getSystemUiVisibility();
                if (darkIcons) {
                    flags |= View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                        flags |= View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
                    }
                } else {
                    flags &= ~View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                        flags &= ~View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
                    }
                }
                decor.setSystemUiVisibility(flags);
            }
        }
        if (webView != null) {
            webView.setBackgroundColor(bgColor);
        }
    }

    @Override
    protected void onPause() {
        super.onPause();
        if (webView != null) {
            webView.evaluateJavascript("window.__MENTE_VISIBILITY__ && window.__MENTE_VISIBILITY__(false);", null);
            webView.onPause();
            webView.pauseTimers();
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (webView != null) {
            webView.resumeTimers();
            webView.onResume();
            webView.evaluateJavascript("window.__MENTE_VISIBILITY__ && window.__MENTE_VISIBILITY__(true);", null);
        }
    }

    private static String guessMime(String path) {
        int dot = path.lastIndexOf('.');
        if (dot >= 0 && dot + 1 < path.length()) {
            String ext = path.substring(dot + 1).toLowerCase();
            String found = MIME_TYPES.get(ext);
            if (found != null) return found;
        }
        return "application/octet-stream";
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == FILE_CHOOSER_REQ && fileCallback != null) {
            Uri[] result = WebChromeClient.FileChooserParams.parseResult(resultCode, data);
            fileCallback.onReceiveValue(result);
            fileCallback = null;
        }
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        webView.evaluateJavascript("window.__MENTE_BACK__ ? window.__MENTE_BACK__() : 'exit'", value -> {
            if (value == null || !value.contains("handled")) {
                MainActivity.super.onBackPressed();
            }
        });
    }

    private class NativeBridge {
        @JavascriptInterface
        public String getVersion() {
            try {
                return getPackageManager().getPackageInfo(getPackageName(), 0).versionName;
            } catch (Exception ignored) {
                return "1.3.0";
            }
        }

        @JavascriptInterface
        public void haptic(String kind) {
            if (vibrator == null || !vibrator.hasVibrator()) return;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                int effect = VibrationEffect.EFFECT_TICK;
                if ("click".equals(kind)) effect = VibrationEffect.EFFECT_CLICK;
                else if ("heavy".equals(kind)) effect = VibrationEffect.EFFECT_HEAVY_CLICK;
                else if ("double".equals(kind)) effect = VibrationEffect.EFFECT_DOUBLE_CLICK;
                try {
                    vibrator.vibrate(VibrationEffect.createPredefined(effect));
                    return;
                } catch (Exception ignored) {
                }
            }
            int fallbackMs = "heavy".equals(kind) ? 26 : "double".equals(kind) ? 22 : "click".equals(kind) ? 12 : 8;
            vibrate(fallbackMs);
        }

        @JavascriptInterface
        public void vibrate(int ms) {
            if (vibrator == null || !vibrator.hasVibrator()) return;
            long dur = Math.max(5, Math.min(80, ms));
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                vibrator.vibrate(VibrationEffect.createOneShot(dur, VibrationEffect.DEFAULT_AMPLITUDE));
            } else {
                vibrator.vibrate(dur);
            }
        }

        @JavascriptInterface
        public void shareText(String title, String content) {
            Intent send = new Intent(Intent.ACTION_SEND);
            send.setType("text/plain");
            send.putExtra(Intent.EXTRA_SUBJECT, title);
            send.putExtra(Intent.EXTRA_TEXT, content);
            startActivity(Intent.createChooser(send, title));
        }

        @JavascriptInterface
        public void shareProgressFile(String filename, String content) {
            try {
                String safeName = (filename != null && filename.endsWith(".json") && !filename.contains("/") && !filename.contains(".."))
                    ? filename
                    : ProgressFileProvider.DEFAULT_FILENAME;
                File out = new File(getCacheDir(), safeName);
                try (FileOutputStream fos = new FileOutputStream(out)) {
                    fos.write(content.getBytes(StandardCharsets.UTF_8));
                }
                Uri uri = Uri.parse("content://" + ProgressFileProvider.AUTHORITY + "/" + safeName);
                Intent send = new Intent(Intent.ACTION_SEND);
                send.setType("application/json");
                send.putExtra(Intent.EXTRA_SUBJECT, "Progreso de Sala Esmeralda");
                send.putExtra(Intent.EXTRA_STREAM, uri);
                send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                startActivity(Intent.createChooser(send, "Compartir archivo de progreso"));
            } catch (Exception e) {
                shareText("Progreso de Sala Esmeralda", content);
            }
        }

        @JavascriptInterface
        public void setThemeColors(String bgHex, boolean darkText) {
            runOnUiThread(() -> {
                try {
                    applySystemBars(Color.parseColor(bgHex), darkText);
                } catch (IllegalArgumentException ignored) {
                }
            });
        }
    }
}

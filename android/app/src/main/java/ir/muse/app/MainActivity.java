package ir.muse.app;

import android.Manifest;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import com.getcapacitor.BridgeActivity;
import java.lang.ref.WeakReference;

public class MainActivity extends BridgeActivity {

    private static final int REQUEST_POST_NOTIFICATIONS = 1001;
    private static WeakReference<MainActivity> instanceRef = new WeakReference<>(null);

    public static void dispatchMediaAction(String action, long seekMs) {
        MainActivity activity = instanceRef.get();
        if (activity == null) return;
        activity.runOnUiThread(() -> {
            if (activity.getBridge() != null && activity.getBridge().getWebView() != null) {
                String safeAction = action.replace("'", "");
                String js = "window.__MUSE_MEDIA_ACTION__ && window.__MUSE_MEDIA_ACTION__('"
                        + safeAction + "', " + seekMs + ");";
                activity.getBridge().getWebView().evaluateJavascript(js, null);
            }
        });
    }

    public class MuseMediaBridge {
        @JavascriptInterface
        public void update(
                String title,
                String artist,
                String album,
                String coverUrl,
                double durationMs,
                double positionMs,
                boolean isPlaying
        ) {
            Intent intent = new Intent(MainActivity.this, MediaPlaybackService.class);
            intent.setAction(MediaPlaybackService.ACTION_UPDATE);
            intent.putExtra(MediaPlaybackService.EXTRA_TITLE, title);
            intent.putExtra(MediaPlaybackService.EXTRA_ARTIST, artist);
            intent.putExtra(MediaPlaybackService.EXTRA_ALBUM, album);
            intent.putExtra(MediaPlaybackService.EXTRA_COVER_URL, coverUrl);
            intent.putExtra(MediaPlaybackService.EXTRA_DURATION_MS, durationMs);
            intent.putExtra(MediaPlaybackService.EXTRA_POSITION_MS, positionMs);
            intent.putExtra(MediaPlaybackService.EXTRA_IS_PLAYING, isPlaying);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                ContextCompat.startForegroundService(MainActivity.this, intent);
            } else {
                startService(intent);
            }
        }

        @JavascriptInterface
        public void updatePosition(double durationMs, double positionMs, boolean isPlaying) {
            Intent intent = new Intent(MainActivity.this, MediaPlaybackService.class);
            intent.setAction(MediaPlaybackService.ACTION_POSITION);
            intent.putExtra(MediaPlaybackService.EXTRA_DURATION_MS, durationMs);
            intent.putExtra(MediaPlaybackService.EXTRA_POSITION_MS, positionMs);
            intent.putExtra(MediaPlaybackService.EXTRA_IS_PLAYING, isPlaying);
            startService(intent);
        }

        @JavascriptInterface
        public void clear() {
            Intent intent = new Intent(MainActivity.this, MediaPlaybackService.class);
            intent.setAction(MediaPlaybackService.ACTION_STOP);
            startService(intent);
        }
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        instanceRef = new WeakReference<>(this);
        EdgeToEdge.enable(this);

        // Configure WebView for GPU rendering, uninterrupted audio playback, and offline storage.
        if (getBridge() != null && getBridge().getWebView() != null) {
            WebView webView = getBridge().getWebView();
            webView.setLayerType(View.LAYER_TYPE_HARDWARE, null);
            webView.setOverScrollMode(View.OVER_SCROLL_NEVER);
            webView.addJavascriptInterface(new MuseMediaBridge(), "MuseAndroidMedia");

            WebSettings settings = webView.getSettings();
            settings.setMediaPlaybackRequiresUserGesture(false);
            settings.setDomStorageEnabled(true);
            settings.setDatabaseEnabled(true);
            settings.setCacheMode(WebSettings.LOAD_DEFAULT);
        }

        // Request notification permission on Android 13+ so media playback controls appear.
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS)
                    != PackageManager.PERMISSION_GRANTED) {
                ActivityCompat.requestPermissions(
                        this,
                        new String[]{Manifest.permission.POST_NOTIFICATIONS},
                        REQUEST_POST_NOTIFICATIONS
                );
            }
        }
    }

    @Override
    public void onDestroy() {
        MainActivity current = instanceRef.get();
        if (current == this) {
            instanceRef = new WeakReference<>(null);
        }
        super.onDestroy();
    }
}

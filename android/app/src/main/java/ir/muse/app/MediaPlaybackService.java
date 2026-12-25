package ir.muse.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.BroadcastReceiver;
import android.content.ComponentCallbacks2;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.ServiceInfo;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.media.AudioManager;
import android.media.MediaMetadata;
import android.media.session.MediaSession;
import android.media.session.PlaybackState;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.os.SystemClock;
import android.util.LruCache;
import androidx.core.content.ContextCompat;
import java.io.InputStream;
import java.lang.ref.WeakReference;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Native Android foreground media playback service backed by the platform
 * MediaSession + Notification.MediaStyle with:
 * - Prev / Play-Pause / Next / Like (Heart) actions
 * - Live seek bar & artwork bitmap with LRU caching
 * - Becoming-noisy headphone disconnect handling
 * - Zero audio-focus self-pause race (WebView Chromium owns focus)
 */
public class MediaPlaybackService extends Service {

    public static final String CHANNEL_ID = "muse_media_playback";
    public static final int NOTIFICATION_ID = 4201;

    public static final String ACTION_UPDATE = "ir.muse.app.action.UPDATE";
    public static final String ACTION_STOP = "ir.muse.app.action.STOP";
    public static final String ACTION_PLAY_PAUSE = "ir.muse.app.action.PLAY_PAUSE";
    public static final String ACTION_NEXT = "ir.muse.app.action.NEXT";
    public static final String ACTION_PREV = "ir.muse.app.action.PREV";
    public static final String ACTION_LIKE = "ir.muse.app.action.LIKE";

    public static final String EXTRA_TITLE = "title";
    public static final String EXTRA_ARTIST = "artist";
    public static final String EXTRA_ALBUM = "album";
    public static final String EXTRA_COVER_URL = "cover_url";
    public static final String EXTRA_DURATION_MS = "duration_ms";
    public static final String EXTRA_POSITION_MS = "position_ms";
    public static final String EXTRA_IS_PLAYING = "is_playing";

    private static final long SUPPORTED_ACTIONS =
            PlaybackState.ACTION_PLAY
                    | PlaybackState.ACTION_PAUSE
                    | PlaybackState.ACTION_PLAY_PAUSE
                    | PlaybackState.ACTION_SKIP_TO_NEXT
                    | PlaybackState.ACTION_SKIP_TO_PREVIOUS
                    | PlaybackState.ACTION_SEEK_TO
                    | PlaybackState.ACTION_STOP;

    private static WeakReference<MediaPlaybackService> activeInstance = new WeakReference<>(null);

    public static void updatePositionIfRunning(long durationMs, long positionMs, boolean playing) {
        MediaPlaybackService svc = activeInstance.get();
        if (svc == null) return;
        svc.mainHandler.post(() -> svc.applyPositionUpdate(durationMs, positionMs, playing));
    }

    public static void setLikedIfRunning(boolean liked) {
        MediaPlaybackService svc = activeInstance.get();
        if (svc == null) return;
        svc.mainHandler.post(() -> {
            if (svc.isLiked == liked) return;
            svc.isLiked = liked;
            svc.syncSessionAndNotification();
        });
    }

    private MediaSession mediaSession;
    private PowerManager.WakeLock wakeLock;
    private final ExecutorService artworkExecutor = Executors.newSingleThreadExecutor();
    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private final LruCache<String, Bitmap> artworkCache = new LruCache<>(8);

    private String currentTitle = "MUSE";
    private String currentArtist = "در حال پخش";
    private String currentAlbum = "";
    private String currentCoverUrl = "";
    private Bitmap currentArtwork = null;
    private long currentDurationMs = 0L;
    private long currentPositionMs = 0L;
    private boolean isPlaying = false;
    private boolean isLiked = false;
    private boolean noisyReceiverRegistered = false;

    private final BroadcastReceiver becomingNoisyReceiver = new BroadcastReceiver() {
        @Override
        public void onReceive(Context context, Intent intent) {
            if (AudioManager.ACTION_AUDIO_BECOMING_NOISY.equals(intent.getAction()) && isPlaying) {
                isPlaying = false;
                releaseWakeLock();
                MainActivity.dispatchMediaAction("pause", -1);
                syncSessionAndNotification();
            }
        }
    };

    @Override
    public void onCreate() {
        super.onCreate();
        activeInstance = new WeakReference<>(this);
        createNotificationChannel();

        PowerManager pm = (PowerManager) getSystemService(POWER_SERVICE);
        if (pm != null) {
            wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "MUSE::MediaPlayback");
            wakeLock.setReferenceCounted(false);
        }

        mediaSession = new MediaSession(this, "MUSEMediaSession");
        mediaSession.setCallback(new MediaSession.Callback() {
            @Override
            public void onPlay() {
                isPlaying = true;
                acquireWakeLock();
                registerNoisyReceiver();
                MainActivity.dispatchMediaAction("play", -1);
                syncSessionAndNotification();
            }

            @Override
            public void onPause() {
                isPlaying = false;
                releaseWakeLock();
                unregisterNoisyReceiver();
                MainActivity.dispatchMediaAction("pause", -1);
                syncSessionAndNotification();
            }

            @Override
            public void onSkipToNext() {
                MainActivity.dispatchMediaAction("next", -1);
            }

            @Override
            public void onSkipToPrevious() {
                MainActivity.dispatchMediaAction("previous", -1);
            }

            @Override
            public void onSeekTo(long pos) {
                currentPositionMs = Math.max(0L, pos);
                MainActivity.dispatchMediaAction("seek", currentPositionMs);
                updatePlaybackState();
            }

            @Override
            public void onCustomAction(String action, android.os.Bundle extras) {
                if (ACTION_LIKE.equals(action)) {
                    toggleLikeFromSystem();
                }
            }

            @Override
            public void onStop() {
                stopPlaybackService();
            }
        });
        mediaSession.setActive(true);
    }

    private void toggleLikeFromSystem() {
        isLiked = !isLiked;
        MainActivity.dispatchMediaAction("like", -1);
        syncSessionAndNotification();
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent == null) return START_NOT_STICKY;

        String action = intent.getAction();
        if (ACTION_STOP.equals(action)) {
            stopPlaybackService();
            return START_NOT_STICKY;
        }

        if (ACTION_PLAY_PAUSE.equals(action)) {
            if (isPlaying) {
                mediaSession.getController().getTransportControls().pause();
            } else {
                mediaSession.getController().getTransportControls().play();
            }
            return START_STICKY;
        }

        if (ACTION_NEXT.equals(action)) {
            mediaSession.getController().getTransportControls().skipToNext();
            return START_STICKY;
        }

        if (ACTION_PREV.equals(action)) {
            mediaSession.getController().getTransportControls().skipToPrevious();
            return START_STICKY;
        }

        if (ACTION_LIKE.equals(action)) {
            toggleLikeFromSystem();
            return START_STICKY;
        }

        if (ACTION_UPDATE.equals(action)) {
            String title = intent.getStringExtra(EXTRA_TITLE);
            String artist = intent.getStringExtra(EXTRA_ARTIST);
            String album = intent.getStringExtra(EXTRA_ALBUM);
            String coverUrl = intent.getStringExtra(EXTRA_COVER_URL);
            long dur = (long) intent.getDoubleExtra(EXTRA_DURATION_MS, currentDurationMs);
            long pos = (long) intent.getDoubleExtra(EXTRA_POSITION_MS, currentPositionMs);

            if (title != null && !title.isEmpty()) currentTitle = title;
            if (artist != null && !artist.isEmpty()) currentArtist = artist;
            if (album != null) currentAlbum = album;
            currentDurationMs = Math.max(0L, dur);
            currentPositionMs = Math.max(0L, pos);
            isPlaying = intent.getBooleanExtra(EXTRA_IS_PLAYING, false);

            if (isPlaying) {
                acquireWakeLock();
                registerNoisyReceiver();
            } else {
                releaseWakeLock();
                unregisterNoisyReceiver();
            }

            if (coverUrl != null && !coverUrl.equals(currentCoverUrl)) {
                currentCoverUrl = coverUrl;
                Bitmap cached = artworkCache.get(coverUrl);
                if (cached != null && !cached.isRecycled()) {
                    currentArtwork = cached;
                } else {
                    currentArtwork = null;
                    loadArtworkAsync(coverUrl);
                }
            }

            syncSessionAndNotification();
        }

        return START_STICKY;
    }

    private void applyPositionUpdate(long dur, long pos, boolean playing) {
        if (mediaSession == null) return;
        boolean metadataChanged = dur > 0 && dur != currentDurationMs;
        currentDurationMs = Math.max(0L, dur);
        currentPositionMs = Math.max(0L, pos);

        if (playing != isPlaying) {
            isPlaying = playing;
            if (isPlaying) {
                acquireWakeLock();
                registerNoisyReceiver();
            } else {
                releaseWakeLock();
                unregisterNoisyReceiver();
            }
            syncSessionAndNotification();
        } else {
            if (metadataChanged) updateMetadata();
            updatePlaybackState();
        }
    }

    private void syncSessionAndNotification() {
        if (mediaSession == null) return;
        mediaSession.setActive(true);
        updateMetadata();
        updatePlaybackState();
        showForegroundNotification();
    }

    private void updateMetadata() {
        if (mediaSession == null) return;
        MediaMetadata.Builder builder = new MediaMetadata.Builder()
                .putString(MediaMetadata.METADATA_KEY_TITLE, currentTitle)
                .putString(MediaMetadata.METADATA_KEY_ARTIST, currentArtist)
                .putString(MediaMetadata.METADATA_KEY_ALBUM, currentAlbum)
                .putLong(MediaMetadata.METADATA_KEY_DURATION, currentDurationMs);

        if (currentArtwork != null && !currentArtwork.isRecycled()) {
            builder.putBitmap(MediaMetadata.METADATA_KEY_ALBUM_ART, currentArtwork);
            builder.putBitmap(MediaMetadata.METADATA_KEY_DISPLAY_ICON, currentArtwork);
        }
        mediaSession.setMetadata(builder.build());
    }

    private void updatePlaybackState() {
        if (mediaSession == null) return;
        int state = isPlaying ? PlaybackState.STATE_PLAYING : PlaybackState.STATE_PAUSED;
        float speed = isPlaying ? 1.0f : 0.0f;

        int heartIcon = isLiked
                ? R.drawable.ic_media_heart_filled
                : R.drawable.ic_media_heart_outline;
        String likeLabel = isLiked ? "حذف از علاقه‌مندی‌ها" : "افزودن به علاقه‌مندی‌ها";

        PlaybackState.CustomAction likeAction = new PlaybackState.CustomAction.Builder(
                ACTION_LIKE, likeLabel, heartIcon
        ).build();

        PlaybackState playbackState = new PlaybackState.Builder()
                .setActions(SUPPORTED_ACTIONS)
                .addCustomAction(likeAction)
                .setState(state, currentPositionMs, speed, SystemClock.elapsedRealtime())
                .build();
        mediaSession.setPlaybackState(playbackState);
    }

    private void showForegroundNotification() {
        Notification notification = buildMediaNotification();
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                startForeground(
                        NOTIFICATION_ID,
                        notification,
                        ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK
                );
            } else {
                startForeground(NOTIFICATION_ID, notification);
            }
        } catch (Exception ignored) {
            NotificationManager manager = getSystemService(NotificationManager.class);
            if (manager != null) {
                manager.notify(NOTIFICATION_ID, notification);
            }
        }
    }

    private Notification buildMediaNotification() {
        Intent openIntent = new Intent(this, MainActivity.class);
        openIntent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent contentIntent = PendingIntent.getActivity(
                this,
                0,
                openIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        PendingIntent prevIntent = serviceIntent(ACTION_PREV, 1);
        PendingIntent playPauseIntent = serviceIntent(ACTION_PLAY_PAUSE, 2);
        PendingIntent nextIntent = serviceIntent(ACTION_NEXT, 3);
        PendingIntent likeIntent = serviceIntent(ACTION_LIKE, 4);

        int toggleIcon = isPlaying
                ? android.R.drawable.ic_media_pause
                : android.R.drawable.ic_media_play;
        String toggleLabel = isPlaying ? "توقف" : "پخش";
        int heartIcon = isLiked
                ? R.drawable.ic_media_heart_filled
                : R.drawable.ic_media_heart_outline;
        String likeLabel = isLiked ? "حذف از علاقه‌مندی‌ها" : "علاقه‌مندی";

        Notification.MediaStyle mediaStyle = new Notification.MediaStyle()
                .setMediaSession(mediaSession.getSessionToken())
                .setShowActionsInCompactView(0, 1, 2);

        Notification.Builder builder = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                ? new Notification.Builder(this, CHANNEL_ID)
                : new Notification.Builder(this);

        builder.setSmallIcon(R.mipmap.ic_launcher)
                .setContentTitle(currentTitle)
                .setContentText(currentArtist)
                .setSubText(currentAlbum.isEmpty() ? null : currentAlbum)
                .setContentIntent(contentIntent)
                .setVisibility(Notification.VISIBILITY_PUBLIC)
                .setOngoing(isPlaying)
                .setOnlyAlertOnce(true)
                .setShowWhen(false)
                .setCategory(Notification.CATEGORY_TRANSPORT)
                .setStyle(mediaStyle)
                .addAction(new Notification.Action.Builder(
                        android.R.drawable.ic_media_previous, "قبلی", prevIntent).build())
                .addAction(new Notification.Action.Builder(
                        toggleIcon, toggleLabel, playPauseIntent).build())
                .addAction(new Notification.Action.Builder(
                        android.R.drawable.ic_media_next, "بعدی", nextIntent).build())
                .addAction(new Notification.Action.Builder(
                        heartIcon, likeLabel, likeIntent).build());

        if (currentArtwork != null && !currentArtwork.isRecycled()) {
            builder.setLargeIcon(currentArtwork);
        }

        return builder.build();
    }

    private void loadArtworkAsync(String url) {
        if (url == null || url.isEmpty() || !url.startsWith("http")) return;
        final String targetUrl = url;
        artworkExecutor.execute(() -> {
            HttpURLConnection conn = null;
            try {
                conn = (HttpURLConnection) new URL(targetUrl).openConnection();
                conn.setConnectTimeout(6000);
                conn.setReadTimeout(8000);
                conn.setDoInput(true);
                conn.connect();
                if (conn.getResponseCode() != HttpURLConnection.HTTP_OK) return;

                try (InputStream stream = conn.getInputStream()) {
                    Bitmap raw = BitmapFactory.decodeStream(stream);
                    if (raw == null) return;
                    int maxDim = 512;
                    int w = raw.getWidth();
                    int h = raw.getHeight();
                    Bitmap scaled = raw;
                    if (w > maxDim || h > maxDim) {
                        float scale = Math.min((float) maxDim / w, (float) maxDim / h);
                        scaled = Bitmap.createScaledBitmap(
                                raw,
                                Math.max(1, Math.round(w * scale)),
                                Math.max(1, Math.round(h * scale)),
                                true
                        );
                        if (scaled != raw) raw.recycle();
                    }
                    final Bitmap finalBitmap = scaled;
                    artworkCache.put(targetUrl, finalBitmap);
                    mainHandler.post(() -> {
                        if (!targetUrl.equals(currentCoverUrl)) return;
                        currentArtwork = finalBitmap;
                        syncSessionAndNotification();
                    });
                }
            } catch (Exception ignored) {
                // Keep notification functional even if cover download fails
            } finally {
                if (conn != null) conn.disconnect();
            }
        });
    }

    @Override
    public void onTrimMemory(int level) {
        super.onTrimMemory(level);
        if (level >= ComponentCallbacks2.TRIM_MEMORY_RUNNING_LOW) {
            artworkCache.evictAll();
        }
    }

    private void registerNoisyReceiver() {
        if (noisyReceiverRegistered) return;
        try {
            ContextCompat.registerReceiver(
                    this,
                    becomingNoisyReceiver,
                    new IntentFilter(AudioManager.ACTION_AUDIO_BECOMING_NOISY),
                    ContextCompat.RECEIVER_NOT_EXPORTED
            );
            noisyReceiverRegistered = true;
        } catch (Exception ignored) {
        }
    }

    private void unregisterNoisyReceiver() {
        if (!noisyReceiverRegistered) return;
        try {
            unregisterReceiver(becomingNoisyReceiver);
        } catch (IllegalArgumentException ignored) {
        }
        noisyReceiverRegistered = false;
    }

    private PendingIntent serviceIntent(String action, int requestCode) {
        Intent i = new Intent(this, MediaPlaybackService.class);
        i.setAction(action);
        return PendingIntent.getService(
                this,
                requestCode,
                i,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
    }

    private void createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(
                    CHANNEL_ID,
                    "پخش موسیقی MUSE",
                    NotificationManager.IMPORTANCE_LOW
            );
            channel.setDescription("کنترل پخش موسیقی در پنل مدیا، صفحه قفل و پس‌زمینه");
            channel.setShowBadge(false);
            channel.setSound(null, null);
            NotificationManager manager = getSystemService(NotificationManager.class);
            if (manager != null) {
                manager.createNotificationChannel(channel);
            }
        }
    }

    private void acquireWakeLock() {
        if (wakeLock != null && !wakeLock.isHeld()) {
            wakeLock.acquire(4 * 60 * 60 * 1000L);
        }
    }

    private void releaseWakeLock() {
        if (wakeLock != null && wakeLock.isHeld()) {
            wakeLock.release();
        }
    }

    private void stopPlaybackService() {
        isPlaying = false;
        unregisterNoisyReceiver();
        releaseWakeLock();
        if (mediaSession != null) {
            mediaSession.setActive(false);
        }
        stopForeground(STOP_FOREGROUND_REMOVE);
        stopSelf();
    }

    @Override
    public void onTaskRemoved(Intent rootIntent) {
        if (!isPlaying) {
            stopPlaybackService();
        }
        super.onTaskRemoved(rootIntent);
    }

    @Override
    public void onDestroy() {
        MediaPlaybackService cur = activeInstance.get();
        if (cur == this) activeInstance = new WeakReference<>(null);
        unregisterNoisyReceiver();
        releaseWakeLock();
        artworkExecutor.shutdownNow();
        artworkCache.evictAll();
        if (mediaSession != null) {
            mediaSession.release();
            mediaSession = null;
        }
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}

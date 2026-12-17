package com.computefrontier.tycoon.advanced;

import android.os.Handler;
import android.os.Looper;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.speech.tts.Voice;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.Locale;
import java.util.Set;

/** On-demand playback for WebViews without Web Speech. Never request a network voice. */
@CapacitorPlugin(name = "AriaVoice")
public final class AriaVoice extends Plugin {
    private final Handler main = new Handler(Looper.getMainLooper());
    private TextToSpeech player;
    private PluginCall pending;
    private Runnable timeout;
    private boolean destroyed;

    @PluginMethod public void speak(PluginCall call) {
        final String text = call.getString("text");
        if (text == null || text.trim().isEmpty() || text.length() > 2000) {
            call.reject("Invalid briefing");
            return;
        }
        main.post(() -> {
            if (destroyed) {
                call.reject("Voice closed");
                return;
            }
            stopCurrent();
            pending = call;
            timeout = () -> finish(call, false);
            main.postDelayed(timeout, 10000);
            try {
                player = new TextToSpeech(getContext().getApplicationContext(),
                    status -> main.post(() -> read(call, text, status)));
            } catch (RuntimeException e) {
                finish(call, false);
            }
        });
    }

    private Voice installedVoice() {
        Set<Voice> voices = player.getVoices();
        Voice best = null;
        if (voices != null) for (Voice voice : voices) {
            if (voice == null || voice.isNetworkConnectionRequired() ||
                voice.getLocale() == null || !"en".equals(voice.getLocale().getLanguage())) continue;
            if (voice.getFeatures() != null &&
                voice.getFeatures().contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED)) continue;
            if (voice.getLocale().equals(Locale.getDefault())) return voice;
            if (best == null || voice.getQuality() > best.getQuality()) best = voice;
        }
        return best;
    }

    private void read(PluginCall call, String message, int status) {
        if (pending != call) return;
        try {
            Voice local = status == TextToSpeech.SUCCESS ? installedVoice() : null;
            if (local == null || player.setVoice(local) != TextToSpeech.SUCCESS) {
                finish(call, false);
                return;
            }
            player.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                @Override public void onStart(String id) {}
                @Override public void onDone(String id) { main.post(() -> finish(call, true)); }
                @Override public void onStop(String id, boolean interrupted) { main.post(() -> finish(call, true)); }
                @Override public void onError(String id) { main.post(() -> finish(call, false)); }
            });
            main.removeCallbacks(timeout);
            main.postDelayed(timeout, 90000);
            if (player.speak(message, TextToSpeech.QUEUE_FLUSH, null, "aria") != TextToSpeech.SUCCESS) {
                finish(call, false);
            }
        } catch (RuntimeException e) {
            finish(call, false);
        }
    }

    // Serialize stale callbacks with teardown. A prior utterance must never close a new one.
    private void finish(PluginCall call, boolean ok) {
        if (pending != call) return;
        pending = null;
        main.removeCallbacks(timeout);
        timeout = null;
        TextToSpeech old = player;
        player = null;
        if (old != null) {
            try { old.stop(); } catch (RuntimeException ignored) {}
            try { old.shutdown(); } catch (RuntimeException ignored) {}
        }
        if (ok) call.resolve();
        else call.reject("Install an offline English voice in Android text-to-speech settings.");
    }

    private void stopCurrent() {
        if (pending != null) finish(pending, true);
    }
    @PluginMethod public void stop(PluginCall call) {
        main.post(() -> { stopCurrent(); call.resolve(); });
    }
    @Override protected void handleOnPause() {
        main.post(this::stopCurrent);
    }
    @Override protected void handleOnDestroy() {
        main.post(() -> { destroyed = true; stopCurrent(); });
    }
}

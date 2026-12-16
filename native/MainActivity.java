package com.computefrontier.tycoon.studio;

import android.os.Bundle;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.WebView;
import android.webkit.RenderProcessGoneDetail;
import android.os.SystemClock;
import com.getcapacitor.WebViewListener;

import androidx.core.splashscreen.SplashScreen;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private static long lastRestart = -30000;
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        SplashScreen.installSplashScreen(this);
        // On Android 8+ the WebView process can be reclaimed independently.
        // Drop the dead view, then let Capacitor build a fresh bridge and show
        // the title screen. Never keep relaunching a failing renderer.
        bridgeBuilder.addWebViewListener(new WebViewListener() {
            @Override
            public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                if (view.getParent() instanceof ViewGroup) {
                    ((ViewGroup) view.getParent()).removeView(view);
                }
                if (!isFinishing() && !isDestroyed()) {
                    long now = SystemClock.elapsedRealtime();
                    if (now - lastRestart > 15000) {
                        lastRestart = now;
                        recreate();
                    } else {
                        finish();
                    }
                }
                // BridgeActivity disposes of the old WebView during detach.
                return true;
            }
        });
        super.onCreate(savedInstanceState);
        enterFullscreen();
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        // Restore immersive mode after the unlock screen or a system dialog.
        if (hasFocus) enterFullscreen();
    }

    private void enterFullscreen() {
        View decor = getWindow().getDecorView();
        WindowInsetsControllerCompat bars = WindowCompat.getInsetsController(getWindow(), decor);
        bars.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        bars.hide(WindowInsetsCompat.Type.systemBars());
    }
}

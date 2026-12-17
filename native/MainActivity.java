package com.computefrontier.tycoon.advanced;

import android.os.Bundle;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.WebView;
import android.webkit.RenderProcessGoneDetail;
import android.view.MotionEvent;
import com.getcapacitor.WebViewListener;

import androidx.core.splashscreen.SplashScreen;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    // Recreate at most once before the next user interaction, even if a
    // low-memory phone takes a long time to start the WebView.
    private static boolean recovering;

    @Override
    public boolean dispatchTouchEvent(MotionEvent event) {
        if (event.getActionMasked() == MotionEvent.ACTION_DOWN) recovering = false;
        return super.dispatchTouchEvent(event);
    }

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
                    if (!recovering) {
                        recovering = true;
                        recreate();
                    } else {
                        finish();
                    }
                }
                // BridgeActivity disposes of the old WebView during detach.
                return true;
            }
        });
        registerPlugin(CompanyStore.class);
        registerPlugin(AriaVoice.class);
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

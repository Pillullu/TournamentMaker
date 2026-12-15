package br.com.pillullu.tournamentmaker;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ComponentName;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.widget.Toast;

import androidx.browser.customtabs.CustomTabsClient;
import androidx.browser.customtabs.CustomTabsServiceConnection;
import androidx.browser.customtabs.CustomTabsSession;
import androidx.browser.trusted.TrustedWebActivityIntentBuilder;

import java.util.Collections;

public final class MainActivity extends Activity {
    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Runnable timeout = this::openInBrowser;
    private boolean bound;
    private Uri site;

    private final CustomTabsServiceConnection connection = new CustomTabsServiceConnection() {
        @Override
        public void onCustomTabsServiceConnected(ComponentName name, CustomTabsClient client) {
            if (isFinishing() || isDestroyed()) return;
            handler.removeCallbacks(timeout);
            client.warmup(0);
            CustomTabsSession session = client.newSession(null);
            if (session == null) {
                openInBrowser();
                return;
            }
            try {
                new TrustedWebActivityIntentBuilder(site).build(session)
                    .launchTrustedWebActivity(MainActivity.this);
                finish();
            } catch (ActivityNotFoundException | SecurityException error) {
                openInBrowser();
            }
        }

        @Override
        public void onServiceDisconnected(ComponentName name) {
            openInBrowser();
        }
    };

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        site = Uri.parse(getString(R.string.site));
        String browser = CustomTabsClient.getPackageName(this, Collections.singletonList("com.android.chrome"));
        if (browser != null) {
            try {
                bound = CustomTabsClient.bindCustomTabsService(this, browser, connection);
            } catch (SecurityException error) {
                bound = false;
            }
        }
        if (bound) handler.postDelayed(timeout, 3000);
        else openInBrowser();
    }

    private void openInBrowser() {
        if (isFinishing() || isDestroyed()) return;
        handler.removeCallbacks(timeout);
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, site).addCategory(Intent.CATEGORY_BROWSABLE));
        } catch (ActivityNotFoundException | SecurityException error) {
            Toast.makeText(this, "Instale um navegador para abrir o TournamentMaker.", Toast.LENGTH_LONG).show();
        }
        finish();
    }

    @Override
    protected void onDestroy() {
        handler.removeCallbacks(timeout);
        if (bound) unbindService(connection);
        super.onDestroy();
    }
}

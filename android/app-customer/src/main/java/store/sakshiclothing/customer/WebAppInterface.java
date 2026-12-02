package store.sakshiclothing.customer;

import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.os.VibratorManager;
import android.webkit.JavascriptInterface;
import android.widget.Toast;

public class WebAppInterface {
    private final Context context;

    public WebAppInterface(Context context) {
        this.context = context;
    }

    @JavascriptInterface
    public void showToast(String message) {
        try {
            Toast.makeText(context, message, Toast.LENGTH_SHORT).show();
        } catch (Throwable ignored) {}
    }

    @JavascriptInterface
    public void shareOrder(String orderNumber, String trackingUrl) {
        try {
            Intent sendIntent = new Intent();
            sendIntent.setAction(Intent.ACTION_SEND);
            sendIntent.putExtra(Intent.EXTRA_TEXT, "Track my Sakshi Clothing atelier order #" + orderNumber + " here: " + trackingUrl);
            sendIntent.setType("text/plain");

            Intent shareIntent = Intent.createChooser(sendIntent, "Share Order Details");
            shareIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            context.startActivity(shareIntent);
        } catch (Throwable t) {
            Toast.makeText(context, "Unable to share order", Toast.LENGTH_SHORT).show();
        }
    }

    @JavascriptInterface
    public void openWhatsApp(String message) {
        try {
            String url = "https://api.whatsapp.com/send?phone=919316533660&text=" + Uri.encode(message);
            Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            context.startActivity(intent);
        } catch (Throwable e) {
            Toast.makeText(context, "WhatsApp is not installed on this device", Toast.LENGTH_SHORT).show();
        }
    }

    @JavascriptInterface
    public void setSystemBarTheme(String style, String colorHex) {
        if (context instanceof androidx.appcompat.app.AppCompatActivity) {
            androidx.appcompat.app.AppCompatActivity activity = (androidx.appcompat.app.AppCompatActivity) context;
            activity.runOnUiThread(() -> {
                try {
                    androidx.core.view.WindowInsetsControllerCompat insetsController =
                            androidx.core.view.WindowCompat.getInsetsController(activity.getWindow(), activity.getWindow().getDecorView());
                    boolean isDark = "dark".equalsIgnoreCase(style);
                    if (insetsController != null) {
                        // isAppearanceLightStatusBars(true) => dark icons (for light backgrounds)
                        // isAppearanceLightStatusBars(false) => light/white icons (for dark backgrounds)
                        insetsController.setAppearanceLightStatusBars(!isDark);
                        insetsController.setAppearanceLightNavigationBars(!isDark);
                    }
                    if (colorHex != null && !colorHex.isEmpty()) {
                        int color = android.graphics.Color.parseColor(colorHex);
                        activity.getWindow().setStatusBarColor(color);
                        activity.getWindow().setNavigationBarColor(color);
                    }
                } catch (Throwable t) {
                    android.util.Log.w("SakshiCustomerApp", "setSystemBarTheme error: " + t.getMessage());
                }
            });
        }
    }

    @JavascriptInterface
    public String getAppVersion() {
        try {
            return context.getPackageManager().getPackageInfo(context.getPackageName(), 0).versionName;
        } catch (Throwable t) {
            return "1.0.3";
        }
    }

    @JavascriptInterface
    public void vibrateTouch() {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                VibratorManager vibratorManager = (VibratorManager) context.getSystemService(Context.VIBRATOR_MANAGER_SERVICE);
                if (vibratorManager != null) {
                    vibratorManager.getDefaultVibrator().vibrate(VibrationEffect.createPredefined(VibrationEffect.EFFECT_CLICK));
                }
            } else {
                Vibrator vibrator = (Vibrator) context.getSystemService(Context.VIBRATOR_SERVICE);
                if (vibrator != null) {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                        vibrator.vibrate(VibrationEffect.createPredefined(VibrationEffect.EFFECT_CLICK));
                    } else {
                        vibrator.vibrate(20);
                    }
                }
            }
        } catch (Throwable ignored) {}
    }
}

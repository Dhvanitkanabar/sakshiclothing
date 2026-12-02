package store.sakshiclothing.admin;

import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.os.VibratorManager;
import android.webkit.JavascriptInterface;
import android.widget.Toast;

public class AdminBridge {
    private final Context context;

    public AdminBridge(Context context) {
        this.context = context;
    }

    @JavascriptInterface
    public void showToast(String message) {
        try {
            Toast.makeText(context, message, Toast.LENGTH_SHORT).show();
        } catch (Throwable ignored) {}
    }

    @JavascriptInterface
    public void shareInvoice(String orderId, String invoiceUrl) {
        try {
            Intent sendIntent = new Intent();
            sendIntent.setAction(Intent.ACTION_SEND);
            sendIntent.putExtra(Intent.EXTRA_TEXT, "Invoice for Order #" + orderId + ": " + invoiceUrl);
            sendIntent.setType("text/plain");

            Intent shareIntent = Intent.createChooser(sendIntent, "Share Invoice");
            shareIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            context.startActivity(shareIntent);
        } catch (Throwable t) {
            Toast.makeText(context, "Unable to share invoice", Toast.LENGTH_SHORT).show();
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
                        insetsController.setAppearanceLightStatusBars(!isDark);
                        insetsController.setAppearanceLightNavigationBars(!isDark);
                    }
                    if (colorHex != null && !colorHex.isEmpty()) {
                        int color = android.graphics.Color.parseColor(colorHex);
                        activity.getWindow().setStatusBarColor(color);
                        activity.getWindow().setNavigationBarColor(color);
                    }
                } catch (Throwable t) {
                    android.util.Log.w("SakshiAdminApp", "setSystemBarTheme error: " + t.getMessage());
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
    public void vibrateAction() {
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
                        vibrator.vibrate(25);
                    }
                }
            }
        } catch (Throwable ignored) {}
    }
}

package store.sakshiclothing.customer;

import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.WebSettings;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebViewClient;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
    }

    @Override
    public void onStart() {
        super.onStart();
        if (bridge != null && bridge.getWebView() != null) {
            WebView webView = bridge.getWebView();
            WebSettings settings = webView.getSettings();
            settings.setAllowFileAccess(false);
            settings.setAllowContentAccess(false);
            settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
            boolean isDebug = (getApplicationInfo().flags & android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE) != 0;
            WebView.setWebContentsDebuggingEnabled(isDebug);

            webView.setWebViewClient(new BridgeWebViewClient(bridge) {
                @Override
                public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                    Uri uri = request.getUrl();
                    String scheme = uri.getScheme();
                    if (scheme != null && (scheme.equals("upi") || 
                                           scheme.equals("phonepe") || 
                                           scheme.equals("paytmmp") || 
                                           scheme.equals("tez") || 
                                           scheme.equals("whatsapp") || 
                                           scheme.equals("intent"))) {
                        try {
                            Intent intent;
                            if (scheme.equals("intent")) {
                                intent = Intent.parseUri(uri.toString(), Intent.URI_INTENT_SCHEME);
                                String fallback = intent.getStringExtra("browser_fallback_url");
                                if (getPackageManager().resolveActivity(intent, 0) == null && fallback != null) {
                                    Uri fallbackUri = Uri.parse(fallback);
                                    String host = fallbackUri.getHost();
                                    if ("https".equalsIgnoreCase(fallbackUri.getScheme()) && host != null &&
                                        (host.endsWith("sakshiclothing.store") || host.endsWith("razorpay.com"))) {
                                        view.loadUrl(fallback);
                                        return true;
                                    }
                                }
                            } else {
                                intent = new Intent(Intent.ACTION_VIEW, uri);
                            }
                            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                            startActivity(intent);
                            return true;
                        } catch (Exception e) {
                            return true; // prevent webview error
                        }
                    }
                    return super.shouldOverrideUrlLoading(view, request);
                }
            });
        }
    }
}

package store.sakshiclothing.customer;

import android.Manifest;
import android.annotation.SuppressLint;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.NetworkRequest;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.Log;
import android.view.MotionEvent;
import android.view.View;
import android.webkit.CookieManager;
import android.webkit.GeolocationPermissions;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import androidx.activity.OnBackPressedCallback;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.content.ContextCompat;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import java.util.Locale;

import store.sakshiclothing.customer.databinding.ActivityMainBinding;

/**
 * Sakshi Clothing Customer Android Application
 * Unified single-source-of-truth container with persistent session synchronization,
 * hardware acceleration, native Razorpay & UPI intent handling, and offline auto-reconnect.
 */
public class MainActivity extends AppCompatActivity {

    private static final String TAG = "SakshiCustomerApp";

    private ActivityMainBinding binding;
    private ValueCallback<Uri[]> fileUploadCallback;
    private ActivityResultLauncher<Intent> filePickerLauncher;
    private ActivityResultLauncher<String> locationPermissionLauncher;
    private GeolocationPermissions.Callback pendingGeoCallback;
    private String pendingGeoOrigin;
    private ConnectivityManager connectivityManager;
    private ConnectivityManager.NetworkCallback networkCallback;
    private boolean isNetworkCallbackRegistered = false;

    private int currentSafeTop = 0;
    private int currentSafeBottom = 0;
    private int currentSafeLeft = 0;
    private int currentSafeRight = 0;
    private int currentImeHeight = 0;
    private boolean currentKeyboardOpen = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        // Install uncaught exception safeguard
        final Thread.UncaughtExceptionHandler defaultHandler = Thread.getDefaultUncaughtExceptionHandler();
        Thread.setDefaultUncaughtExceptionHandler((thread, throwable) -> {
            Log.e(TAG, "Uncaught exception in " + thread.getName(), throwable);
            if (defaultHandler != null) {
                defaultHandler.uncaughtException(thread, throwable);
            }
        });

        try {
            binding = ActivityMainBinding.inflate(getLayoutInflater());
            setContentView(binding.getRoot());

            setupEdgeToEdgeAndWindowInsets();
            initFilePicker();
            setupHardwareBackHandler();
            setupSwipeRefresh();
            setupOfflineRetry();
            setupNetworkObserver();
            setupWebView();

            String targetUrl = getIntent() != null && getIntent().getDataString() != null
                    ? getIntent().getDataString()
                    : getString(R.string.customer_store_url);
            loadCustomerUrl(targetUrl);
        } catch (Throwable t) {
            Log.e(TAG, "Fatal error during MainActivity onCreate", t);
            showFatalErrorView();
        }
    }

    private void initFilePicker() {
        filePickerLauncher = registerForActivityResult(
                new ActivityResultContracts.StartActivityForResult(),
                result -> {
                    try {
                        if (result.getResultCode() == RESULT_OK && result.getData() != null) {
                            Uri[] results = WebChromeClient.FileChooserParams.parseResult(result.getResultCode(), result.getData());
                            if (fileUploadCallback != null) {
                                fileUploadCallback.onReceiveValue(results);
                            }
                        } else {
                            if (fileUploadCallback != null) {
                                fileUploadCallback.onReceiveValue(null);
                            }
                        }
                    } catch (Throwable t) {
                        Log.e(TAG, "File picker result handling error", t);
                        if (fileUploadCallback != null) {
                            fileUploadCallback.onReceiveValue(null);
                        }
                    } finally {
                        fileUploadCallback = null;
                    }
                }
        );

        locationPermissionLauncher = registerForActivityResult(
                new ActivityResultContracts.RequestPermission(),
                isGranted -> {
                    if (pendingGeoCallback != null && pendingGeoOrigin != null) {
                        pendingGeoCallback.invoke(pendingGeoOrigin, isGranted, false);
                    }
                    pendingGeoCallback = null;
                    pendingGeoOrigin = null;
                }
        );
    }

    @Override
    protected void onResume() {
        super.onResume();
        safeFlushCookies();
    }

    @Override
    protected void onPause() {
        super.onPause();
        safeFlushCookies();
    }

    @Override
    protected void onStop() {
        super.onStop();
        safeFlushCookies();
    }

    @Override
    protected void onDestroy() {
        super.onDestroy();
        unregisterNetworkObserver();
    }

    private void safeFlushCookies() {
        try {
            CookieManager.getInstance().flush();
        } catch (Throwable t) {
            Log.w(TAG, "CookieManager.flush non-fatal error: " + t.getMessage());
        }
    }

    private void loadCustomerUrl(String url) {
        try {
            binding.progressBar.setVisibility(View.VISIBLE);
            binding.webView.loadUrl(url);
        } catch (Throwable t) {
            Log.e(TAG, "Failed to load URL: " + url, t);
            showOfflineView();
        }
    }

    private void setupHardwareBackHandler() {
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                try {
                    if (binding.webView.canGoBack()) {
                        binding.webView.goBack();
                    } else {
                        setEnabled(false);
                        getOnBackPressedDispatcher().onBackPressed();
                    }
                } catch (Throwable t) {
                    setEnabled(false);
                    getOnBackPressedDispatcher().onBackPressed();
                }
            }
        });
    }

    private void setupEdgeToEdgeAndWindowInsets() {
        try {
            WindowCompat.setDecorFitsSystemWindows(getWindow(), false);

            WindowInsetsControllerCompat insetsController =
                    WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
            if (insetsController != null) {
                insetsController.setAppearanceLightStatusBars(true);
                insetsController.setAppearanceLightNavigationBars(true);
            }

            ViewCompat.setOnApplyWindowInsetsListener(binding.getRoot(), (v, windowInsets) -> {
                Insets systemBars = windowInsets.getInsets(
                        WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout()
                );
                Insets ime = windowInsets.getInsets(WindowInsetsCompat.Type.ime());
                boolean isKeyboardOpen = windowInsets.isVisible(WindowInsetsCompat.Type.ime());

                float density = getResources().getDisplayMetrics().density;
                if (density <= 0) density = 1.0f;

                currentSafeTop = Math.round(systemBars.top / density);
                currentSafeBottom = Math.round(systemBars.bottom / density);
                currentSafeLeft = Math.round(systemBars.left / density);
                currentSafeRight = Math.round(systemBars.right / density);
                currentImeHeight = Math.round(ime.bottom / density);
                currentKeyboardOpen = isKeyboardOpen;

                injectSafeAreasToWebView();
                return windowInsets;
            });
        } catch (Throwable t) {
            Log.e(TAG, "Error setting up edge-to-edge insets", t);
        }
    }

    private void injectSafeAreasToWebView() {
        if (binding == null || binding.webView == null) return;
        String js = String.format(Locale.US,
                "(() => {" +
                "  const root = document.documentElement;" +
                "  if (!root) return;" +
                "  root.style.setProperty('--safe-top', '%dpx');" +
                "  root.style.setProperty('--safe-bottom', '%dpx');" +
                "  root.style.setProperty('--safe-left', '%dpx');" +
                "  root.style.setProperty('--safe-right', '%dpx');" +
                "  root.style.setProperty('--ime-height', '%dpx');" +
                "  root.setAttribute('data-keyboard-open', '%s');" +
                "})();",
                currentSafeTop, currentSafeBottom, currentSafeLeft, currentSafeRight, currentImeHeight,
                currentKeyboardOpen ? "true" : "false"
        );
        binding.webView.post(() -> {
            try {
                binding.webView.evaluateJavascript(js, null);
            } catch (Throwable ignored) {}
        });
    }

    private void setupSwipeRefresh() {
        try {
            binding.swipeRefreshLayout.setColorSchemeResources(
                    R.color.atelier_amber,
                    R.color.atelier_dark
            );
            binding.swipeRefreshLayout.setOnRefreshListener(() -> {
                try {
                    binding.webView.reload();
                } catch (Throwable t) {
                    binding.swipeRefreshLayout.setRefreshing(false);
                }
            });

            binding.swipeRefreshLayout.setOnChildScrollUpCallback((parent, child) -> {
                return binding.webView.getScrollY() > 0 || binding.webView.canScrollVertically(-1);
            });

            binding.webView.getViewTreeObserver().addOnScrollChangedListener(() -> {
                try {
                    binding.swipeRefreshLayout.setEnabled(binding.webView.getScrollY() == 0);
                } catch (Throwable ignored) {}
            });

            binding.webView.setOnTouchListener(new View.OnTouchListener() {
                private float startX = 0f;
                private float startY = 0f;

                @Override
                public boolean onTouch(View v, MotionEvent event) {
                    switch (event.getAction()) {
                        case MotionEvent.ACTION_DOWN:
                            startX = event.getX();
                            startY = event.getY();
                            break;
                        case MotionEvent.ACTION_MOVE:
                            float dx = Math.abs(event.getX() - startX);
                            float dy = Math.abs(event.getY() - startY);
                            if (dx > dy && dx > 10f) {
                                binding.swipeRefreshLayout.requestDisallowInterceptTouchEvent(true);
                            }
                            break;
                        case MotionEvent.ACTION_UP:
                        case MotionEvent.ACTION_CANCEL:
                            binding.swipeRefreshLayout.requestDisallowInterceptTouchEvent(false);
                            break;
                    }
                    return false;
                }
            });
        } catch (Throwable t) {
            Log.w(TAG, "SwipeRefresh setup non-fatal error: " + t.getMessage());
        }
    }

    private void setupOfflineRetry() {
        binding.btnRetry.setOnClickListener(v -> {
            binding.offlineContainer.setVisibility(View.GONE);
            binding.webView.setVisibility(View.VISIBLE);
            try {
                binding.webView.reload();
            } catch (Throwable t) {
                String targetUrl = getIntent() != null && getIntent().getDataString() != null
                        ? getIntent().getDataString()
                        : getString(R.string.customer_store_url);
                loadCustomerUrl(targetUrl);
            }
        });
    }

    private void showOfflineView() {
        try {
            binding.progressBar.setVisibility(View.GONE);
            binding.swipeRefreshLayout.setRefreshing(false);
            binding.webView.setVisibility(View.GONE);
            binding.offlineContainer.setVisibility(View.VISIBLE);
        } catch (Throwable ignored) {}
    }

    private void showFatalErrorView() {
        try {
            if (binding != null) {
                binding.progressBar.setVisibility(View.GONE);
                binding.webView.setVisibility(View.GONE);
                binding.offlineContainer.setVisibility(View.VISIBLE);
            }
        } catch (Throwable ignored) {}
    }

    private void setupNetworkObserver() {
        try {
            connectivityManager = (ConnectivityManager) getSystemService(Context.CONNECTIVITY_SERVICE);
            if (connectivityManager == null) return;

            networkCallback = new ConnectivityManager.NetworkCallback() {
                @Override
                public void onAvailable(Network network) {
                    runOnUiThread(() -> {
                        try {
                            if (binding.offlineContainer.getVisibility() == View.VISIBLE) {
                                binding.offlineContainer.setVisibility(View.GONE);
                                binding.webView.setVisibility(View.VISIBLE);
                                binding.webView.reload();
                            }
                        } catch (Throwable t) {
                            Log.w(TAG, "Network auto-reconnect error: " + t.getMessage());
                        }
                    });
                }
            };

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                connectivityManager.registerDefaultNetworkCallback(networkCallback);
                isNetworkCallbackRegistered = true;
            } else {
                NetworkRequest request = new NetworkRequest.Builder()
                        .addCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
                        .build();
                connectivityManager.registerNetworkCallback(request, networkCallback);
                isNetworkCallbackRegistered = true;
            }
        } catch (Throwable t) {
            Log.w(TAG, "NetworkCallback registration non-fatal error: " + t.getMessage());
            isNetworkCallbackRegistered = false;
        }
    }

    private void unregisterNetworkObserver() {
        if (isNetworkCallbackRegistered && networkCallback != null && connectivityManager != null) {
            try {
                connectivityManager.unregisterNetworkCallback(networkCallback);
            } catch (Throwable t) {
                Log.w(TAG, "NetworkCallback unregister error: " + t.getMessage());
            } finally {
                isNetworkCallbackRegistered = false;
                networkCallback = null;
            }
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    private void setupWebView() {
        WebView webView = binding.webView;

        // 1. Safe Cookie & Session Persistence
        try {
            CookieManager cookieManager = CookieManager.getInstance();
            cookieManager.setAcceptCookie(true);
            cookieManager.setAcceptThirdPartyCookies(webView, true);
        } catch (Throwable t) {
            Log.w(TAG, "CookieManager init warning: " + t.getMessage());
        }

        // 2. Safe WebSettings
        try {
            WebSettings settings = webView.getSettings();
            settings.setJavaScriptEnabled(true);
            settings.setDomStorageEnabled(true);
            settings.setDatabaseEnabled(true);
            settings.setGeolocationEnabled(true);
            settings.setLoadWithOverviewMode(true);
            settings.setUseWideViewPort(true);
            settings.setBuiltInZoomControls(false);
            settings.setDisplayZoomControls(false);
            settings.setSupportZoom(false);
            settings.setSupportMultipleWindows(false);
            settings.setJavaScriptCanOpenWindowsAutomatically(true);
            settings.setAllowFileAccess(false);
            settings.setAllowContentAccess(false);
            settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
            settings.setCacheMode(WebSettings.LOAD_DEFAULT);

            // Restrict Chrome DevTools remote debugging to debug builds only
            boolean isDebug = (getApplicationInfo().flags & android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE) != 0;
            WebView.setWebContentsDebuggingEnabled(isDebug);

            String currentUa = settings.getUserAgentString();
            if (currentUa == null) currentUa = "";
            if (!currentUa.contains("SakshiClothingAndroidApp")) {
                settings.setUserAgentString(currentUa + " SakshiClothingAndroidApp/1.0.3");
            }
        } catch (Throwable t) {
            Log.e(TAG, "WebSettings setup error", t);
        }

        // 3. Native JavaScript Interface Bridge
        try {
            webView.addJavascriptInterface(new WebAppInterface(this), "SakshiNativeApp");
            webView.addJavascriptInterface(new WebAppInterface(this), "Android");
        } catch (Throwable t) {
            Log.e(TAG, "JavaScript interface registration error", t);
        }

        // 4. WebChromeClient for File Upload, Geolocation Permissions & Window Popups
        webView.setWebChromeClient(new FileUploadChromeClient(
                binding.progressBar,
                (callback, params) -> {
                    fileUploadCallback = callback;
                    Intent intent = params != null ? params.createIntent() : null;
                    if (intent == null) {
                        intent = new Intent(Intent.ACTION_GET_CONTENT);
                        intent.setType("image/*");
                        intent.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
                    }
                    try {
                        filePickerLauncher.launch(intent);
                        return true;
                    } catch (Throwable e) {
                        Log.e(TAG, "FilePicker launch error", e);
                        if (fileUploadCallback != null) {
                            fileUploadCallback.onReceiveValue(null);
                            fileUploadCallback = null;
                        }
                        return false;
                    }
                },
                (origin, callback) -> {
                    boolean trustedOrigin = origin != null && (
                            origin.contains("sakshiclothing.store") ||
                            origin.startsWith("http://localhost") ||
                            origin.startsWith("https://localhost")
                    );
                    if (!trustedOrigin) {
                        callback.invoke(origin, false, false);
                        return;
                    }
                    if (ContextCompat.checkSelfPermission(this, Manifest.permission.ACCESS_COARSE_LOCATION)
                            == PackageManager.PERMISSION_GRANTED) {
                        callback.invoke(origin, true, false);
                    } else {
                        pendingGeoOrigin = origin;
                        pendingGeoCallback = callback;
                        locationPermissionLauncher.launch(Manifest.permission.ACCESS_COARSE_LOCATION);
                    }
                }
        ));

        // 5. WebViewClient for App Navigation, UPI, and WhatsApp Handlers
        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                if (request == null || request.getUrl() == null) return false;
                String url = request.getUrl().toString();

                // Native WhatsApp Intent
                if (url.startsWith("whatsapp://") || url.contains("wa.me") || url.contains("api.whatsapp.com")) {
                    try {
                        Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
                        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                        startActivity(intent);
                        return true;
                    } catch (Throwable ignored) {
                        return true;
                    }
                }

                // Native UPI & Payment Apps Intent (GPay, PhonePe, Paytm, BHIM)
                if (url.startsWith("upi://") || url.startsWith("phonepe://") || url.startsWith("paytmmp://") || url.startsWith("tez://")) {
                    try {
                        Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
                        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                        startActivity(intent);
                        return true;
                    } catch (Throwable ignored) {
                        return true;
                    }
                }

                // Android Intent Scheme (Razorpay, Bank UPI redirects, deep-links)
                if (url.startsWith("intent://") || url.startsWith("intent:")) {
                    try {
                        Intent intent = Intent.parseUri(url, Intent.URI_INTENT_SCHEME);
                        if (intent != null) {
                            if (getPackageManager().resolveActivity(intent, 0) != null) {
                                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                                startActivity(intent);
                                return true;
                            }
                            // Fallback to browser URL if available in intent and domain is trusted
                            String fallbackUrl = intent.getStringExtra("browser_fallback_url");
                            if (fallbackUrl != null && !fallbackUrl.isEmpty()) {
                                Uri fallbackUri = Uri.parse(fallbackUrl);
                                String host = fallbackUri.getHost();
                                if ("https".equalsIgnoreCase(fallbackUri.getScheme()) && host != null &&
                                    (host.endsWith("sakshiclothing.store") || host.endsWith("razorpay.com"))) {
                                    view.loadUrl(fallbackUrl);
                                }
                                return true;
                            }
                            // Fallback to Play Store if package is specified
                            String packageName = intent.getPackage();
                            if (packageName != null && !packageName.isEmpty()) {
                                try {
                                    Intent marketIntent = new Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=" + packageName));
                                    marketIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                                    startActivity(marketIntent);
                                    return true;
                                } catch (Throwable ignored) {}
                            }
                            return true;
                        }
                    } catch (Throwable t) {
                        Log.e(TAG, "Error handling intent scheme: " + url, t);
                        return true;
                    }
                }

                // Phone dialer & Email
                if (url.startsWith("tel:") || url.startsWith("mailto:")) {
                    try {
                        Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
                        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                        startActivity(intent);
                        return true;
                    } catch (Throwable ignored) {
                        return true;
                    }
                }

                // Standard Web Navigation
                return false;
            }

            @Override
            public void onPageStarted(WebView view, String url, Bitmap favicon) {
                super.onPageStarted(view, url, favicon);
                binding.progressBar.setVisibility(View.VISIBLE);
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                injectSafeAreasToWebView();
                binding.progressBar.setVisibility(View.GONE);
                binding.swipeRefreshLayout.setRefreshing(false);
                binding.offlineContainer.setVisibility(View.GONE);
                binding.webView.setVisibility(View.VISIBLE);
                safeFlushCookies();
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                super.onReceivedError(view, request, error);
                if (request != null && request.isForMainFrame()) {
                    showOfflineView();
                }
            }
        });
    }
}

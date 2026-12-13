package com.sidrachain.wallet;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.Manifest;
import android.content.pm.PackageManager;
import android.os.Bundle;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;
import android.webkit.WebView;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import androidx.appcompat.app.AppCompatActivity;
import androidx.localbroadcastmanager.content.LocalBroadcastManager;
import com.sidrachain.wallet.bridge.AndroidBridge;
import com.sidrachain.wallet.browser.BrowserActivity;
import com.sidrachain.wallet.browser.WebViewManager;

public class MainActivity extends AppCompatActivity {

    private WebView webView;
    private WebViewManager webViewManager;

    public static WebView walletWebView;
    public static AndroidBridge walletBridge;

    // Sidra Cold Vault: izin kamera untuk getUserMedia() (pemindai QR) di wallet WebView
    private static final int REQ_CAMERA = 7011;
    private PermissionRequest pendingWebPermission;

    public static final String ACTION_BRIDGE_REQUEST  = "com.sidrachain.wallet.BRIDGE_REQUEST";
    public static final String ACTION_BRIDGE_RESPONSE = "com.sidrachain.wallet.BRIDGE_RESPONSE";

    // Receiver: terima request dari BrowserActivity Ã¢â€ â€™ forward ke wallet WebView
    private final BroadcastReceiver bridgeReceiver = new BroadcastReceiver() {
        @Override
        public void onReceive(Context context, Intent intent) {
            if (!ACTION_BRIDGE_REQUEST.equals(intent.getAction())) return;

            String requestId = intent.getStringExtra("requestId");
            String method    = intent.getStringExtra("method");
            String params    = intent.getStringExtra("params");
            String origin    = intent.getStringExtra("origin");

            if (webView == null) {
                Intent resp = new Intent(ACTION_BRIDGE_RESPONSE);
                resp.putExtra("requestId", requestId);
                resp.putExtra("error",
                    "{\"code\":-32603,\"message\":\"Wallet tidak tersedia\"}");
                LocalBroadcastManager.getInstance(MainActivity.this)
                    .sendBroadcast(resp);
                return;
            }

            final String safeId     = sanitizeId(requestId);
            final String safeMethod = sanitizeId(method);
            final String safeOrigin = sanitizeId(origin);

            final String safeParams = (params != null ? params : "[]")
                .replace("\\", "\\\\")
                .replace("'", "\\'");

            runOnUiThread(() -> {
                String js =
                    "(function(){" +
                    "  var p;" +
                    "  try{ p=JSON.parse('" + safeParams + "'); }" +
                    "  catch(e){ p=[]; }" +
                    "  if(typeof window._androidBridgeRequest==='function'){" +
                    "    window._androidBridgeRequest('" + safeId + "','" +
                        safeMethod + "',p,'" + safeOrigin + "');" +
                    "  } else {" +
                    "    window.AndroidWallet&&window.AndroidWallet.sendResponse(" +
                    "      '" + safeId + "','null'," +
                    "      JSON.stringify({code:-32603,message:'Provider belum siap'}));" +
                    "  }" +
                    "})();";
                webView.evaluateJavascript(js, null);
            });
        }
    };

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_main);

        webView = findViewById(R.id.walletWebView);
        walletWebView = webView;

        if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.KITKAT) {
            WebView.setWebContentsDebuggingEnabled(true);
        }

        webViewManager = new WebViewManager(this, webView);
        webViewManager.setupWalletWebView();
        setupColdVaultCameraPermission();

        // Wallet WebView harus tetap hidup saat BrowserActivity ada di depan
        if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.O) {
            webView.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, false);
        }

        walletBridge = webViewManager.getBridge();
        walletBridge.setWalletWebView(walletWebView);
        walletBridge.setMainActivity(this);

        BrowserActivity.sharedBridge = walletBridge;

        LocalBroadcastManager.getInstance(this).registerReceiver(
            bridgeReceiver,
            new IntentFilter(ACTION_BRIDGE_REQUEST)
        );

        webView.loadUrl("file:///android_asset/index.html");
    }

    // ---------------------------------------------------------------
    // SIDRA COLD VAULT - izin kamera WebView
    // CATATAN: setWebChromeClient() MENGGANTIKAN client sebelumnya. Jika
    // WebViewManager.setupWalletWebView() sudah memasang WebChromeClient sendiri,
    // pindahkan dua method onPermissionRequest/onPermissionRequestCanceled di bawah
    // ke client tersebut dan hapus pemanggilan setupColdVaultCameraPermission().
    // ---------------------------------------------------------------
    private void setupColdVaultCameraPermission() {
        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onPermissionRequest(final PermissionRequest request) {
                runOnUiThread(() -> {
                    boolean wantsCamera = false, other = false;
                    for (String r : request.getResources()) {
                        if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(r)) wantsCamera = true;
                        else other = true;
                    }
                    // Hanya halaman lokal wallet (file://) + hanya kamera (bukan mikrofon dll)
                    String scheme = request.getOrigin() != null ? request.getOrigin().getScheme() : "";
                    if (!wantsCamera || other || !"file".equals(scheme)) {
                        request.deny();
                        return;
                    }
                    if (ContextCompat.checkSelfPermission(MainActivity.this, Manifest.permission.CAMERA)
                            == PackageManager.PERMISSION_GRANTED) {
                        request.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});
                    } else {
                        if (pendingWebPermission != null) pendingWebPermission.deny();
                        pendingWebPermission = request;
                        ActivityCompat.requestPermissions(MainActivity.this,
                                new String[]{Manifest.permission.CAMERA}, REQ_CAMERA);
                    }
                });
            }

            @Override
            public void onPermissionRequestCanceled(PermissionRequest request) {
                if (request == pendingWebPermission) pendingWebPermission = null;
            }
        });
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode != REQ_CAMERA || pendingWebPermission == null) return;
        PermissionRequest req = pendingWebPermission;
        pendingWebPermission = null;
        if (grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED) {
            req.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});
        } else {
            req.deny();
        }
    }

    public void sendResponseToBrowser(String requestId,
                                       String resultJson,
                                       String errorJson) {
        Intent intent = new Intent(ACTION_BRIDGE_RESPONSE);
        intent.putExtra("requestId", requestId);
        intent.putExtra("result",    resultJson);
        intent.putExtra("error",     errorJson);
        LocalBroadcastManager.getInstance(this).sendBroadcast(intent);
    }

    public void sendEventToBrowser(String eventName, String dataJson) {
        Intent intent = new Intent(ACTION_BRIDGE_RESPONSE);
        intent.putExtra("isEvent",   true);
        intent.putExtra("eventName", eventName);
        intent.putExtra("eventData", dataJson);
        LocalBroadcastManager.getInstance(this).sendBroadcast(intent);
    }

    private String sanitizeId(String input) {
        if (input == null) return "";
        String s = input.replaceAll("['\"\\\\\\n\\r\\t]", "");
        return s.length() > 500 ? s.substring(0, 500) : s;
    }

    @Override
    public void onBackPressed() {
        // Tanya JS dulu: ada modal/screen yang bisa ditutup?
        // JS akan return true jika sudah handle, false jika tidak
        if (webView != null) {
            webView.evaluateJavascript(
                "(typeof window._handleAndroidBack === 'function') ? window._handleAndroidBack() : false",
                result -> {
                    if (!"true".equals(result)) {
                        // Tidak ada modal terbuka Ã¢â‚¬â€ minimize app (bukan exit)
                        runOnUiThread(() -> {
                            if (BrowserActivity.openCount > 0 && BrowserActivity.returnToBrowserOnBack) {
                                // Wallet dibuka dari browser untuk approval -> kembali ke browser
                                Intent i = new Intent(MainActivity.this, BrowserActivity.class);
                                i.addFlags(Intent.FLAG_ACTIVITY_REORDER_TO_FRONT);
                                startActivity(i);
                            } else {
                                moveTaskToBack(true);
                            }
                        });
                    }
                }
            );
        } else {
            moveTaskToBack(true);
        }
    }

    @Override
    protected void onPause() {
        super.onPause();
        // JANGAN webView.onPause(): saat BrowserActivity di depan, wallet WebView
        // masih harus memproses request dApp (timer JS ikut berhenti kalau di-pause).
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (webView != null) webView.onResume();
    }

    @Override
    protected void onDestroy() {
        LocalBroadcastManager.getInstance(this)
            .unregisterReceiver(bridgeReceiver);
        walletWebView = null;
        walletBridge  = null;
        if (webView != null) { webView.destroy(); webView = null; }
        super.onDestroy();
    }
}

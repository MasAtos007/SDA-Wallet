# SidraWallet Android APK

Wallet non-custodial SidraChain dalam WebView (`MainActivity`) dengan browser dApp native
(`BrowserActivity`) yang menyuntikkan provider `window.ethereum` ke halaman dApp.

---

## Cara Kerja dApp

```
dApp (BrowserActivity, WebView per tab)
  │  window.ethereum  ← disuntikkan ProviderInjector (document start + onPageFinished)
  ▼
AndroidWallet.handleRequest(id, method, params, origin)      [BrowserActivity.BrowserBridge]
  ▼  LocalBroadcast ACTION_BRIDGE_REQUEST
MainActivity → wallet WebView: window._androidBridgeRequest(...)   [android-provider.js]
  ▼
_sidraProvider.request(...)                                   [provider-injection.js]
  ├─ eth_requestAccounts → popup connect / sign / tx          [connect-modal.js]
  ├─ izin origin                                              [permission-manager.js]
  └─ koneksi aktif (disimpan, bisa dicabut)                   [dapp-connection-manager.js]
  ▼
AndroidWallet.sendResponse(...) → LocalBroadcast ACTION_BRIDGE_RESPONSE → halaman dApp
```

Browser native:
- Halaman awal dengan link resmi **Sidra Chain** dan **Sidra DEX** serta banner peringatan keamanan
  (URL ada di `BrowserActivity.java`: `URL_MAIN`, `URL_DEX`).
- Multi-tab, tombol **Wallet** di header untuk kembali ke dashboard wallet tanpa menutup tab.
- Menu ⋮: cabut koneksi wallet situs aktif, salin link, tutup semua tab.
- Tombol **Browser** di dashboard wallet memanggil `AndroidWallet.openBrowserHome()`.

## P2P & Dompet BSC

Keduanya ada di `js/p2p-native.js` dan dibuka lewat tombol **P2P** di halaman utama.

- **Dompet BSC:** saldo, terima, dan kirim BNB serta USDT. Server RPC BSC dicoba bergantian.
- **Swap P2P (belum aktif):** swap SDA ⇄ USDT berbasis HTLC dengan pool milik operator.
  Aktif setelah `SIDRA_VAULT`, `usdtVault`, dan `botApiUrl` / `BOT_API_URL` di `CONFIG` diisi.
  Kontrak `SidraHtlcVault` dan `UsdtHtlcVault` belum dideploy.

## Tombol Back Android

`MainActivity.onBackPressed()` memanggil `window._handleAndroidBack()`. Penanganan utama ada di
`js/modal-zindex-patch.js`: modal paling atas ditutup lebih dulu, dan back ditahan saat transaksi
diproses. Jika tidak ada yang bisa ditutup, aplikasi diminimalkan (atau kembali ke browser dApp bila
wallet dibuka dari sana).

## Bahasa (i18n)

- Terjemahan ada di `assets/data/lang.json` (`id`, `en`, `ar`, `vi`).
- `lang.js` mengirim bahasa terpilih ke native lewat `AndroidWallet.setLanguage()`
  (disimpan di SharedPreferences `sidra_prefs`); `BrowserLang.java` membacanya untuk UI browser native.
- Key browser native berawalan `browser_*` (termasuk `browser_warning_title` dan `browser_warning`),
  key popup update berawalan `update_*`, key P2P dan Dompet BSC berawalan `p2p_*`.

## Pustaka Offline

Workflow GitHub Actions menyalin `ethers` 5.7.2 dan `html5-qrcode` 2.3.8 ke `assets/vendor/` saat build.
`index.html` memuat `vendor/ethers.min.js`, dengan `js/ethers.umd.min.js` sebagai cadangan.

## Update Aplikasi

`update-check.js` mengecek release terbaru `MasAtos007/SDA-Wallet` di GitHub (maks 1x per 6 jam,
hanya di dalam APK) dan menampilkan popup. Tombol "Perbarui" membuka halaman release lewat
`AndroidWallet.openExternal` (whitelist hanya repo SDA-Wallet).

- `versionName` diisi otomatis dari `github.run_number`, sama dengan tag rilis (`v<nomor>`).
- Perbandingan versi per segmen (`1.0.10` lebih baru dari `1.0.9`).

---

## Struktur File

```
SDA-Wallet/
├── .github/workflows/main.yml           ← build APK + buat release
├── app/
│   ├── build.gradle
│   └── src/main/
│       ├── AndroidManifest.xml
│       ├── java/com/sidrachain/wallet/
│       │   ├── MainActivity.java            ← WebView wallet + tombol back
│       │   ├── bridge/
│       │   │   └── AndroidBridge.java       ← jembatan JS ⇄ Android
│       │   └── browser/
│       │       ├── BrowserActivity.java     ← browser dApp multi-tab
│       │       ├── BrowserLang.java         ← bahasa UI browser
│       │       ├── WebViewManager.java
│       │       └── ProviderInjector.java    ← menyuntikkan window.ethereum
│       ├── res/
│       │   ├── layout/
│       │   │   ├── activity_main.xml
│       │   │   └── activity_browser.xml
│       │   ├── values/themes.xml
│       │   └── mipmap-hdpi/ic_launcher.png
│       └── assets/
│           ├── index.html
│           ├── manifest.json
│           ├── sw.js
│           ├── data/
│           │   ├── lang.json
│           │   ├── tokens.json
│           │   └── pools.json
│           ├── img/                         ← logo.png, sda.png, dan ikon lain
│           ├── vendor/
│           │   ├── ethers.min.js
│           │   └── html5-qrcode.min.js      ← pemindai QR Cold Vault
│           ├── webfonts/                    ← font Font Awesome (sejajar css/)
│           ├── css/
│           │   ├── base.css, header.css, card.css, form.css, button.css
│           │   ├── address.css, actions.css, tabs.css, modal.css
│           │   ├── walletpicker.css, lp-modal.css, lp-card.css, swap-modal.css
│           │   ├── animation.css, components.css, confirm-modals.css
│           │   ├── bottom-nav.css, balance-hero.css, all.min.css
│           │   └── aggregator.css, auto-workflow.css, dashboard-v2.css,
│           │       riwayat-modal.css, setting-slipage.css   ← tidak di-link index.html
│           └── js/                          ← urutan sesuai index.html
│               ├── ethers.umd.min.js            ← cadangan ethers
│               ├── config.js
│               ├── gas-format.js
│               ├── storage.js
│               ├── bottom-nav.js
│               ├── wallet-gen.js
│               ├── vault.js                     ← enkripsi PIN
│               ├── wallet-session.js
│               ├── p2p-native.js                ← P2P + Dompet BSC (defer)
│               ├── wallet-core.js
│               ├── wallet.js
│               ├── ui-onboarding.js
│               ├── explorer-patch.js
│               ├── unwrap-engine.js
│               ├── tokens.js
│               ├── lp.js
│               ├── rpc-batch.js
│               ├── balance.js
│               ├── ui-core.js
│               ├── ui.js
│               ├── lang.js
│               ├── update-check.js
│               ├── send-modal.js
│               ├── send-token.js
│               ├── pk-wallet.js
│               ├── walletpicker.js
│               ├── share-app.js
│               ├── app-vault-patch.js
│               ├── cold-vault-bridge.js         ← Sidra Cold Vault (QR air-gapped)
│               ├── blockchain.js
│               ├── riwayat.js
│               ├── lp-engine.js
│               ├── lp-factory.js
│               ├── lp-modal.js
│               ├── factory-engine.js
│               ├── swap-liquidity-check.js
│               ├── swap-engine.js
│               ├── confirm-modals.js
│               ├── swap-modal.js
│               ├── swap-live-prices.js
│               ├── modal-zindex-patch.js        ← lapisan modal + tombol back
│               ├── permission-manager.js        ← dApp
│               ├── provider-injection.js        ← dApp
│               ├── android-provider.js          ← dApp
│               ├── connect-modal.js             ← dApp
│               ├── dapp-connection-manager.js   ← dApp
│               ├── balance-hero.js
│               │
│               └── (tidak dimuat index.html)
│                   browser-bridge.js, browser-permission-ui.js, dapp-hub.js,
│                   patch-v2.js, sidra-browser.js, sidra-browser-v2.js
├── gradle/wrapper/
├── build.gradle
├── gradle.properties
├── settings.gradle
├── gradlew
└── gradlew.bat
```

---

## Troubleshooting

| Masalah | Solusi |
|---|---|
| `assets not found` | Pastikan file ada di `app/src/main/assets/` |
| `window.ethereum undefined` | Pastikan `android-provider.js` dimuat setelah `provider-injection.js` |
| Ikon (Font Awesome) hilang | Pastikan folder `webfonts/` ada di `assets/`, sejajar dengan `css/` |
| Tombol Browser langsung membuka situs, bukan halaman awal | Pakai `android-provider.js` dan `index.html` terbaru (`openSidraBrowser()` → `openBrowserHome()`) |
| Browser tidak bisa buka URL | Cek `shouldOverrideUrlLoading` di `BrowserActivity.java` (hanya http/https). Catatan: `ProviderInjector.isAllowedOrigin()` saat ini mengizinkan semua HTTPS |
| Teks tidak ikut bahasa | Cek key `browser_*`, `update_*`, atau `p2p_*` ada di `data/lang.json` untuk semua bahasa |
| Popup update tidak muncul / muncul terus | Samakan `versionName` dengan tag rilis; pastikan `update-check.js` dimuat setelah `lang.js` |
| dApp tidak bisa cabut koneksi | Pakai menu ⋮ di browser native (`dappConnectionManager.disconnect`) |
| Saldo BSC gagal dimuat | Cek internet, lalu tekan **Muat ulang saldo**. Daftar server ada di `BSC_RPCS` (`p2p-native.js`) |
| P2P menampilkan "Segera hadir" | Normal sampai vault dideploy dan `CONFIG` diisi |

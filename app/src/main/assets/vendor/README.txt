SIDRA COLD VAULT - PUSTAKA PEMINDAI QR (LOKAL, TANPA CDN)

Letakkan file berikut di folder ini (assets/vendor/):
  html5-qrcode.min.js        <- pemindai kamera QR (html5-qrcode 2.3.x, Apache-2.0)

Cara mendapatkannya (di komputer berinternet, sekali saja):
  npm pack html5-qrcode@2.3.8
  tar -xzf html5-qrcode-2.3.8.tgz
  # salin html5-qrcode.min.js dari dalam folder "package" ke assets/vendor/

TIDAK perlu qrcode.min.js: tampilan QR memakai encoder bawaan js/cold-vault-bridge.js.
Dimuat otomatis saat pemindai dibuka (vendor/html5-qrcode.min.js relatif terhadap index.html).
Jika file tidak ada, bridge mencoba BarcodeDetector bawaan WebView; kalau juga tidak ada,
pemindai menampilkan pesan error yang menyebut file ini.

// Dibuat dari sidra-p2p.html. P2P SDA <-> USDT (BSC) + dompet BSC, memakai SESSION.signer.
(function () {
"use strict";
if (!window.ethers) return;
var host = document.createElement("div"); host.id = "sidraP2P"; host.style.display = "none";
var root = host.attachShadow({ mode: "open" });
root.innerHTML = "<link rel=\"stylesheet\" href=\"css/all.min.css\"><style>*{box-sizing:border-box;margin:0;padding:0}\n:host{position:fixed;inset:0;z-index:100000;overflow:auto;background:#0b0f14;color:#fff;font:14px Arial,sans-serif;display:none}\n.app{max-width:420px;margin:auto;padding:16px}\n.card{position:relative;background:linear-gradient(145deg,#1a1f27,#0f141b);border-radius:20px;padding:16px;box-shadow:0 0 30px rgba(0,0,0,.5)}\n#close{position:absolute;top:8px;inset-inline-end:8px;width:40px;height:40px;background:none;border:0;font-size:20px;opacity:.7}\nh1{font-size:22px}.sub{font-size:13px;color:#aaa;margin-bottom:15px}\nbutton,select,input{font:inherit;color:inherit}button,select{cursor:pointer}\nbutton:disabled{opacity:.45;cursor:default}\nnav{display:flex;gap:4px;background:#0c1117;border-radius:14px;padding:4px;margin-bottom:12px}\nnav button{flex:1;padding:10px;border:0;border-radius:11px;background:none;color:#888;font-weight:700}\nnav button.on{background:#1c222c;color:#fff;box-shadow:inset 0 -2px #ff4d00}\n.wallet{display:flex;justify-content:space-between;align-items:center;gap:10px;background:#1b212b;border-radius:14px;padding:14px;margin-bottom:12px}\n.left{display:flex;align-items:center;gap:10px;min-width:0}\n#connect{background:none;border:0;color:#aaa;font-size:13px}\n.box{background:#0c1117;border-radius:18px;padding:16px;margin-bottom:12px}\n.row{display:flex;justify-content:space-between;align-items:center;gap:10px}\n.label{font-size:12px;color:#888;margin-bottom:10px}.get{color:#00d1a0}\n.amount{flex:1;min-width:0;background:none;border:0;outline:0;font-size:32px;font-weight:700}\n.chip{display:flex;align-items:center;gap:8px;background:#1c222c;border-radius:12px;padding:8px 12px;flex-shrink:0}\n.ic{width:22px;height:22px;flex-shrink:0}.big{width:36px;height:36px}\n#max{background:none;border:0;color:#ff4d00;font-size:12px;margin-inline-start:6px}\n#flip{display:flex;align-items:center;justify-content:center;width:45px;height:45px;margin:10px auto;border:0;border-radius:50%;background:#1a1f27;font-size:20px}\n#net{background:#1c222c;border:0;border-radius:12px;padding:8px 12px}\n#info{font-size:13px;color:#aaa;background:#1a1f27;border-radius:12px;padding:12px}\n.btn{width:100%;margin-top:12px;padding:16px;border:0;border-radius:18px;background:#ff4d00;color:#fff;font-size:18px;font-weight:700}\n.alt{width:100%;margin-top:10px;padding:12px;border:0;border-radius:12px;background:#1c222c}\n.field{width:100%;margin-bottom:8px;padding:12px;border:1px solid #333;border-radius:12px;background:#0f141b;outline:0}\n.field:focus,button:focus-visible,select:focus-visible{outline:2px solid #ff4d00}\n.asset{display:flex;align-items:center;gap:12px;padding:8px 0}.asset span{flex:1;font-weight:700}.asset b{font-size:18px}\n#bar{height:4px;background:#252b38;border-radius:4px;overflow:hidden;margin:12px 0;display:none}\n#bar i{display:block;height:100%;width:35%;background:#ff4d00;animation:m 1.4s infinite ease-in-out}\n@keyframes m{from{margin-left:-35%}to{margin-left:100%}}\n#msg{text-align:center;font-size:13px;min-height:18px;margin-top:10px;color:#aaa}#msg.err{color:#ff4444}#msg.ok{color:#00d1a0}\ndetails{margin-top:12px;font-size:12px;color:#888}details button{background:#1c222c;border:0;border-radius:10px;padding:8px 14px}\ntextarea{width:100%;height:90px;background:#0c1117;color:#aaa;border:1px solid #333;border-radius:10px;margin:8px 0;font-size:11px}\ncode{display:block;word-break:break-all;font-size:13px}\n#sMsg,#bscMsg{font-size:13px;word-break:break-all;color:#aaa;margin-top:8px}\n[hidden]{display:none!important}\n#helpBtn{position:absolute;top:8px;inset-inline-end:52px;width:40px;height:40px;background:none;border:0;font-size:19px;opacity:.7}\n#notice{display:flex;gap:12px;background:#2a1d12;border:1px solid #7a3b12;border-radius:14px;padding:14px;margin-bottom:12px;font-size:13px;line-height:1.5;color:#e8d5c4}\n#notice i{color:#ff8a3d;font-size:18px;margin-top:2px}#notice b{display:block;color:#fff;font-size:14px;margin-bottom:2px}\n#help{position:fixed;inset:0;z-index:5;display:flex;align-items:flex-end;justify-content:center;background:rgba(0,0,0,.7)}\n.sheet{width:100%;max-width:420px;max-height:88vh;overflow:auto;background:#1a1f27;border-radius:20px 20px 0 0;padding:20px 16px;line-height:1.55;color:#c4c9d4}\n.sheet h2{color:#fff;font-size:18px;margin-bottom:8px}.sheet h3{color:#fff;font-size:14px;margin:16px 0 4px}.sheet ol{padding-inline-start:20px}\n</style>\n<div class=\"app\"><div class=\"card\">\n<button id=\"helpBtn\" aria-label=\"Tentang P2P\" aria-haspopup=\"dialog\" data-ta=\"p2p_help\"><i class=\"fa-regular fa-circle-question\"></i></button>\n<button id=\"close\" aria-label=\"Tutup\" data-ta=\"p2p_close\"><i class=\"fa-solid fa-xmark\"></i></button>\n<h1>P2P</h1><div class=\"sub\" data-t=\"p2p_subtitle\">Tukar SDA dan USDT</div>\n<nav><button id=\"tP2p\" class=\"on\">P2P</button><button id=\"tBsc\" data-t=\"p2p_bsc_tab\">Dompet BSC</button></nav>\n<div class=\"wallet\"><div class=\"left\"><i class=\"fa-solid fa-wallet\"></i><span id=\"wName\">Wallet</span></div><button id=\"connect\" dir=\"ltr\">Terkunci</button></div>\n<main id=\"p2p\">\n<div id=\"notice\" role=\"note\" hidden><i class=\"fa-solid fa-circle-info\"></i><div><b data-t=\"p2p_notice_title\">Swap P2P belum aktif</b><span data-t=\"p2p_notice_body\">Smart contract vault (SidraHtlcVault dan UsdtHtlcVault) belum dideploy untuk jaringan ini, sehingga penukaran belum tersedia. Dompet BSC sudah dapat digunakan.</span></div></div>\n<div class=\"box row\"><span data-t=\"p2p_network\">Jaringan tujuan</span><div class=\"row\"><img id=\"netIcon\" class=\"ic\" alt=\"\"><select id=\"net\" aria-label=\"Jaringan tujuan\" data-ta=\"p2p_network\"><option value=\"56\">BSC</option><option value=\"137\">Polygon</option><option value=\"42161\">Arbitrum</option></select></div></div>\n<div class=\"box\"><div class=\"row label\"><span data-t=\"p2p_you_pay\">Anda bayar</span><span><span id=\"bal\" dir=\"ltr\">–</span><button id=\"max\">MAX</button></span></div><div class=\"row\"><input id=\"amt\" class=\"amount\" inputmode=\"decimal\" placeholder=\"0.0\" autocomplete=\"off\"><div class=\"chip\"><img id=\"payIcon\" class=\"ic\" alt=\"\"><b id=\"payTok\">SDA</b></div></div></div>\n<button id=\"flip\" aria-label=\"Balik arah\" data-ta=\"p2p_flip\"><i class=\"fa-solid fa-arrows-up-down\"></i></button>\n<div class=\"box\"><div class=\"label get\" data-t=\"p2p_you_get\">Anda terima (estimasi bersih)</div><div class=\"row\"><input id=\"out\" class=\"amount\" readonly placeholder=\"0.0\"><div class=\"chip\"><img id=\"getIcon\" class=\"ic\" alt=\"\"><b id=\"getTok\">USDT</b></div></div></div>\n<div id=\"info\" data-t=\"p2p_enter_amount\">Masukkan jumlah untuk melihat kurs</div>\n<div id=\"bar\"><i></i></div>\n<button id=\"mainSwapBtn\" class=\"btn\">Hubungkan Wallet</button>\n<div id=\"msg\" role=\"status\"></div>\n<details><summary data-t=\"p2p_details\">Detail &amp; Cadangan</summary>\n<p data-t=\"p2p_backup_warn\">Cadangan ini berisi kunci rahasia transaksi aktif. Jangan bagikan kepada siapa pun.</p>\n<textarea id=\"backup\" data-tp=\"p2p_backup_ph\" spellcheck=\"false\" placeholder=\"Tempel cadangan di sini untuk memulihkan\"></textarea>\n<button id=\"copy\" data-t=\"p2p_copy\">Salin</button> <button id=\"restore\" data-t=\"p2p_restore\">Pulihkan</button> <button id=\"forget\" data-t=\"p2p_forget\">Hapus sesi</button>\n</details>\n</main>\n<main id=\"bsc\" hidden>\n<div class=\"box\"><div class=\"label\" data-t=\"p2p_balance\">Saldo di BSC</div>\n<div class=\"asset\"><img id=\"bnbIcon\" class=\"big\" alt=\"\"><span>BNB</span><b id=\"bnb\">–</b></div>\n<div class=\"asset\"><img id=\"usdIcon\" class=\"big\" alt=\"\"><span>USDT</span><b id=\"usd\">–</b></div>\n<div id=\"bscMsg\" role=\"status\"></div><button id=\"reload\" class=\"alt\" data-t=\"p2p_reload\">Muat ulang saldo</button></div>\n<div class=\"box\"><div class=\"label\" data-t=\"p2p_receive\">Alamat terima (BSC)</div><code id=\"rcv\" dir=\"ltr\">–</code><button id=\"rcvCopy\" class=\"alt\" data-t=\"p2p_copy_addr\">Salin alamat</button></div>\n<div class=\"box\"><div class=\"label\" data-t=\"p2p_send_title\">Kirim di jaringan BSC</div>\n<div class=\"row\" style=\"margin-bottom:8px\"><img id=\"sIcon\" class=\"big\" alt=\"\"><select id=\"sAsset\" class=\"field\" style=\"margin:0\"><option>USDT</option><option>BNB</option></select></div>\n<input id=\"sTo\" dir=\"ltr\" data-tp=\"p2p_dest_ph\" class=\"field\" placeholder=\"Alamat tujuan 0x...\"><input id=\"sAmt\" data-tp=\"p2p_amount_ph\" class=\"field\" inputmode=\"decimal\" placeholder=\"Jumlah\"><button id=\"sGo\" class=\"btn\" data-t=\"p2p_send\">Kirim</button>\n<div id=\"sConf\" hidden><p id=\"sSum\" style=\"word-break:break-all;margin-top:10px\"></p><button id=\"sYes\" class=\"btn\" data-t=\"p2p_yes_send\">Ya, kirim</button><button id=\"sNo\" class=\"alt\" data-t=\"p2p_cancel\">Batal</button></div><div id=\"sMsg\" role=\"status\"></div></div>\n</main>\n</div>\n<div id=\"help\" role=\"dialog\" aria-modal=\"true\" aria-labelledby=\"hTitle\" hidden><div class=\"sheet\"><h2 id=\"hTitle\" data-t=\"p2p_help\">Tentang P2P</h2><p data-t=\"p2p_h_intro\">P2P menukar SDA di Sidra Chain dengan USDT di jaringan lain. Lawan transaksinya adalah pool stok milik operator, bukan pengguna lain.</p><h3 data-t=\"p2p_h_how\">Cara kerja</h3><ol><li data-t=\"p2p_h_s1\">Anda mengunci dana di smart contract (HTLC).</li><li data-t=\"p2p_h_s2\">Pool mengunci dana tukarannya di jaringan tujuan.</li><li data-t=\"p2p_h_s3\">Anda menerima (klaim) dana sebelum batas waktu yang tampil di layar.</li></ol><h3 data-t=\"p2p_h_refund_t\">Jika swap tidak selesai</h3><p data-t=\"p2p_h_refund\">Setelah batas waktu kunci berakhir, dana Anda bisa ditarik kembali penuh tanpa biaya layanan. Anda hanya membayar biaya jaringan.</p><h3 data-t=\"p2p_h_cost_t\">Biaya dan keamanan</h3><p data-t=\"p2p_h_cost\">Kurs dan biaya layanan tampil sebelum Anda menekan Swap. Siapkan SDA dan BNB (atau koin jaringan tujuan) untuk biaya jaringan. Jangan bagikan data cadangan transaksi kepada siapa pun.</p><h3 data-t=\"p2p_bsc_tab\">Dompet BSC</h3><p data-t=\"p2p_h_bsc\">Tab Dompet BSC dipakai untuk menerima dan mengirim BNB serta USDT di BSC.</p><button id=\"helpOk\" class=\"btn\" data-t=\"p2p_h_ok\">Mengerti</button></div></div>\n</div>";
document.body.appendChild(host);
var autoClaimed = null;
var CONFIG = {
  BOT_API_URL: "",                  // WAJIB: URL HTTPS publik bot di VPS
  SIDRA_VAULT: "",            // alamat SidraHtlcVault
  SIDRA_RPC: "https://node.sidrachain.com",
  // Satu bot.js per jaringan: isi botApiUrl masing-masing. Proses terpisah WAJIB beda wallet (nonce Sidra).
  TARGET_CHAINS: {
    56:    { name: "BSC", usdtVault: "", rpc: "https://bsc-rpc.publicnode.com", botApiUrl: "", coin: "BNB" },
    137:   { name: "Polygon", usdtVault: "", rpc: "https://polygon-rpc.com", botApiUrl: "", coin: "POL" },
    42161: { name: "Arbitrum", usdtVault: "", rpc: "https://arb1.arbitrum.io/rpc", botApiUrl: "", coin: "ETH" }
  }
};

// Ikon chain ditanam agar tetap tampil di APK tanpa file tambahan.
var ICONS = {
  97453: "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMDAgMTAwIiBmaWxsPSJub25lIj4KICA8ZGVmcz4KICAgIDxsaW5lYXJHcmFkaWVudCBpZD0ic2lkcmFHcmFkIiB4MT0iOCIgeTE9IjUwIiB4Mj0iOTIiIHkyPSI1MCIgZ3JhZGllbnRVbml0cz0idXNlclNwYWNlT25Vc2UiPgogICAgICA8c3RvcCBvZmZzZXQ9IjAlIiBzdG9wLWNvbG9yPSIjNTI0QjQyIi8+CiAgICAgIDxzdG9wIG9mZnNldD0iNDglIiBzdG9wLWNvbG9yPSIjQTY2QjI4Ii8+CiAgICAgIDxzdG9wIG9mZnNldD0iMTAwJSIgc3RvcC1jb2xvcj0iI0YzOEIxNiIvPgogICAgPC9saW5lYXJHcmFkaWVudD4KICA8L2RlZnM+CiAgPHBvbHlnb24gcG9pbnRzPSI1MCw4IDYyLjMsMjAuMyA3OS43LDIwLjMgNzkuNywzNy43IDkyLDUwIDc5LjcsNjIuMyA3OS43LDc5LjcgNjIuMyw3OS43IDUwLDkyIDM3LjcsNzkuNyAyMC4zLDc5LjcgMjAuMyw2Mi4zIDgsNTAgMjAuMywzNy43IDIwLjMsMjAuMyAzNy43LDIwLjMiIHN0cm9rZT0idXJsKCNzaWRyYUdyYWQpIiBzdHJva2Utd2lkdGg9IjUuMiIgc3Ryb2tlLWxpbmVqb2luPSJtaXRlciIvPgogIDxwYXRoIGQ9Ik00MyAyN0M1NCAyNyA2MSAzMiA2MSAzOS41QzYxIDQ0IDU4LjIgNDYuOCA1NC41IDQ4LjJDNjAuNSA1MCA2NCA1NC41IDY0IDYwQzY0IDY4LjUgNTUuNSA3MyA0Mi41IDcyLjVDNTAuNSA3MCA1NC44IDY1LjIgNTQuOCA1OS4yQzU0LjggNTIuOCA0OS41IDQ5IDQxLjggNDYuMkMzNy41IDQ0LjYgMzUuOCA0Mi4yIDM1LjggMzkuMkMzNS44IDM1LjYgMzkgMzMuNiA0My41IDM0LjRDNDcgMzUgNDkuNSAzNi44IDUxLjIgMzcuNUM1MyAzNS41IDUyLjIgMzAuMiA0MyAyN1oiIGZpbGw9InVybCgjc2lkcmFHcmFkKSIvPgogIDxwYXRoIGQ9Ik0zNiA1MC4yQzQzLjggNTAuMiA0OS44IDU0LjUgNTAuMiA2Mi41QzQzLjIgNjMuOCAzOC41IDU5LjUgMzYgNTAuMloiIGZpbGw9IiNGMzhCMTYiLz4KPC9zdmc+Cg==",
  56: "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMDAgMTAwIiBmaWxsPSJub25lIj4KICA8ZyBmaWxsPSIjRjBCOTBCIj4KICAgIDxwb2x5Z29uIHBvaW50cz0iNTAsMTAgNjQuOCwyNC44IDU5LjMsMzAuMyA1MCwyMSA0MC43LDMwLjMgMzUuMiwyNC44Ii8+CiAgICA8cG9seWdvbiBwb2ludHM9IjUwLDkwIDY0LjgsNzUuMiA1OS4zLDY5LjcgNTAsNzkgNDAuNyw2OS43IDM1LjIsNzUuMiIvPgogICAgPHBvbHlnb24gcG9pbnRzPSIyNC44LDM1LjIgMzAuMyw0MC43IDIxLDUwIDMwLjMsNTkuMyAyNC44LDY0LjggMTAsNTAiLz4KICAgIDxwb2x5Z29uIHBvaW50cz0iNzUuMiwzNS4yIDY5LjcsNDAuNyA3OSw1MCA2OS43LDU5LjMgNzUuMiw2NC44IDkwLDUwIi8+CiAgICA8cG9seWdvbiBwb2ludHM9IjUwLDM4LjggNjEuMiw1MCA1MCw2MS4yIDM4LjgsNTAiLz4KICA8L2c+Cjwvc3ZnPgo=",
  137: "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMDAgMTAwIiBmaWxsPSJub25lIj4KICA8cGF0aCBmaWxsPSIjODI0N0U1IiBkPSJNNjguNSAzNC44QzY2LjggMzMuOCA2NC43IDMzLjggNjMgMzQuOEw1MCA0Mi4zTDQxLjIgNDcuNEwyOC4yIDU0LjlDMjYuNSA1NS45IDI0LjQgNTUuOSAyMi43IDU0LjlMMTIuNSA0OUMxMC44IDQ4IDkuOCA0Ni4yIDkuOCA0NC4yVjMyLjRDOS44IDMwLjQgMTAuOCAyOC42IDEyLjUgMjcuNkwyMi43IDIxLjdDMjQuNCAyMC43IDI2LjUgMjAuNyAyOC4yIDIxLjdMMzguNCAyNy42QzQwLjEgMjguNiA0MS4yIDMwLjQgNDEuMiAzMi40VjM5LjlMNTAgMzQuOFYyNy4zQzUwIDI1LjMgNDkgMjMuNSA0Ny4zIDIyLjVMMjguMiAxMS41QzI2LjUgMTAuNSAyNC40IDEwLjUgMjIuNyAxMS41TDMuNyAyMi41QzIgMjMuNSAxIDI1LjMgMSAyNy4zVjQ5LjNDMSA1MS4zIDIgNTMuMSAzLjcgNTQuMUwyMi43IDY1LjFDMjQuNCA2Ni4xIDI2LjUgNjYuMSAyOC4yIDY1LjFMNDEuMiA1Ny42TDUwIDUyLjVMNjMgNDVDNjQuNyA0NCA2Ni44IDQ0IDY4LjUgNDVMNzguNyA1MC45QzgwLjQgNTEuOSA4MS40IDUzLjcgODEuNCA1NS43VjY3LjVDODEuNCA2OS41IDgwLjQgNzEuMyA3OC43IDcyLjNMNjguNSA3OC4yQzY2LjggNzkuMiA2NC43IDc5LjIgNjMgNzguMkw1Mi44IDcyLjNDNTEuMSA3MS4zIDUwIDY5LjUgNTAgNjcuNVY2MEw0MS4yIDY1LjFWNzIuNkM0MS4yIDc0LjYgNDIuMiA3Ni40IDQzLjkgNzcuNEw2MyA4OC40QzY0LjcgODkuNCA2Ni44IDg5LjQgNjguNSA4OC40TDg3LjUgNzcuNEM4OS4yIDc2LjQgOTAuMiA3NC42IDkwLjIgNzIuNlY1MC42QzkwLjIgNDguNiA4OS4yIDQ2LjggODcuNSA0NS44TDY4LjUgMzQuOFoiIHRyYW5zZm9ybT0idHJhbnNsYXRlKDQuNCAwKSIvPgo8L3N2Zz4K",
  42161: "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMDAgMTAwIiBmaWxsPSJub25lIj4KICA8cG9seWdvbiBwb2ludHM9IjUwLDggODYsMjguOCA4Niw3MS4yIDUwLDkyIDE0LDcxLjIgMTQsMjguOCIgZmlsbD0iIzIxMzE0NyIgc3Ryb2tlPSIjOURDQ0VEIiBzdHJva2Utd2lkdGg9IjUiIHN0cm9rZS1saW5lam9pbj0icm91bmQiLz4KICA8cGF0aCBkPSJNNTYuMiA0Ny40TDY3LjggNzUuOEw3NC4yIDcyLjFMNTkuNCAzNi4yTDU2LjIgNDcuNFoiIGZpbGw9IiNGRkZGRkYiLz4KICA8cGF0aCBkPSJNNjQuOCAzOS4yTDc3LjYgNzAuMUw4MSA2OC4xVjU5LjJMNzAuNSAzNC4yTDY0LjggMzkuMloiIGZpbGw9IiNGRkZGRkYiLz4KICA8cGF0aCBkPSJNNDcuOCAyNS41SDM5LjRMMjIuNSA2Ni44TDI5LjYgNzAuOUw0Ny44IDI1LjVaIiBmaWxsPSIjMTJBQUZGIi8+CiAgPHBhdGggZD0iTTU4LjQgMjUuNUg1MC4yTDMzLjQgNzMuMUw0MC44IDc3LjRMNTguNCAyNS41WiIgZmlsbD0iIzEyQUFGRiIvPgo8L3N2Zz4K"
};

var USDT_ICONS = {
  56: "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMDAgMTAwIiBmaWxsPSJub25lIj4KICA8Y2lyY2xlIGN4PSI0NiIgY3k9IjQ4IiByPSIzOCIgZmlsbD0iIzI2QTE3QiIvPgogIDxwYXRoIGQ9Ik0yNyAzMUg2NVYzOS41SDUwLjJWNDUuNEM1OS44IDQ1LjkgNjcgNDcuNyA2NyA0OS45QzY3IDUyLjEgNTkuOCA1My45IDUwLjIgNTQuNFY2OUg0MS44VjU0LjRDMzIuMiA1My45IDI1IDUyLjEgMjUgNDkuOUMyNSA0Ny43IDMyLjIgNDUuOSA0MS44IDQ1LjRWMzkuNUgyN1YzMVpNNDYgNTIuN0M1NC45IDUyLjcgNjIuMSA1MS4zIDYyLjEgNDkuNkM2Mi4xIDQ3LjkgNTQuOSA0Ni41IDQ2IDQ2LjVDMzcuMSA0Ni41IDI5LjkgNDcuOSAyOS45IDQ5LjZDMjkuOSA1MS4zIDM3LjEgNTIuNyA0NiA1Mi43WiIgZmlsbD0iI0ZGRkZGRiIvPgogIDxjaXJjbGUgY3g9Ijc2IiBjeT0iNzYiIHI9IjE4IiBmaWxsPSIjRjBCOTBCIiBzdHJva2U9IiNGRkZGRkYiIHN0cm9rZS13aWR0aD0iMy41Ii8+CiAgPGcgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoNjQuNSwgNjQuNSkgc2NhbGUoMC4yMykiIGZpbGw9IiNGRkZGRkYiPgogICAgPHBvbHlnb24gcG9pbnRzPSI1MCwxMCA2NC44LDI0LjggNTkuMywzMC4zIDUwLDIxIDQwLjcsMzAuMyAzNS4yLDI0LjgiLz4KICAgIDxwb2x5Z29uIHBvaW50cz0iNTAsOTAgNjQuOCw3NS4yIDU5LjMsNjkuNyA1MCw3OSA0MC43LDY5LjcgMzUuMiw3NS4yIi8+CiAgICA8cG9seWdvbiBwb2ludHM9IjI0LjgsMzUuMiAzMC4zLDQwLjcgMjEsNTAgMzAuMyw1OS4zIDI0LjgsNjQuOCAxMCw1MCIvPgogICAgPHBvbHlnb24gcG9pbnRzPSI3NS4yLDM1LjIgNjkuNyw0MC43IDc5LDUwIDY5LjcsNTkuMyA3NS4yLDY0LjggOTAsNTAiLz4KICAgIDxwb2x5Z29uIHBvaW50cz0iNTAsMzguOCA2MS4yLDUwIDUwLDYxLjIgMzguOCw1MCIvPgogIDwvZz4KPC9zdmc+Cg==",
  137: "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMDAgMTAwIiBmaWxsPSJub25lIj4KICA8Y2lyY2xlIGN4PSI0NiIgY3k9IjQ4IiByPSIzOCIgZmlsbD0iIzI2QTE3QiIvPgogIDxwYXRoIGQ9Ik0yNyAzMUg2NVYzOS41SDUwLjJWNDUuNEM1OS44IDQ1LjkgNjcgNDcuNyA2NyA0OS45QzY3IDUyLjEgNTkuOCA1My45IDUwLjIgNTQuNFY2OUg0MS44VjU0LjRDMzIuMiA1My45IDI1IDUyLjEgMjUgNDkuOUMyNSA0Ny43IDMyLjIgNDUuOSA0MS44IDQ1LjRWMzkuNUgyN1YzMVpNNDYgNTIuN0M1NC45IDUyLjcgNjIuMSA1MS4zIDYyLjEgNDkuNkM2Mi4xIDQ3LjkgNTQuOSA0Ni41IDQ2IDQ2LjVDMzcuMSA0Ni41IDI5LjkgNDcuOSAyOS45IDQ5LjZDMjkuOSA1MS4zIDM3LjEgNTIuNyA0NiA1Mi43WiIgZmlsbD0iI0ZGRkZGRiIvPgogIDxjaXJjbGUgY3g9Ijc2IiBjeT0iNzYiIHI9IjE4IiBmaWxsPSIjODI0N0U1IiBzdHJva2U9IiNGRkZGRkYiIHN0cm9rZS13aWR0aD0iMy41Ii8+CiAgPGcgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoNjUuNSwgNjUuNSkgc2NhbGUoMC4yMSkiPgogICAgPHBhdGggZmlsbD0iI0ZGRkZGRiIgZD0iTTY4LjUgMzQuOEM2Ni44IDMzLjggNjQuNyAzMy44IDYzIDM0LjhMNTAgNDIuM0w0MS4yIDQ3LjRMMjguMiA1NC45QzI2LjUgNTUuOSAyNC40IDU1LjkgMjIuNyA1NC45TDEyLjUgNDlDMTAuOCA0OCA5LjggNDYuMiA5LjggNDQuMlYzMi40QzkuOCAzMC40IDEwLjggMjguNiAxMi41IDI3LjZMMjIuNyAyMS43QzI0LjQgMjAuNyAyNi41IDIwLjcgMjguMiAyMS43TDM4LjQgMjcuNkM0MC4xIDI4LjYgNDEuMiAzMC40IDQxLjIgMzIuNFYzOS45TDUwIDM0LjhWMjcuM0M1MCAyNS4zIDQ5IDIzLjUgNDcuMyAyMi41TDI4LjIgMTEuNUMyNi41IDEwLjUgMjQuNCAxMC41IDIyLjcgMTEuNUwzLjcgMjIuNUMyIDIzLjUgMSAyNS4zIDEgMjcuM1Y0OS4zQzEgNTEuMyAyIDUzLjEgMy43IDU0LjFMMjIuNyA2NS4xQzI0LjQgNjYuMSAyNi41IDY2LjEgMjguMiA2NS4xTDQxLjIgNTcuNkw1MCA1Mi41TDYzIDQ1QzY0LjcgNDQgNjYuOCA0NCA2OC41IDQ1TDc4LjcgNTAuOUM4MC40IDUxLjkgODEuNCA1My43IDgxLjQgNTUuN1Y2Ny41QzgxLjQgNjkuNSA4MC40IDcxLjMgNzguNyA3Mi4zTDY4LjUgNzguMkM2Ni44IDc5LjIgNjQuNyA3OS4yIDYzIDc4LjJMNTIuOCA3Mi4zQzUxLjEgNzEuMyA1MCA2OS41IDUwIDY3LjVWNjBMNDEuMiA2NS4xVjcyLjZDNDEuMiA3NC42IDQyLjIgNzYuNCA0My45IDc3LjRMNjMgODguNEM2NC43IDg5LjQgNjYuOCA4OS40IDY4LjUgODguNEw4Ny41IDc3LjRDODkuMiA3Ni40IDkwLjIgNzQuNiA5MC4yIDcyLjZWNTAuNkM5MC4yIDQ4LjYgODkuMiA0Ni44IDg3LjUgNDUuOEw2OC41IDM0LjhaIiB0cmFuc2Zvcm09InRyYW5zbGF0ZSg0LjQgMCkiLz4KICA8L2c+Cjwvc3ZnPgo=",
  42161: "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMDAgMTAwIiBmaWxsPSJub25lIj4KICA8Y2lyY2xlIGN4PSI0NiIgY3k9IjQ4IiByPSIzOCIgZmlsbD0iIzI2QTE3QiIvPgogIDxwYXRoIGQ9Ik0yNyAzMUg2NVYzOS41SDUwLjJWNDUuNEM1OS44IDQ1LjkgNjcgNDcuNyA2NyA0OS45QzY3IDUyLjEgNTkuOCA1My45IDUwLjIgNTQuNFY2OUg0MS44VjU0LjRDMzIuMiA1My45IDI1IDUyLjEgMjUgNDkuOUMyNSA0Ny43IDMyLjIgNDUuOSA0MS44IDQ1LjRWMzkuNUgyN1YzMVpNNDYgNTIuN0M1NC45IDUyLjcgNjIuMSA1MS4zIDYyLjEgNDkuNkM2Mi4xIDQ3LjkgNTQuOSA0Ni41IDQ2IDQ2LjVDMzcuMSA0Ni41IDI5LjkgNDcuOSAyOS45IDQ5LjZDMjkuOSA1MS4zIDM3LjEgNTIuNyA0NiA1Mi43WiIgZmlsbD0iI0ZGRkZGRiIvPgogIDxjaXJjbGUgY3g9Ijc2IiBjeT0iNzYiIHI9IjE4IiBmaWxsPSIjMjEzMTQ3IiBzdHJva2U9IiNGRkZGRkYiIHN0cm9rZS13aWR0aD0iMy41Ii8+CiAgPGcgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoNjQuNSwgNjQuNSkgc2NhbGUoMC4yMykiPgogICAgPHBvbHlnb24gcG9pbnRzPSI1MCw4IDg2LDI4LjggODYsNzEuMiA1MCw5MiAxNCw3MS4yIDE0LDI4LjgiIGZpbGw9IiMyMTMxNDciIHN0cm9rZT0iIzlEQ0NFRCIgc3Ryb2tlLXdpZHRoPSI1IiBzdHJva2UtbGluZWpvaW49InJvdW5kIi8+CiAgICA8cGF0aCBkPSJNNTYuMiA0Ny40TDY3LjggNzUuOEw3NC4yIDcyLjFMNTkuNCAzNi4yTDU2LjIgNDcuNFoiIGZpbGw9IiNGRkZGRkYiLz4KICAgIDxwYXRoIGQ9Ik02NC44IDM5LjJMNzcuNiA3MC4xTDgxIDY4LjFWNTkuMkw3MC41IDM0LjJMNjQuOCAzOS4yWiIgZmlsbD0iI0ZGRkZGRiIvPgogICAgPHBhdGggZD0iTTQ3LjggMjUuNUgzOS40TDIyLjUgNjYuOEwyOS42IDcwLjlMNDcuOCAyNS41WiIgZmlsbD0iIzEyQUFGRiIvPgogICAgPHBhdGggZD0iTTU4LjQgMjUuNUg1MC4yTDMzLjQgNzMuMUw0MC44IDc3LjRMNTguNCAyNS41WiIgZmlsbD0iIzEyQUFGRiIvPgogIDwvZz4KPC9zdmc+Cg=="
};

var E = ethers, SIDRA = 97453, KEY = "sidrap2p.session", OLD = "sidrap2p.arsip";
var COMMON = ["function getSwap(bytes32) view returns (tuple(address sender,address recipient,uint256 amount,bytes32 hashlock,uint64 timelock,uint16 feeBps,bool fromInventory,uint8 state))"];
var SDA_ABI = COMMON.concat(["function lockSda(bytes32,address,bytes32,uint64,uint256) payable","function claimSda(bytes32,bytes32)","function refundSda(bytes32)"]);
var USDT_ABI = COMMON.concat(["function usdt() view returns (address)","function usdtDecimals() view returns (uint8)","function lockUsdt(bytes32,address,uint256,bytes32,uint64,bool)","function claimUsdt(bytes32,bytes32)","function refundUsdt(bytes32)"]);
var ERC20 = ["function balanceOf(address) view returns (uint256)","function allowance(address,address) view returns (uint256)","function approve(address,uint256) returns (bool)"];

var $ = function (id) { return root.getElementById(id); };
var side = "sell", account = null, quote = null, session = null, stage = "idle", busy = false, polling = false, timer, seq = 0, balance = null;
try { session = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}

function cid() { return session ? session.targetChainId : Number($("net").value); }
function target() { return CONFIG.TARGET_CHAINS[cid()]; }
function api(p) {
  var c = new AbortController(), t = setTimeout(function () { c.abort(); }, 8000);
  return fetch((target().botApiUrl || CONFIG.BOT_API_URL) + p, { signal: c.signal, cache: "no-store" })
    .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error || "p2p_service_down"); return j; }); })
    .finally(function () { clearTimeout(t); });
}
function rpc(chain) { return new E.providers.StaticJsonRpcProvider(chain === SIDRA ? CONFIG.SIDRA_RPC : CONFIG.TARGET_CHAINS[chain].rpc, chain); }
function vault(chain, p) {
  var addr = chain === SIDRA ? CONFIG.SIDRA_VAULT : CONFIG.TARGET_CHAINS[chain].usdtVault;
  if (!E.utils.isAddress(addr)) throw new Error("p2p_vault_missing");
  return new E.Contract(addr, chain === SIDRA ? SDA_ABI : USDT_ABI, p || rpc(chain));
}
async function usdtInfo(chain) {
  var v = vault(chain), a = await v.usdt();
  return { token: new E.Contract(a, ERC20, v.provider), dec: Number(await v.usdtDecimals()), vault: v.address };
}
// ── Bahasa: ikut pilihan bahasa wallet (data/lang.json) ──
var LOCALES = { id: "id-ID", en: "en-US", ar: "ar-u-nu-latn", vi: "vi-VN" };
function lang() { return window.CURRENT_LANG || "id"; }
function locale() { return LOCALES[lang()] || "en-US"; }
function lookup(k) { var L = window.LANG || {}; return (L[lang()] && L[lang()][k]) || (L.en && L.en[k]); }
// Teks yang bukan kunci (mis. pesan dari server) ditampilkan apa adanya.
function tr(k, vars) {
  var text = lookup(k) || String(k || "");
  Object.keys(vars || {}).forEach(function (n) {
    var v = vars[n];
    if (n === "time") v = new Date(v * 1000).toLocaleTimeString(locale());
    if (n === "error") v = tr(v);
    text = text.split("{" + n + "}").join(v);
  });
  return text;
}
// Simpan kuncinya di elemen supaya bisa diterjemahkan ulang saat bahasa berganti.
function say(el, key, vars) { el._say = key ? [key, vars] : null; el.textContent = key ? tr(key, vars) : ""; }
function applyP2PLang() {
  var app = root.querySelector(".app");
  app.dir = lang() === "ar" ? "rtl" : "ltr"; app.lang = lang();
  root.querySelectorAll("[data-t]").forEach(function (el) { var v = lookup(el.getAttribute("data-t")); if (v) el.textContent = v; });
  root.querySelectorAll("[data-tp]").forEach(function (el) { var v = lookup(el.getAttribute("data-tp")); if (v) el.placeholder = v; });
  root.querySelectorAll("[data-ta]").forEach(function (el) { var v = lookup(el.getAttribute("data-ta")); if (v) el.setAttribute("aria-label", v); });
  root.querySelectorAll("*").forEach(function (el) { if (el._say) el.textContent = tr(el._say[0], el._say[1]); });
  if (balance !== null) $("bal").textContent = fmt(balance) + (side === "sell" ? " SDA" : " USDT");
}
function msg(k, c, vars) { say($("msg"), k, vars); $("msg").className = c || ""; }
function showRate() {
  if (!quote) return say($("info"), "p2p_enter_amount");
  say($("info"), "p2p_rate", { price: fmt(side === "sell" ? quote.bidIdr : quote.askIdr, 0), fee: fmt(quote.feeUsdt) });
}
function short(v) { return String(v).replace(/(\.\d{6})\d+$/, "$1"); } // tampilan saja
function fmt(n, d) { return Number(n).toLocaleString(locale(), { maximumFractionDigits: d === undefined ? 4 : d }); }
function button(key, off, vars) { say($("mainSwapBtn"), key, vars); $("mainSwapBtn").disabled = !!off || busy; }

function header() {
  var S = window.SESSION || {}, a = account && S.accounts && S.accounts[S.accountIndex];
  $("wName").textContent = (a && a.name) || tr("p2p_wallet");
  $("connect").textContent = account ? account.slice(0, 6) + "…" + account.slice(-4) : tr("p2p_locked");
}
// Swap aktif otomatis setelah alamat kedua vault dan URL bot diisi di CONFIG.
function swapReady() {
  var t = target();
  return E.utils.isAddress(CONFIG.SIDRA_VAULT) && E.utils.isAddress(t.usdtVault) && !!(t.botApiUrl || CONFIG.BOT_API_URL);
}
function render() {
  var s = session ? session.side : side, sell = s === "sell";
  $("netIcon").src = ICONS[cid()];
  $("payIcon").src = sell ? ICONS[SIDRA] : USDT_ICONS[cid()]; $("getIcon").src = sell ? USDT_ICONS[cid()] : ICONS[SIDRA];
  $("payTok").textContent = sell ? "SDA" : "USDT"; $("getTok").textContent = sell ? "USDT" : "SDA";
  ["amt", "flip", "max", "net"].forEach(function (i) { $(i).disabled = !!session || busy; });
  if (session) { $("net").value = session.targetChainId; $("amt").value = session.payIn; $("out").value = short(session.expectedOut); }
  $("backup").value = session ? JSON.stringify(session) : $("backup").value;
  $("bar").style.display = stage === "wait" ? "block" : "none";
  header();
  var ready = !!session || swapReady();
  $("notice").hidden = ready; $("info").hidden = !ready;
  if (!ready) { $("amt").disabled = $("max").disabled = true; return button("p2p_soon", true); }
  if (!account) return button("p2p_unlock");
  if (session) {
    if (session.account.toLowerCase() !== account.toLowerCase()) return button("p2p_switch_wallet", true, { addr: session.account.slice(0, 6) + "…" });
    if (stage === "claim") return button("p2p_get", false, { token: sell ? "USDT" : "SDA" });
    if (stage === "refund") return button("p2p_refund_btn");
    return button(stage === "wait" ? "p2p_matching" : "p2p_checking", true);
  }
  if (quote && quote.tradable === false) return button("p2p_paused", true);
  if (quote && quote.withinLimits === false) return button("p2p_limits", true);
  button("p2p_swap", !quote);
}

async function getQuote(value) {
  if (side === "sell") { var q = await api("/quote?side=sell&sda=" + value); q.payIn = value; q.expected = q.netUsdt; return q; }
  var one = await api("/quote?side=buy&sda=1");
  var sda = (Math.floor(Number(value) * (10000 - one.feeBps) / 10000 / one.askUsdt * 1e6) / 1e6).toFixed(6);
  var b = await api("/quote?side=buy&sda=" + sda); b.payIn = value; b.expected = sda; return b;
}
function onInput() {
  quote = null; $("out").value = ""; msg(""); showRate(); clearTimeout(timer); var n = ++seq; render();
  var v = $("amt").value.replace(",", ".").trim();
  if (!/^\d{1,12}(\.\d{1,6})?$/.test(v) || !(Number(v) > 0)) return;
  timer = setTimeout(async function () {
    try {
      var q = await getQuote(v); if (n !== seq) return;
      quote = q; $("out").value = short(q.expected);
      showRate();
    } catch (e) { if (n === seq) msg(e.message, "err"); }
    render();
  }, 300);
}

async function loadBalance() {
  balance = null; $("bal").textContent = "–"; if (!account || session) return;
  try {
    if (side === "sell") balance = E.utils.formatEther(await rpc(SIDRA).getBalance(account));
    else { var u = await usdtInfo(cid()); balance = E.utils.formatUnits(await u.token.balanceOf(account), u.dec); }
    $("bal").textContent = fmt(balance) + (side === "sell" ? " SDA" : " USDT");
  } catch (e) {}
}

function sessionSigner() { var s = window.SESSION; return s && s.unlocked && s.signer ? s.signer : null; }
function syncAccount() { var s = sessionSigner(), a = s ? s.address : null; if (a !== account) { account = a; loadBalance(); } }
async function connect() { syncAccount(); if (!account) throw new Error("p2p_unlock_pin"); }
async function signerOn(chain) {
  var s = sessionSigner();
  if (!s || !account || s.address.toLowerCase() !== account.toLowerCase()) throw new Error("p2p_wallet_changed");
  return s.connect(rpc(chain));
}
// Sidra Chain wajib transaksi legacy.
async function opts(chain, signer) { return chain === SIDRA ? { type: 0, gasPrice: await signer.provider.getGasPrice() } : {}; }

function save() { localStorage.setItem(KEY, JSON.stringify(session)); if (localStorage.getItem(KEY) !== JSON.stringify(session)) throw new Error("p2p_save_failed"); }
function finish(text, cls) {
  try { var a = JSON.parse(localStorage.getItem(OLD)) || []; a.push(session); localStorage.setItem(OLD, JSON.stringify(a.slice(-20))); } catch (e) {}
  localStorage.removeItem(KEY); session = null; stage = "idle"; quote = null;
  $("amt").value = $("out").value = $("backup").value = ""; msg(text, cls); loadBalance(); render();
}

async function swap() {
  var chain = cid(), from = side === "sell" ? SIDRA : chain, shown = quote;
  var h = await api("/health"); if (!h.ok) throw new Error("p2p_service_down");
  var q = await getQuote(shown.payIn);
  if (q.tradable === false || !q.withinLimits) { quote = q; return; }
  if (Number(q.expected) < Number(shown.expected) * (1 - q.slippageBps / 10000)) { quote = q; $("out").value = short(q.expected); throw new Error("p2p_price_changed"); }
  if (side === "sell" ? Number(q.grossUsdt) > Number(q.usdtInventory) : Number(q.expected) > Number(q.sdaInventory)) throw new Error("p2p_no_stock");
  vault(SIDRA); vault(chain);
  var signer = await signerOn(from), o = await opts(from, signer), amount;
  if (side === "sell") {
    amount = E.utils.parseEther(q.payIn);
    if ((await signer.getBalance()).lte(amount)) throw new Error("p2p_low_sda");
  } else {
    var u = await usdtInfo(chain); amount = E.utils.parseUnits(q.payIn, u.dec);
    if ((await u.token.balanceOf(account)).lt(amount)) throw new Error("p2p_low_usdt");
    if ((await u.token.allowance(account, u.vault)).lt(amount)) {
      msg("p2p_approve");
      await (await u.token.connect(signer).approve(u.vault, amount)).wait();
    }
  }
  var secret = E.utils.hexlify(E.utils.randomBytes(32)), now = (await rpc(from).getBlock("latest")).timestamp;
  session = { swapId: E.utils.hexlify(E.utils.randomBytes(32)), secret: secret, hashlock: E.utils.keccak256(secret), side: side,
    targetChainId: chain, t1: now + q.minTimelockSec, t2: 0, expectedOut: q.expected, payIn: q.payIn, account: account,
    bot: q.recipient, slippageBps: q.slippageBps };
  save(); stage = "check";
  var v = vault(from, signer), tx;
  msg("p2p_confirm_wallet");
  try {
    if (side === "sell") { o.value = amount; tx = await v.lockSda(session.swapId, q.recipient, session.hashlock, session.t1, chain, o); }
    else tx = await v.lockUsdt(session.swapId, q.recipient, amount, session.hashlock, session.t1, false, o);
  } catch (e) {
    if (e.code === 4001 || e.code === "ACTION_REJECTED") { finish("p2p_cancelled", "err"); return; }
    throw e;
  }
  session.tx = tx.hash; save(); msg("p2p_sent_pool");
}

async function poll() {
  if (host.style.display === "none" && !session) return;
  if (!busy) { syncAccount(); render(); }
  if (!session || polling || busy) return;
  polling = true;
  try {
    var s = session, sell = s.side === "sell", from = sell ? SIDRA : s.targetChainId, to = sell ? s.targetChainId : SIDRA;
    var src = vault(from), dst = vault(to);
    var head = await dst.provider.getBlockNumber();
    var a = await src.getSwap(s.swapId), d = await dst.getSwap(s.swapId), safe = await dst.getSwap(s.swapId, { blockTag: head - 2 });
    var srcNow = (await src.provider.getBlock("latest")).timestamp, dstNow = (await dst.provider.getBlock("latest")).timestamp;
    if (session !== s) return;
    if (d.state === 2) return finish("p2p_success", "ok");
    if (a.state === 3) return finish("p2p_refunded", "ok");
    if (a.state === 0) { stage = "check"; msg("p2p_not_recorded"); return; }
    var good = false;
    if (d.state === 1 && safe.state === 1) {
      var dec = sell ? (await usdtInfo(to)).dec : 18;
      var got = d.amount.sub(d.amount.mul(d.feeBps).div(10000));
      var min = E.utils.parseUnits(s.expectedOut, dec).mul(10000 - s.slippageBps).div(10000);
      var t2 = d.timelock.toNumber();
      good = d.fromInventory && d.recipient.toLowerCase() === s.account.toLowerCase() && d.hashlock === s.hashlock &&
             got.gte(min) && s.t1 - t2 >= 3600 && t2 - dstNow > 180;
      if (good && s.t2 !== t2) { s.t2 = t2; save(); }
    }
    if (good) { stage = "claim"; msg("p2p_pool_ready", "ok", { time: s.t2 }); }
    else if (a.state === 1 && srcNow >= s.t1) { stage = "refund"; msg("p2p_incomplete"); }
    else { stage = "wait"; if (d.state === 1) msg("p2p_mismatch"); else msg("p2p_refund_after", "", { time: s.t1 }); }
  } catch (e) { msg("p2p_conn_issue", "err"); }
  finally {
    polling = false; render();
    // Klaim otomatis sekali; bila gagal, tombol tetap tersedia.
    if (stage === "claim" && session && account && !busy && autoClaimed !== session.swapId && session.account.toLowerCase() === account.toLowerCase()) {
      autoClaimed = session.swapId; $("mainSwapBtn").onclick();
    }
  }
}

async function act() {
  var s = session, sell = s.side === "sell", claim = stage === "claim";
  var chain = claim === sell ? s.targetChainId : SIDRA;
  var signer = await signerOn(chain), v = vault(chain, signer), o = await opts(chain, signer);
  if (claim && (await signer.provider.getBlock("latest")).timestamp > s.t2 - 180) { stage = "wait"; throw new Error("p2p_too_late"); }
  var usdtSide = chain !== SIDRA;
  var tx = claim ? await v[usdtSide ? "claimUsdt" : "claimSda"](s.swapId, s.secret, o)
                 : await v[usdtSide ? "refundUsdt" : "refundSda"](s.swapId, o);
  msg("p2p_processing"); await tx.wait();
  finish(claim ? "p2p_success" : "p2p_refunded", "ok");
}

$("mainSwapBtn").onclick = async function () {
  if (busy) return;
  busy = true; render();
  try { if (!account) await connect(); else if (session) await act(); else await swap(); }
  catch (e) { msg(e.code === 4001 || e.code === "ACTION_REJECTED" ? "p2p_rejected" : String(e.reason || e.message || "p2p_failed").slice(0, 160), "err"); }
  busy = false; render();
};
$("connect").onclick = function () { connect().then(render).catch(function (e) { msg(e.message, "err"); }); };
$("amt").oninput = onInput;
$("flip").onclick = function () { side = side === "sell" ? "buy" : "sell"; $("amt").value = ""; onInput(); loadBalance(); };
$("net").onchange = function () { onInput(); loadBalance(); };
$("max").onclick = function () {
  if (balance === null) return;
  var n = Number(balance) - (side === "sell" ? 0.1 : 0);
  $("amt").value = side === "sell" ? (Math.floor(Math.max(0, n) * 1e6) / 1e6).toString() : balance.replace(/(\.\d{6})\d+$/, "$1");
  onInput();
};
$("copy").onclick = function () { $("backup").select(); document.execCommand("copy"); msg("p2p_backup_copied"); };
$("restore").onclick = function () {
  try {
    if (session) throw new Error("p2p_session_active");
    var s = JSON.parse($("backup").value);
    if (!CONFIG.TARGET_CHAINS[s.targetChainId] || E.utils.keccak256(s.secret) !== s.hashlock || !E.utils.isHexString(s.swapId, 32) || !E.utils.isAddress(s.account)) throw new Error("p2p_backup_invalid");
    session = s; save(); stage = "check"; render(); poll();
  } catch (e) { msg(e.message, "err"); }
};
var armed = false;
$("forget").onclick = function () {
  if (!session || busy) return;
  if (!armed) { armed = true; say($("forget"), "p2p_forget_confirm"); return; }
  armed = false; say($("forget"), "p2p_forget"); finish("p2p_archived");
};
// Sembunyikan jaringan yang vault-nya belum diisi (BSC selalu tampil).
Array.from($("net").options).forEach(function (o) { if (o.value !== "56" && !CONFIG.TARGET_CHAINS[o.value].usdtVault && !(session && String(session.targetChainId) === o.value)) o.remove(); });
setInterval(poll, 4000);
render();

// ── Dompet BSC: terima dan kirim ──
var BSC_USDT = "0x55d398326f99059fF775485246999027B3197955", pending = null;
var TOKEN_ABI = ["function balanceOf(address) view returns (uint256)", "function transfer(address,uint256) returns (bool)"];
// Satu RPC sering diblokir operator atau sedang sibuk, jadi dicoba bergantian.
var BSC_RPCS = [
  "https://bsc-rpc.publicnode.com",
  "https://bsc-dataseed.bnbchain.org",
  "https://bsc-dataseed1.defibit.io",
  "https://bsc-dataseed1.ninicoin.io",
  "https://bsc.drpc.org",
  "https://1rpc.io/bnb",
  "https://bsc-dataseed.binance.org"
];
function timeout(promise, ms) {
  var t;
  return Promise.race([promise, new Promise(function (_, no) { t = setTimeout(function () { no(new Error("p2p_timeout")); }, ms); })])
    .finally(function () { clearTimeout(t); });
}
// Jalankan pembacaan di RPC pertama yang menjawab, lalu pakai RPC itu untuk seterusnya.
async function withBsc(read) {
  var first = CONFIG.TARGET_CHAINS[56].rpc, last;
  var urls = [first].concat(BSC_RPCS.filter(function (u) { return u !== first; }));
  for (var i = 0; i < urls.length; i++) {
    try {
      var p = new E.providers.StaticJsonRpcProvider({ url: urls[i], timeout: 6000 }, 56);
      var result = await timeout(read(p), 7000);
      CONFIG.TARGET_CHAINS[56].rpc = urls[i];
      return result;
    } catch (e) { last = e; }
  }
  throw last;
}
var bscSeq = 0;
async function bscLoad() {
  var n = ++bscSeq;
  syncAccount(); header();
  if (account) say($("rcv"), ""), $("rcv").textContent = account; else say($("rcv"), "p2p_unlock");
  $("bnb").textContent = $("usd").textContent = "–"; say($("bscMsg"), "");
  if (!account) return;
  var owner = account;
  say($("bscMsg"), "p2p_loading"); $("reload").disabled = true;
  try {
    var r = await withBsc(function (p) {
      return Promise.all([p.getBalance(owner), new E.Contract(BSC_USDT, TOKEN_ABI, p).balanceOf(owner)]);
    });
    if (n !== bscSeq) return;
    $("bnb").textContent = fmt(E.utils.formatEther(r[0]), 6);
    $("usd").textContent = fmt(E.utils.formatUnits(r[1], 18), 6);
    say($("bscMsg"), "");
  } catch (e) {
    if (n !== bscSeq) return;
    say($("bscMsg"), "p2p_bal_failed", { error: String(e.reason || e.code || e.message).slice(0, 60) });
  }
  $("reload").disabled = false;
}
function tab(bsc) { $("p2p").hidden = bsc; $("bsc").hidden = !bsc; $("tBsc").className = bsc ? "on" : ""; $("tP2p").className = bsc ? "" : "on"; if (bsc) bscLoad(); }
$("tP2p").onclick = function () { tab(false); };
$("tBsc").onclick = function () { tab(true); };
$("close").onclick = function () { $("help").hidden = true; host.style.display = "none"; };
$("bnbIcon").src = ICONS[56]; $("usdIcon").src = $("sIcon").src = USDT_ICONS[56];
$("sAsset").onchange = function () { $("sIcon").src = this.value === "BNB" ? ICONS[56] : USDT_ICONS[56]; };
function showHelp(open) { $("help").hidden = !open; $(open ? "helpOk" : "helpBtn").focus(); }
$("helpBtn").onclick = function () { showHelp(true); };
$("helpOk").onclick = function () { showHelp(false); };
$("help").onclick = function (e) { if (e.target === this) showHelp(false); };
// Tombol back Android: batalkan konfirmasi kirim dulu, baru tutup P2P.
window.backSidraP2P = function () {
  if (!$("help").hidden) showHelp(false);
  else if (!$("bsc").hidden && !$("sConf").hidden) $("sNo").onclick();
  else $("close").onclick();
};
$("reload").onclick = bscLoad;
$("rcvCopy").onclick = function () { if (account) navigator.clipboard.writeText(account).then(function () { say($("sMsg"), "p2p_addr_copied"); }, function () { say($("sMsg"), "p2p_copy_manual"); }); };
$("sGo").onclick = function () {
  try {
    syncAccount(); if (!account) throw new Error("p2p_unlock");
    var to = $("sTo").value.trim(), amt = $("sAmt").value.trim().replace(",", "."), asset = $("sAsset").value;
    if (!E.utils.isAddress(to)) throw new Error("p2p_bad_addr");
    var v = E.utils.parseUnits(amt, 18); if (!v.gt(0)) throw new Error("p2p_bad_amount");
    pending = { from: account, to: E.utils.getAddress(to), value: v, asset: asset };
    say($("sSum"), "p2p_summary", { amount: amt, asset: asset, to: pending.to }); $("sConf").hidden = false; say($("sMsg"), "");
  } catch (e) { say($("sMsg"), e.message.slice(0, 120)); }
};
$("sNo").onclick = function () { pending = null; $("sConf").hidden = true; };
$("sYes").onclick = async function () {
  if (!pending || busy) return;
  var t = pending; pending = null; busy = true; $("sConf").hidden = true; say($("sMsg"), "p2p_sending");
  try {
    syncAccount(); if (account !== t.from) throw new Error("p2p_account_changed");
    await withBsc(function (p) { return p.getBlockNumber(); });
    var s = await signerOn(56);
    var tx = t.asset === "BNB" ? await s.sendTransaction({ to: t.to, value: t.value }) : await new E.Contract(BSC_USDT, TOKEN_ABI, s).transfer(t.to, t.value);
    say($("sMsg"), "p2p_sent_waiting", { hash: tx.hash }); await tx.wait();
    say($("sMsg"), "p2p_ok_hash", { hash: tx.hash }); $("sAmt").value = ""; bscLoad();
  } catch (e) { say($("sMsg"), "p2p_fail_reason", { error: String(e.reason || e.message).slice(0, 140) }); }
  busy = false; render();
};
window.openSidraP2P = function () { host.style.display = "block"; syncAccount(); applyP2PLang(); showRate(); render(); poll(); if (!$("bsc").hidden) bscLoad(); };
var card = document.getElementById("openSwapBtn");
if (card && !document.getElementById("openP2pBtn")) {
  var c = card.cloneNode(true); c.id = "openP2pBtn";
  c.querySelectorAll("[data-lang]").forEach(function (n) { n.removeAttribute("data-lang"); });
  c.querySelector(".action-card-title").textContent = "P2P"; c.querySelector(".action-card-sub").textContent = "SDA ⇄ USDT";
  c.onclick = window.openSidraP2P; card.parentNode.insertBefore(c, card.nextSibling);
}
})();

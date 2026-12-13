// =====================================================================
// COLD-VAULT-BRIDGE.JS  -  Integrasi Sidra Cold Vault (air-gapped via QR)
// Muat SETELAH app-vault-patch.js (dan setelah ethers + storage/wallet*.js).
//
// TANPA CDN / TANPA INTERNET:
//  - Tampilan QR : encoder QR bawaan modul ini (tidak butuh qrcode.min.js).
//  - Pemindai    : html5-qrcode dari assets/vendor/html5-qrcode.min.js (lokal),
//                  fallback ke BarcodeDetector WebView bila ada.
//
// PROTOKOL QR (kontrak dengan APK Sidra Cold Vault)
//  1) Alamat  : "0x..." | {"type":"sidra-watch-only","address":"0x..","name":".."}
//  2) Unsigned: {"type":"sidra-unsigned-tx","chainId":97453,"from","to",
//                "value":"0x..","data":"0x..","nonce":"0x..","gasLimit":"0x..","gasPrice":"0x.."}
//               Semua angka = hex quantity. Transaksi WAJIB legacy (gasPrice), EIP-155, chainId 97453.
//  3) Signed  : "0x<raw signed tx hex>"  atau  {"signedTx":"0x..."}
//  4) Payload > 500 karakter dipecah jadi frame animasi (kedua arah):
//         SQR1|<i>|<n>|<crc32 hex payload utuh>|<potongan>      (i = 1..n)
//     Frame boleh diterima urutan acak & berulang; gabungkan, verifikasi CRC32,
//     lalu proses seperti payload biasa. Payload <= 500 karakter = satu QR polos.
// =====================================================================
(function () {
    "use strict";
    // ---------------------------------------------------------------
    // QR ENCODER MANDIRI (byte mode, ECC L/M, versi 1-40). Tanpa CDN.
    // ---------------------------------------------------------------
    const QR = (function () {
        const ECC_PER_BLOCK = {
            L: [-1, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
            M: [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28]
        };
        const NUM_BLOCKS = {
            L: [-1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25],
            M: [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49]
        };
        const FMT_BITS = { L: 1, M: 0 };

        const bit = (x, i) => ((x >>> i) & 1) !== 0;

        function rawModules(ver) {
            let r = (16 * ver + 128) * ver + 64;
            if (ver >= 2) {
                const na = Math.floor(ver / 7) + 2;
                r -= (25 * na - 10) * na - 55;
                if (ver >= 7) r -= 36;
            }
            return r;
        }
        function dataCodewords(ver, ecl) {
            return Math.floor(rawModules(ver) / 8) - ECC_PER_BLOCK[ecl][ver] * NUM_BLOCKS[ecl][ver];
        }

        function gfMul(x, y) {
            let z = 0;
            for (let i = 7; i >= 0; i--) {
                z = (z << 1) ^ ((z >>> 7) * 0x11D);
                z ^= ((y >>> i) & 1) * x;
            }
            return z;
        }
        function rsDivisor(degree) {
            const result = new Array(degree).fill(0);
            result[degree - 1] = 1;
            let root = 1;
            for (let i = 0; i < degree; i++) {
                for (let j = 0; j < result.length; j++) {
                    result[j] = gfMul(result[j], root);
                    if (j + 1 < result.length) result[j] ^= result[j + 1];
                }
                root = gfMul(root, 2);
            }
            return result;
        }
        function rsRemainder(data, divisor) {
            const result = divisor.map(() => 0);
            for (const b of data) {
                const factor = b ^ result.shift();
                result.push(0);
                divisor.forEach((c, i) => { result[i] ^= gfMul(c, factor); });
            }
            return result;
        }

        function interleave(data, ver, ecl) {
            const nb = NUM_BLOCKS[ecl][ver], eccLen = ECC_PER_BLOCK[ecl][ver];
            const raw = Math.floor(rawModules(ver) / 8);
            const nShort = nb - raw % nb, shortLen = Math.floor(raw / nb);
            const blocks = [], div = rsDivisor(eccLen);
            for (let i = 0, k = 0; i < nb; i++) {
                const dat = data.slice(k, k + shortLen - eccLen + (i < nShort ? 0 : 1));
                k += dat.length;
                const ecc = rsRemainder(dat, div);
                if (i < nShort) dat.push(0);
                blocks.push(dat.concat(ecc));
            }
            const out = [];
            for (let i = 0; i < blocks[0].length; i++) {
                blocks.forEach((blk, j) => {
                    if (i !== shortLen - eccLen || j >= nShort) out.push(blk[i]);
                });
            }
            return out;
        }

        function utf8Bytes(str) {
            if (typeof TextEncoder !== "undefined") return Array.from(new TextEncoder().encode(str));
            const s = unescape(encodeURIComponent(str)), r = [];
            for (let i = 0; i < s.length; i++) r.push(s.charCodeAt(i));
            return r;
        }

        function alignPositions(ver) {
            if (ver === 1) return [];
            const n = Math.floor(ver / 7) + 2, size = ver * 4 + 17;
            const step = ver === 32 ? 26 : Math.ceil((ver * 4 + 4) / (n * 2 - 2)) * 2;
            const res = [6];
            for (let pos = size - 7; res.length < n; pos -= step) res.splice(1, 0, pos);
            return res;
        }

        function build(ver, ecl, codewords, mask) {
            const size = ver * 4 + 17;
            const m = Array.from({ length: size }, () => new Array(size).fill(false));
            const f = Array.from({ length: size }, () => new Array(size).fill(false));
            const setF = (x, y, dark) => { m[y][x] = dark; f[y][x] = true; };

            for (let i = 0; i < size; i++) { setF(6, i, i % 2 === 0); setF(i, 6, i % 2 === 0); }
            const finder = (cx, cy) => {
                for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
                    const d = Math.max(Math.abs(dx), Math.abs(dy)), x = cx + dx, y = cy + dy;
                    if (x >= 0 && x < size && y >= 0 && y < size) setF(x, y, d !== 2 && d !== 4);
                }
            };
            finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
            const ap = alignPositions(ver), na = ap.length;
            for (let i = 0; i < na; i++) for (let j = 0; j < na; j++) {
                if ((i === 0 && j === 0) || (i === 0 && j === na - 1) || (i === na - 1 && j === 0)) continue;
                for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++)
                    setF(ap[i] + dx, ap[j] + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
            }

            const drawFormat = (msk) => {
                const data = (FMT_BITS[ecl] << 3) | msk;
                let rem = data;
                for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
                const bits = ((data << 10) | rem) ^ 0x5412;
                for (let i = 0; i <= 5; i++) setF(8, i, bit(bits, i));
                setF(8, 7, bit(bits, 6)); setF(8, 8, bit(bits, 7)); setF(7, 8, bit(bits, 8));
                for (let i = 9; i < 15; i++) setF(14 - i, 8, bit(bits, i));
                for (let i = 0; i < 8; i++) setF(size - 1 - i, 8, bit(bits, i));
                for (let i = 8; i < 15; i++) setF(8, size - 15 + i, bit(bits, i));
                setF(8, size - 8, true);
            };
            drawFormat(0);
            if (ver >= 7) {
                let rem = ver;
                for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1F25);
                const bits = (ver << 12) | rem;
                for (let i = 0; i < 18; i++) {
                    const c = bit(bits, i), a = size - 11 + i % 3, b = Math.floor(i / 3);
                    setF(a, b, c); setF(b, a, c);
                }
            }

            let i = 0;
            for (let right = size - 1; right >= 1; right -= 2) {
                if (right === 6) right = 5;
                for (let vert = 0; vert < size; vert++) {
                    for (let j = 0; j < 2; j++) {
                        const x = right - j, up = ((right + 1) & 2) === 0, y = up ? size - 1 - vert : vert;
                        if (!f[y][x] && i < codewords.length * 8) { m[y][x] = bit(codewords[i >>> 3], 7 - (i & 7)); i++; }
                    }
                }
            }
            const masks = [
                (x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, (x, y) => x % 3 === 0,
                (x, y) => (x + y) % 3 === 0, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
                (x, y) => x * y % 2 + x * y % 3 === 0, (x, y) => (x * y % 2 + x * y % 3) % 2 === 0,
                (x, y) => ((x + y) % 2 + x * y % 3) % 2 === 0
            ];
            for (let y = 0; y < size; y++) for (let x = 0; x < size; x++)
                if (!f[y][x] && masks[mask](x, y)) m[y][x] = !m[y][x];
            drawFormat(mask);
            return m;
        }

        function penalty(m) {
            const n = m.length;
            let p = 0;
            const line = (get) => {
                let run = 1, prev = get(0), hist = [get(0) ? 1 : 0];
                for (let k = 1; k < n; k++) {
                    const c = get(k);
                    if (c === prev) { run++; if (run === 5) p += 3; else if (run > 5) p++; }
                    else { run = 1; prev = c; }
                    hist.push(c ? 1 : 0);
                }
                const s = hist.join("");
                const pats = ["10111010000", "00001011101"];
                for (const pt of pats) { let idx = -1; while ((idx = s.indexOf(pt, idx + 1)) !== -1) p += 40; }
            };
            for (let y = 0; y < n; y++) line(k => m[y][k]);
            for (let x = 0; x < n; x++) line(k => m[k][x]);
            for (let y = 0; y < n - 1; y++) for (let x = 0; x < n - 1; x++) {
                const c = m[y][x];
                if (c === m[y][x + 1] && c === m[y + 1][x] && c === m[y + 1][x + 1]) p += 3;
            }
            let dark = 0;
            for (const row of m) for (const c of row) if (c) dark++;
            const total = n * n;
            p += (Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1) * 10;
            return p;
        }

        function encode(text, ecl) {
            ecl = ecl === "L" ? "L" : "M";
            const bytes = utf8Bytes(text);
            let ver = 1;
            for (; ver <= 40; ver++) {
                const cap = dataCodewords(ver, ecl) * 8;
                if (4 + (ver <= 9 ? 8 : 16) + bytes.length * 8 <= cap) break;
            }
            if (ver > 40) throw new Error("Data terlalu besar untuk satu QR");
            const bits = [];
            const push = (v, len) => { for (let i = len - 1; i >= 0; i--) bits.push((v >>> i) & 1); };
            push(0x4, 4); push(bytes.length, ver <= 9 ? 8 : 16);
            bytes.forEach(b => push(b, 8));
            const cap = dataCodewords(ver, ecl) * 8;
            push(0, Math.min(4, cap - bits.length));
            push(0, (8 - bits.length % 8) % 8);
            for (let pad = 0xEC; bits.length < cap; pad ^= 0xEC ^ 0x11) push(pad, 8);
            const data = [];
            for (let i = 0; i < bits.length; i += 8) {
                let b = 0; for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j]; data.push(b);
            }
            const cw = interleave(data, ver, ecl);
            let best = null, bestP = Infinity;
            for (let mk = 0; mk < 8; mk++) {
                const mm = build(ver, ecl, cw, mk), pp = penalty(mm);
                if (pp < bestP) { bestP = pp; best = mm; }
            }
            return { size: best.length, version: ver, modules: best };
        }
        return { encode };
    })();

    // ---------------------------------------------------------------
    // KONSTANTA & HELPER UMUM
    // ---------------------------------------------------------------
    const CHAIN_ID       = 97453;                 // Sidra Chain
    const UNSIGNED_TYPE  = "sidra-unsigned-tx";
    const FRAME_PREFIX   = "SQR1";                // protokol multi-frame (lihat header file)
    const SINGLE_MAX     = 500;                   // <= ini: satu QR polos (tanpa header frame)
    const CHUNK_SIZE     = 380;                   // karakter payload per frame
    const FRAME_MS       = 700;                   // jeda antar frame animasi
    const Z              = 2000000000;            // di atas semua modal/overlay yang ada

    const T   = (k, f) => (window.LANG && window.LANG[window.CURRENT_LANG] && window.LANG[window.CURRENT_LANG][k]) || f;
    // TF: terjemahan + placeholder {x}. Fallback = Indonesia (sama seperti modul lain).
    const TF  = (k, f, v) => { let s = T(k, f); for (const n in (v || {})) s = s.split("{" + n + "}").join(String(v[n])); return s; };
    const $   = (id) => document.getElementById(id);
    const toast = (m, t) => { try { if (typeof window.showToast === "function") window.showToast(m, t); } catch (e) {} };
    const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    const short = (a) => a ? a.slice(0, 10) + "..." + a.slice(-8) : "-";
    const getProvider = () => window.provider || (typeof provider !== "undefined" ? provider : null);

    function crc32(str) {
        let c, crc = 0xFFFFFFFF;
        if (!crc32._t) {
            crc32._t = [];
            for (let n = 0; n < 256; n++) { c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; crc32._t[n] = c >>> 0; }
        }
        for (let i = 0; i < str.length; i++) crc = crc32._t[(crc ^ str.charCodeAt(i)) & 0xFF] ^ (crc >>> 8);
        return ((crc ^ 0xFFFFFFFF) >>> 0).toString(16).padStart(8, "0");
    }

    // ---------------------------------------------------------------
    // STYLE (disuntik sekali)
    // ---------------------------------------------------------------
    function injectStyle() {
        if ($("cvStyle")) return;
        const s = document.createElement("style");
        s.id = "cvStyle";
        s.textContent = `
        .cv-overlay{position:fixed;inset:0;background:rgba(0,0,0,.93);display:flex;align-items:center;justify-content:center;padding:14px;box-sizing:border-box;overflow-y:auto;}
        .cv-card{width:100%;max-width:400px;background:#12121a;border:1px solid #3a2f66;border-radius:18px;padding:16px;color:#fff;box-sizing:border-box;margin:auto;}
        .cv-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;}
        .cv-title{font-size:16px;font-weight:700;color:#d9c26a;display:flex;align-items:center;gap:8px;}
        .cv-x{width:32px;height:32px;min-width:32px;border:none;border-radius:10px;background:#1d1d29;color:#aaa;font-size:14px;cursor:pointer;padding:0;}
        .cv-sum{background:#0c0c12;border:1px solid #23232f;border-radius:12px;padding:8px 12px;margin-bottom:12px;}
        .cv-row{display:flex;justify-content:space-between;gap:12px;padding:5px 0;font-size:12px;border-bottom:1px solid #1a1a24;}
        .cv-row:last-child{border-bottom:none;}
        .cv-row span:first-child{color:#8a8aa0;flex-shrink:0;}
        .cv-row span:last-child{color:#fff;text-align:right;word-break:break-all;}
        .cv-row.warn span:last-child{color:#ffb020;font-weight:700;}
        .cv-step{display:flex;align-items:center;gap:8px;font-size:13px;color:#cfcfe0;margin:12px 0 8px;}
        .cv-n{width:22px;height:22px;min-width:22px;border-radius:50%;background:#6a3fd4;color:#fff;font-size:12px;font-weight:700;display:flex;align-items:center;justify-content:center;}
        .cv-qrwrap{background:#fff;border-radius:14px;padding:10px;display:flex;align-items:center;justify-content:center;}
        .cv-qrwrap canvas{width:100%;max-width:320px;height:auto;image-rendering:pixelated;}
        .cv-frameinfo{text-align:center;font-size:11px;color:#8a8aa0;margin-top:6px;min-height:14px;}
        .cv-btn{width:100%;padding:13px;border:none;border-radius:12px;font-size:14px;font-weight:700;cursor:pointer;margin-top:8px;}
        .cv-btn.primary{background:linear-gradient(135deg,#9b5cff,#6a3fd4);color:#fff;}
        .cv-btn.gold{background:linear-gradient(135deg,#e6c75a,#b8962e);color:#161208;}
        .cv-btn.ghost{background:transparent;border:1px solid #2c2c3a;color:#888;font-weight:500;}
        .cv-err{color:#ff5c5c;font-size:12px;line-height:1.5;margin-top:8px;min-height:0;}
        .cv-reader{width:100%;min-height:260px;background:#000;border-radius:12px;overflow:hidden;}
        .cv-reader video{width:100%;height:auto;display:block;}
        .cv-status{font-size:12px;color:#aaa;text-align:center;margin-top:10px;line-height:1.5;}
        .cv-status.err{color:#ff5c5c;}
        .cv-input{width:100%;padding:11px 12px;margin-top:8px;background:#0c0c12;border:1px solid #2c2c3a;border-radius:10px;color:#fff;font-size:14px;box-sizing:border-box;}
        .cv-addr{font-family:monospace;font-size:12px;color:#d9c26a;word-break:break-all;background:#0c0c12;border:1px solid #23232f;border-radius:10px;padding:10px;margin:8px 0;}
        `;
        document.head.appendChild(s);
    }

    // ---------------------------------------------------------------
    // LAYER STACK (untuk tombol Back Android)
    // ---------------------------------------------------------------
    const _layers = [];
    function pushLayer(id, close) { _layers.push({ id, close }); }
    function dropLayer(id) { const i = _layers.findIndex(l => l.id === id); if (i !== -1) _layers.splice(i, 1); }
    function mkOverlay(id, z) {
        injectStyle();
        const old = $(id); if (old) old.remove();
        const el = document.createElement("div");
        el.id = id; el.className = "cv-overlay"; el.style.zIndex = String(z);
        el.dir = window.CURRENT_LANG === "ar" ? "rtl" : "ltr";
        document.body.appendChild(el);
        return el;
    }
    window.addEventListener("load", function () {
        const prev = window._handleAndroidBack;
        window._handleAndroidBack = function () {
            if (_layers.length) { const top = _layers[_layers.length - 1]; try { top.close(); } catch (e) {} return true; }
            return typeof prev === "function" ? prev.apply(this, arguments) : false;
        };
    });

    // ---------------------------------------------------------------
    // RENDER QR (canvas) + FRAME PLAYER
    // ---------------------------------------------------------------
    function renderQR(container, text, opts) {
        opts = opts || {};
        const q = QR.encode(String(text), opts.level || (String(text).length > 300 ? "L" : "M"));
        const quiet = 4, mod = Math.max(2, Math.floor((opts.size || 320) / (q.size + quiet * 2)));
        const px = (q.size + quiet * 2) * mod;
        const cv = document.createElement("canvas");
        cv.width = px; cv.height = px;
        const ctx = cv.getContext("2d");
        ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, px, px);
        ctx.fillStyle = "#000";
        for (let y = 0; y < q.size; y++) for (let x = 0; x < q.size; x++)
            if (q.modules[y][x]) ctx.fillRect((x + quiet) * mod, (y + quiet) * mod, mod, mod);
        if (container) { container.innerHTML = ""; container.appendChild(cv); }
        return cv;
    }

    // Payload kecil -> satu QR polos. Payload besar -> beberapa frame "SQR1|i|n|crc32|chunk".
    function buildFrames(payload) {
        if (payload.length <= SINGLE_MAX) return { texts: [payload], level: payload.length > 300 ? "L" : "M" };
        const crc = crc32(payload), n = Math.ceil(payload.length / CHUNK_SIZE), texts = [];
        for (let i = 0; i < n; i++) texts.push(FRAME_PREFIX + "|" + (i + 1) + "|" + n + "|" + crc + "|" + payload.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE));
        return { texts, level: "L" };
    }
    function parseFrame(t) {
        const p = t.split("|");
        if (p.length < 5 || p[0] !== FRAME_PREFIX) return null;
        const i = parseInt(p[1], 10), n = parseInt(p[2], 10);
        if (!(i >= 1 && i <= n && n <= 80)) return null;
        return { i, n, crc: p[3], chunk: p.slice(4).join("|") };
    }

    function startQRPlayer(wrap, info, payload) {
        const fr = buildFrames(payload), n = fr.texts.length;
        const canvases = fr.texts.map(t => renderQR(null, t, { level: fr.level, size: 340 }));
        let i = 0, paused = false, timer = null;
        const show = () => {
            wrap.innerHTML = ""; wrap.appendChild(canvases[i]);
            if (info) info.textContent = n > 1 ? (paused
                ? TF("cv_frame_paused", "Frame {i}/{n} · dijeda (ketuk untuk lanjut)", { i: i + 1, n })
                : TF("cv_frame_play", "Frame {i}/{n} · ketuk QR untuk jeda", { i: i + 1, n })) : "";
        };
        show();
        if (n > 1) {
            timer = setInterval(() => { if (!paused) { i = (i + 1) % n; show(); } }, FRAME_MS);
            wrap.style.cursor = "pointer";
            wrap.onclick = () => { paused = !paused; show(); };
        }
        return { frames: n, stop() { if (timer) clearInterval(timer); } };
    }

    function showQRModal(text, title) {
        const ov = mkOverlay("cvQrModal", Z);
        ov.innerHTML = `<div class="cv-card">
            <div class="cv-head"><div class="cv-title"><i class="fa-solid fa-qrcode"></i> ${esc(title || T("cv_qr_title", "QR Code"))}</div><button class="cv-x" id="cvQrX">&#10005;</button></div>
            <div class="cv-qrwrap" id="cvQrW"></div><div class="cv-frameinfo" id="cvQrI"></div>
            <button class="cv-btn ghost" id="cvQrClose">${esc(T("cv_close", "Tutup"))}</button></div>`;
        const player = startQRPlayer(ov.querySelector("#cvQrW"), ov.querySelector("#cvQrI"), String(text));
        const close = () => { player.stop(); ov.remove(); dropLayer("cvQrModal"); };
        ov.querySelector("#cvQrX").onclick = close; ov.querySelector("#cvQrClose").onclick = close;
        pushLayer("cvQrModal", close);
    }

    // ---------------------------------------------------------------
    // PEMINDAI QR KAMERA
    // Mesin 1: html5-qrcode (vendor lokal: vendor/html5-qrcode.min.js)
    // Mesin 2: BarcodeDetector bawaan WebView (jika tersedia)
    // ---------------------------------------------------------------
    const _scriptCache = {};
    function loadScript(src) {
        if (_scriptCache[src]) return _scriptCache[src];
        _scriptCache[src] = new Promise((res, rej) => {
            const s = document.createElement("script");
            s.src = src; s.onload = () => res(); s.onerror = () => { delete _scriptCache[src]; rej(new Error("Gagal memuat " + src)); };
            document.head.appendChild(s);
        });
        return _scriptCache[src];
    }

    async function startHtml5Engine(reader, onText) {
        if (!window.Html5Qrcode) await loadScript("vendor/html5-qrcode.min.js");
        if (!window.Html5Qrcode) throw new Error("html5-qrcode tidak ditemukan");
        const cfg = { verbose: false };
        try { if (window.Html5QrcodeSupportedFormats) cfg.formatsToSupport = [window.Html5QrcodeSupportedFormats.QR_CODE]; } catch (e) {}
        const h = new window.Html5Qrcode(reader.id, cfg);
        await h.start(
            { facingMode: "environment" },
            { fps: 12, qrbox: (w, hh) => { const s = Math.floor(Math.min(w, hh) * 0.85); return { width: s, height: s }; },
              videoConstraints: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } } },
            (txt) => onText(txt), () => {}
        );
        return async () => { try { await h.stop(); } catch (e) {} try { h.clear(); } catch (e) {} };
    }

    async function startNativeEngine(reader, onText) {
        if (!("BarcodeDetector" in window)) throw new Error("BarcodeDetector tidak tersedia");
        const det = new window.BarcodeDetector({ formats: ["qr_code"] });
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment", width: { ideal: 1280 } }, audio: false });
        const v = document.createElement("video");
        v.setAttribute("playsinline", ""); v.muted = true; v.srcObject = stream;
        reader.appendChild(v); await v.play();
        let alive = true;
        (async function loop() {
            while (alive) {
                try { const r = await det.detect(v); if (r && r[0] && r[0].rawValue) onText(r[0].rawValue); } catch (e) {}
                await new Promise(r => setTimeout(r, 120));
            }
        })();
        return () => { alive = false; stream.getTracks().forEach(t => t.stop()); v.remove(); };
    }

    let _scanner = null;
    // onSuccess(text) dipanggil SETELAH modal pemindai tertutup. opts.onCancel dipanggil jika user batal.
    async function openColdVaultScanner(onSuccess, opts) {
        opts = opts || {};
        if (_scanner) _scanner.close();
        const ov = mkOverlay("cvScannerModal", Z + 10);
        ov.innerHTML = `<div class="cv-card">
            <div class="cv-head"><div class="cv-title"><i class="fa-solid fa-camera"></i> ${esc(opts.title || T("cv_scan_title", "Pindai QR"))}</div><button class="cv-x" id="cvScX">&#10005;</button></div>
            <div class="cv-reader" id="cvScanReader"></div>
            <div class="cv-status" id="cvScanStatus">${esc(opts.hint || T("cv_scan_hint", "Arahkan kamera ke QR di layar Sidra Cold Vault"))}</div>
            <button class="cv-btn ghost" id="cvScCancel">${esc(T("cv_cancel", "Batal"))}</button></div>`;
        const reader = ov.querySelector("#cvScanReader"), status = ov.querySelector("#cvScanStatus");
        let stopFn = null, closed = false, asm = null;

        const close = () => {
            if (closed) return; closed = true;
            const s = stopFn; stopFn = null;
            if (s) Promise.resolve().then(s).catch(() => {});
            ov.remove(); dropLayer("cvScannerModal");
            if (_scanner === api) _scanner = null;
        };
        const api = { close };
        _scanner = api;
        pushLayer("cvScannerModal", () => { close(); if (opts.onCancel) opts.onCancel(); });
        const cancel = () => { close(); if (opts.onCancel) opts.onCancel(); };
        ov.querySelector("#cvScX").onclick = cancel; ov.querySelector("#cvScCancel").onclick = cancel;

        const deliver = (text) => {
            if (closed) return;
            close();
            Promise.resolve().then(() => onSuccess(text)).catch(e => toast((e && e.message) || String(e), "error"));
        };
        const onText = (raw) => {
            raw = String(raw || "").trim();
            if (!raw || closed) return;
            const f = raw.indexOf(FRAME_PREFIX + "|") === 0 ? parseFrame(raw) : null;
            if (!f) { deliver(raw); return; }
            if (!asm || asm.n !== f.n || asm.crc !== f.crc) asm = { n: f.n, crc: f.crc, map: {} };
            asm.map[f.i] = f.chunk;
            const have = Object.keys(asm.map).length;
            status.className = "cv-status";
            status.textContent = TF("cv_frame_progress", "Frame {have}/{n} diterima — tahan kamera sampai lengkap", { have, n: f.n });
            if (have === f.n) {
                let full = ""; for (let i = 1; i <= f.n; i++) full += asm.map[i];
                if (crc32(full) !== f.crc) {
                    asm = null; status.className = "cv-status err";
                    status.textContent = T("cv_err_frame_crc", "Checksum frame tidak cocok, memindai ulang...");
                    return;
                }
                deliver(full);
            }
        };

        let lastErr = null;
        try { stopFn = await startHtml5Engine(reader, onText); }
        catch (e1) {
            lastErr = e1;
            if (!closed && "BarcodeDetector" in window) {
                try { reader.innerHTML = ""; stopFn = await startNativeEngine(reader, onText); lastErr = null; } catch (e2) { lastErr = e2; }
            }
        }
        if (closed) { if (stopFn) { Promise.resolve().then(stopFn).catch(() => {}); } return api; }
        if (lastErr) {
            const denied = /NotAllowed|Permission|denied/i.test((lastErr.name || "") + " " + (lastErr.message || ""));
            status.className = "cv-status err";
            status.textContent = denied
                ? T("cv_err_camera_denied", "Izin kamera ditolak. Aktifkan izin Kamera untuk aplikasi ini di pengaturan Android.")
                : TF("cv_err_scanner_unavailable", "Pemindai QR tidak bisa dijalankan. Pastikan file assets/vendor/html5-qrcode.min.js terpasang. ({detail})", { detail: lastErr.message || lastErr });
        }
        return api;
    }

    // ---------------------------------------------------------------
    // PARSE QR ALAMAT (plain 0x..., JSON watch-only, ethereum:)
    // ---------------------------------------------------------------
    function normAddress(addr, name, source) {
        let a;
        try { a = ethers.utils.getAddress(String(addr || "")); }
        catch (e) { throw new Error(T("cv_err_addr", "Alamat di QR tidak valid (format/checksum salah)")); }
        return { address: a, name: String(name || "").trim().slice(0, 24), source };
    }
    function parseScanned(raw) {
        const t = String(raw || "").trim();
        if (!t) throw new Error(T("cv_err_qr_empty", "QR kosong"));
        if (/^ur:/i.test(t)) {
            throw new Error(T("cv_err_ur", "Format UR (EIP-4527, ur:crypto-hdkey) belum didukung di versi ini. Gunakan QR alamat 0x... atau JSON sidra-watch-only dari Cold Vault."));
        }
        if (t.charAt(0) === "{") {
            let o; try { o = JSON.parse(t); } catch (e) { throw new Error(T("cv_err_json", "QR JSON tidak valid")); }
            if (o.type === UNSIGNED_TYPE || o.signedTx) throw new Error(T("cv_err_is_tx", "QR ini berisi transaksi, bukan alamat wallet."));
            if (o.type && o.type !== "sidra-watch-only" && o.type !== "sidra-cold-vault") throw new Error(TF("cv_err_type", "Tipe QR tidak dikenali: {type}", { type: o.type }));
            if (o.chainId && Number(o.chainId) !== CHAIN_ID) throw new Error(TF("cv_err_chain", "QR ini untuk chainId {chain}, bukan Sidra Chain ({sidra})", { chain: o.chainId, sidra: CHAIN_ID }));
            return normAddress(o.address, o.name, "json");
        }
        const m = t.match(/^(?:ethereum:)?(0x[0-9a-fA-F]{40})(?:[@/?].*)?$/);
        if (m) return normAddress(m[1], "", "plain");
        throw new Error(T("cv_err_not_addr", "QR bukan alamat wallet yang valid"));
    }

    // ---------------------------------------------------------------
    // WALLET COLD VAULT (type: "cold-vault")
    // ---------------------------------------------------------------
    const isColdVaultWallet = (w) => !!w && w.type === "cold-vault";
    function getActiveColdWallet() {
        try { const w = typeof window.getSelectedWallet === "function" ? window.getSelectedWallet() : null; return isColdVaultWallet(w) ? w : null; }
        catch (e) { return null; }
    }
    const isActiveCold = () => !!getActiveColdWallet();

    function saveColdVaultWallet(info) {
        const addr = ethers.utils.getAddress(info.address);
        const low = addr.toLowerCase();
        const wallets = (typeof window.getWallets === "function" ? window.getWallets() : []).slice();
        let idx = wallets.findIndex(w => (w.address || "").toLowerCase() === low);

        if (idx !== -1) {
            const ex = wallets[idx];
            if (ex.type === "pk") { toast(T("cv_toast_is_pk", "Address ini sudah menjadi wallet PK (Full Access)"), "error"); return { ok: false, reason: "pk", index: idx }; }
            const wasCold = ex.type === "cold-vault";
            ex.type = "cold-vault";
            if (info.name && (!wasCold)) ex.name = info.name;
            delete ex.privateKey;
            wallets[idx] = ex;
            window.setWallets(wallets);
            _afterSave(low);
            toast(wasCold ? T("cv_toast_exists", "Cold Vault sudah tersimpan — dipilih") : T("cv_toast_upgraded", "Wallet di-upgrade ke Cold Vault"), "success");
            return { ok: true, upgraded: !wasCold, index: idx };
        }
        const nCold = wallets.filter(isColdVaultWallet).length;
        wallets.push({ address: addr, name: (info.name || (nCold ? "Cold Vault " + (nCold + 1) : "Cold Vault")).slice(0, 24), type: "cold-vault" });
        window.setWallets(wallets);
        _afterSave(low);
        toast(T("cv_toast_connected", "Cold Vault terhubung"), "success");
        return { ok: true, created: true };
    }
    function _afterSave(lowerAddr) {
        const list = (typeof window.getWallets === "function" ? window.getWallets() : []);
        const i = list.findIndex(w => (w.address || "").toLowerCase() === lowerAddr);
        try { if (typeof window.renderWallets === "function") window.renderWallets(); } catch (e) {}
        if (i !== -1) {
            try { if (typeof window._selectWallet === "function") window._selectWallet(i); } catch (e) {}
            try { localStorage.setItem("selectedWalletIndex", String(i)); const sel = $("walletSelect"); if (sel) sel.value = String(i); } catch (e) {}
        }
        ["updateActiveWalletName", "updateAddressUI", "renderAssets", "loadBalance", "renderSavedAddresses", "syncWalletPickerDisplay"].forEach(fn => {
            try { if (typeof window[fn] === "function") window[fn](); } catch (e) {}
        });
        setTimeout(() => { try { if (typeof window.refreshAll === "function") window.refreshAll(); } catch (e) {} }, 150);
    }

    function promptSaveScanned(p) {
        const ov = mkOverlay("cvSaveModal", Z + 5);
        ov.innerHTML = `<div class="cv-card">
            <div class="cv-head"><div class="cv-title"><i class="fa-solid fa-shield-halved"></i> ${esc(T("cv_found_title", "Alamat Terdeteksi"))}</div><button class="cv-x" id="cvSvX">&#10005;</button></div>
            <div class="cv-addr">${esc(p.address)}</div>
            <input class="cv-input" id="cvSvName" maxlength="24" placeholder="${esc(T("cv_name_ph", "Nama (opsional)"))}" value="${esc(p.name || "")}">
            <button class="cv-btn gold" id="cvSvCold"><i class="fa-solid fa-shield-halved"></i> ${esc(T("cv_save_cold", "Simpan sebagai Cold Vault (Air-Gapped)"))}</button>
            <div style="font-size:11px;color:#8a8aa0;margin:6px 2px 0;line-height:1.5;">${esc(T("cv_save_cold_hint", "Bisa kirim & swap — transaksi ditandatangani offline lewat QR."))}</div>
            <button class="cv-btn ghost" id="cvSvWatch"><i class="fa-solid fa-eye"></i> ${esc(T("cv_save_watch", "Simpan Pantau Saja (Watch)"))}</button>
            <button class="cv-btn ghost" id="cvSvCancel">${esc(T("cv_cancel", "Batal"))}</button></div>`;
        const close = () => { ov.remove(); dropLayer("cvSaveModal"); };
        pushLayer("cvSaveModal", close);
        ov.querySelector("#cvSvX").onclick = close; ov.querySelector("#cvSvCancel").onclick = close;
        ov.querySelector("#cvSvCold").onclick = () => {
            const name = ov.querySelector("#cvSvName").value.trim();
            close(); saveColdVaultWallet({ address: p.address, name });
        };
        ov.querySelector("#cvSvWatch").onclick = () => {
            const name = ov.querySelector("#cvSvName").value.trim();
            close();
            const a = $("address"), n = $("walletName");
            if (a) { a.value = p.address; a.dispatchEvent(new Event("input")); }
            if (n && name) n.value = name;
            if (typeof window.saveWallet === "function") window.saveWallet();
        };
    }

    // Tombol 📷 di Home ("Cek Saldo Address Lain")
    function coldVaultScanForAddress() {
        openColdVaultScanner(function (text) {
            const p = parseScanned(text);
            const a = $("address");
            if (a) { a.value = p.address; a.dispatchEvent(new Event("input")); }
            promptSaveScanned(p);
        }, { title: T("cv_scan_addr_title", "Pindai Alamat") });
    }
    // Tombol "Hubungkan Sidra Cold Vault (Scan QR)" di Wallet Manager
    function coldVaultConnectFromManager() {
        openColdVaultScanner(function (text) {
            const p = parseScanned(text);
            const r = saveColdVaultWallet({ address: p.address, name: p.name });
            if (r && r.ok && typeof window.showWalletManageScreen === "function") window.showWalletManageScreen();
        }, { title: T("cv_connect_title", "Hubungkan Sidra Cold Vault"), hint: T("cv_connect_hint", "Pindai QR alamat dari aplikasi Sidra Cold Vault") });
    }

    // ---------------------------------------------------------------
    // TRANSAKSI: validasi, deskripsi, verifikasi tanda tangan
    // ---------------------------------------------------------------
    const HEX = /^0x[0-9a-fA-F]*$/;
    function validateUnsigned(u) {
        const bad = () => new Error(T("cv_err_unsigned_invalid", "Data transaksi (unsignedTx) tidak valid"));
        if (!u || typeof u !== "object") throw bad();
        if (Number(u.chainId) !== CHAIN_ID) throw bad();
        let from, to;
        try { from = ethers.utils.getAddress(u.from); to = ethers.utils.getAddress(u.to); } catch (e) { throw bad(); }
        ["value", "nonce", "gasLimit", "gasPrice"].forEach(k => { if (!HEX.test(String(u[k] || "")) || String(u[k]).length < 3) throw bad(); });
        const data = u.data == null ? "0x" : String(u.data);
        if (!HEX.test(data) || data.length % 2 !== 0) throw bad();
        return { type: UNSIGNED_TYPE, chainId: CHAIN_ID, from, to, value: u.value, data, nonce: u.nonce, gasLimit: u.gasLimit, gasPrice: u.gasPrice };
    }

    function describeTx(u) {
        const BN = ethers.BigNumber, fu = ethers.utils.formatUnits;
        const tok = (addr) => (window.TOKENS || []).find(t => t.address && addr && t.address.toLowerCase() === addr.toLowerCase());
        const d = (u.data || "0x").toLowerCase();
        const rows = [], val = BN.from(u.value);   // baris: [label, nilai, peringatan?]
        const fee = BN.from(u.gasLimit).mul(BN.from(u.gasPrice));
        const sym = tok(u.to) ? " " + tok(u.to).symbol : "";
        const isTransfer = d.indexOf("0xa9059cbb") === 0 && d.length >= 138;
        const isApprove  = d.indexOf("0x095ea7b3") === 0 && d.length >= 138;
        let kind;
        if (d === "0x") kind = T("cv_kind_send", "Kirim SDA");
        else if (isTransfer) kind = T("cv_kind_transfer", "Transfer token") + sym;
        else if (isApprove) kind = T("cv_kind_approve", "Approve token") + sym;
        else if (d.indexOf("0xac9650d8") === 0) kind = T("cv_kind_swap", "Swap via Router (multicall)");
        else kind = TF("cv_kind_call", "Panggilan kontrak ({sel})", { sel: d.slice(0, 10) });
        rows.push([T("cv_row_kind", "Jenis"), kind]);
        rows.push([T("cv_row_from", "Dari"), short(u.from)]);
        rows.push([d === "0x" ? T("cv_row_to", "Ke") : T("cv_row_contract", "Kontrak"), short(u.to)]);
        if (isTransfer) {
            const dec = (tok(u.to) && tok(u.to).decimals) || 18;
            rows.push([T("cv_row_recipient", "Penerima"), short(ethers.utils.getAddress("0x" + d.slice(34, 74)))]);
            rows.push([T("cv_row_amount", "Jumlah"), fu(BN.from("0x" + d.slice(74, 138)), dec) + sym]);
        } else if (isApprove) {
            const amt = BN.from("0x" + d.slice(74, 138)), unlimited = amt.gte(ethers.constants.MaxUint256.div(2));
            rows.push([T("cv_row_spender", "Spender"), short(ethers.utils.getAddress("0x" + d.slice(34, 74)))]);
            rows.push([T("cv_row_limit", "Batas"), unlimited ? T("cv_unlimited", "TANPA BATAS (unlimited)") : fu(amt, (tok(u.to) && tok(u.to).decimals) || 18), unlimited]);
        }
        if (val.gt(0)) rows.push([T("cv_row_value", "Nilai SDA"), fu(val, 18) + " SDA"]);
        rows.push([T("cv_row_maxfee", "Biaya maks"), parseFloat(fu(fee, 18)).toFixed(6) + " SDA"]);
        rows.push([T("cv_row_nonce", "Nonce"), String(BN.from(u.nonce).toNumber())]);
        rows.push([T("cv_row_chain", "Chain ID"), String(u.chainId)]);
        return rows;
    }

    function extractSignedHex(text) {
        let t = String(text || "").trim();
        if (t.charAt(0) === "{") {
            let o; try { o = JSON.parse(t); } catch (e) { throw new Error(T("cv_err_sig_json", "JSON tanda tangan tidak valid")); }
            t = o.signedTx || o.signed_tx || o.rawTx || "";
        }
        if (!/^0x[0-9a-fA-F]+$/.test(t)) throw new Error(T("cv_err_sig_format", "Format signedTx tidak dikenali (butuh hex 0x... atau JSON {\"signedTx\":\"0x...\"})"));
        return t;
    }

    // Pastikan tx bertanda tangan IDENTIK dengan yang diminta & ditandatangani akun yang benar,
    // sebelum disiarkan. Mencegah QR salah / tertukar / dimanipulasi.
    function verifySigned(signedHex, u) {
        let p;
        try { p = ethers.utils.parseTransaction(signedHex); }
        catch (e) { throw new Error(TF("cv_v_unreadable", "signedTx tidak bisa dibaca: {detail}", { detail: e.reason || e.message || e })); }
        const bn = (x) => ethers.BigNumber.from(x), errs = [];
        if (!p.from || p.from.toLowerCase() !== u.from.toLowerCase()) errs.push(T("cv_v_signer", "penanda tangan bukan akun Cold Vault ini"));
        if (p.chainId !== u.chainId) errs.push(T("cv_v_chain", "chainId berbeda"));
        if (!p.to || p.to.toLowerCase() !== u.to.toLowerCase()) errs.push(T("cv_v_to", "alamat tujuan berbeda"));
        if (!p.value.eq(bn(u.value))) errs.push(T("cv_v_value", "jumlah berbeda"));
        if ((p.data || "0x").toLowerCase() !== u.data.toLowerCase()) errs.push(T("cv_v_data", "data kontrak berbeda"));
        if (p.nonce !== bn(u.nonce).toNumber()) errs.push(T("cv_v_nonce", "nonce berbeda"));
        if (!p.gasLimit.eq(bn(u.gasLimit))) errs.push(T("cv_v_gaslimit", "gasLimit berbeda"));
        if (!p.gasPrice || !p.gasPrice.eq(bn(u.gasPrice))) errs.push(T("cv_v_gasprice", "gasPrice berbeda (wajib transaksi legacy)"));
        if (errs.length) throw new Error(TF("cv_v_rejected", "Tanda tangan ditolak: {errs}. Tanda tangani ulang di Cold Vault.", { errs: errs.join(", ") }));
    }

    // ---------------------------------------------------------------
    // MODAL AIR-GAPPED SIGNING
    // Resolve -> signedTx (hex) yang SUDAH diverifikasi cocok dengan unsignedTx.
    // Reject  -> Error (code "USER_CANCELLED" jika dibatalkan).
    // ---------------------------------------------------------------
    function requestSignature(unsignedTx) {
        return new Promise(function (resolve, reject) {
            let u;
            try { u = validateUnsigned(unsignedTx); } catch (e) { reject(e); return; }
            const payload = JSON.stringify(u);
            const ov = mkOverlay("cvSignModal", Z);
            const rows = describeTx(u).map(r => `<div class="cv-row${r[2] ? " warn" : ""}"><span>${esc(r[0])}</span><span>${esc(r[1])}</span></div>`).join("");
            ov.innerHTML = `<div class="cv-card">
                <div class="cv-head"><div class="cv-title"><i class="fa-solid fa-shield-halved"></i> ${esc(T("cv_sign_title", "Tanda Tangan Air-Gapped"))}</div><button class="cv-x" id="cvSgX">&#10005;</button></div>
                <div class="cv-sum">${rows}</div>
                <div class="cv-step"><span class="cv-n">1</span><span>${esc(T("cv_step1", "Pindai QR ini dengan Sidra Cold Vault (HP offline)"))}</span></div>
                <div class="cv-qrwrap" id="cvSgQr"></div><div class="cv-frameinfo" id="cvSgInfo"></div>
                <div class="cv-step"><span class="cv-n">2</span><span>${esc(T("cv_step2", "Setelah ditandatangani, pindai QR hasilnya"))}</span></div>
                <button class="cv-btn primary" id="cvSgScan">&#128247; ${esc(T("cv_scan_sig", "Scan QR Tanda Tangan dari Cold Vault"))}</button>
                <div class="cv-err" id="cvSgErr"></div>
                <button class="cv-btn ghost" id="cvSgCancel">${esc(T("cv_cancel", "Batal"))}</button></div>`;
            const errEl = ov.querySelector("#cvSgErr");
            let player;
            try { player = startQRPlayer(ov.querySelector("#cvSgQr"), ov.querySelector("#cvSgInfo"), payload); }
            catch (e) { ov.remove(); reject(new Error(TF("cv_err_qr_build", "Gagal membuat QR transaksi: {detail}", { detail: e.message }))); return; }

            let done = false;
            const finish = (fn, v) => { if (done) return; done = true; player.stop(); ov.remove(); dropLayer("cvSignModal"); fn(v); };
            const cancel = () => { const e = new Error(T("cv_err_cancelled", "Dibatalkan oleh pengguna")); e.code = "USER_CANCELLED"; finish(reject, e); };
            pushLayer("cvSignModal", cancel);
            ov.querySelector("#cvSgX").onclick = cancel; ov.querySelector("#cvSgCancel").onclick = cancel;
            ov.querySelector("#cvSgScan").onclick = function () {
                errEl.textContent = "";
                openColdVaultScanner(function (text) {
                    try { const hex = extractSignedHex(text); verifySigned(hex, u); finish(resolve, hex); }
                    catch (e) { errEl.textContent = e.message || String(e); }
                }, { title: T("cv_scan_sig_title", "Pindai Tanda Tangan"), hint: T("cv_scan_sig_hint", "Arahkan ke QR signedTx di layar Cold Vault") });
            };
        });
    }

    // ---------------------------------------------------------------
    // SIGNER VIRTUAL (ethers v5)
    // Membuat semua kode yang sudah ada (signer.sendTransaction, contract.transfer,
    // contract.approve, router.multicall, callStatic, estimateGas) otomatis berjalan
    // lewat alur QR: susun unsignedTx -> requestSignature -> provider.sendTransaction.
    // ---------------------------------------------------------------
    let _SignerClass = null;
    function getSignerClass() {
        if (_SignerClass) return _SignerClass;
        class ColdVaultSigner extends ethers.Signer {
            constructor(address, prov) {
                super();
                ethers.utils.defineReadOnly(this, "provider", prov);
                ethers.utils.defineReadOnly(this, "address", ethers.utils.getAddress(address));
                ethers.utils.defineReadOnly(this, "isColdVault", true);
            }
            getAddress() { return Promise.resolve(this.address); }
            signMessage() { return Promise.reject(new Error(T("cv_err_signmsg", "Cold Vault: signMessage belum didukung"))); }
            connect(prov) { return new ColdVaultSigner(this.address, prov); }

            // Menyusun unsignedTx terbaru: nonce(pending), gasPrice, gasLimit dari RPC Sidra.
            async buildUnsignedTx(tx) {
                const prov = this.provider, from = this.address;
                const net = await prov.getNetwork();
                if (Number(net.chainId) !== CHAIN_ID) throw new Error(TF("cv_err_rpc_chain", "RPC aktif bukan Sidra Chain (chainId {got}, seharusnya {want})", { got: net.chainId, want: CHAIN_ID }));
                const t = await ethers.utils.resolveProperties(tx);
                if (t.from && ethers.utils.getAddress(t.from) !== from) throw new Error(T("cv_err_from_mismatch", "Alamat pengirim tidak cocok dengan akun Cold Vault"));
                if (!t.to) throw new Error(T("cv_err_deploy", "Cold Vault: deploy kontrak tidak didukung"));
                const to = ethers.utils.getAddress(t.to);
                const value = ethers.BigNumber.from(t.value || 0);
                const data = t.data ? ethers.utils.hexlify(t.data) : "0x";
                const nonce = t.nonce != null ? ethers.BigNumber.from(t.nonce).toNumber() : await prov.getTransactionCount(from, "pending");
                const gasPrice = t.gasPrice != null ? ethers.BigNumber.from(t.gasPrice) : await prov.getGasPrice();
                let gasLimit;
                if (t.gasLimit != null) gasLimit = ethers.BigNumber.from(t.gasLimit);
                else gasLimit = (await prov.estimateGas({ from, to, value, data })).mul(120).div(100); // buffer 20%
                const hv = ethers.utils.hexValue;
                return { type: UNSIGNED_TYPE, chainId: CHAIN_ID, from, to, value: hv(value), data, nonce: hv(nonce), gasLimit: hv(gasLimit), gasPrice: hv(gasPrice) };
            }
            async signTransaction(tx) { return requestSignature(await this.buildUnsignedTx(tx)); }
            async sendTransaction(tx) {
                const unsigned = await this.buildUnsignedTx(tx);
                const signed = await requestSignature(unsigned);
                return await this.provider.sendTransaction(signed);   // siar ke Sidra Chain
            }
        }
        _SignerClass = ColdVaultSigner;
        return _SignerClass;
    }
    function getSigner(address) {
        const addr = address || (getActiveColdWallet() || {}).address;
        if (!addr) throw new Error(T("cv_err_no_active", "Tidak ada akun Cold Vault yang aktif"));
        const prov = getProvider();
        if (!prov) throw new Error(T("cv_err_no_provider", "Provider belum siap"));
        const C = getSignerClass();
        return new C(addr, prov);
    }

    // ---------------------------------------------------------------
    // EXPORT
    // ---------------------------------------------------------------
    window.COLD_VAULT_BRIDGE = {
        version: "1.0.0", CHAIN_ID,
        renderQR, showQRModal, buildFrames,
        openScanner: openColdVaultScanner,
        parseScanned, promptSaveScanned, saveColdVaultWallet,
        isColdVaultWallet, getActiveColdWallet, isActiveCold,
        requestSignature, getSigner, verifySigned, describeTx
    };
    function _labelScanBtn() { const b = $("btnScanAddrQR"); if (b) { const l = T("cv_scan_qr_addr", "Scan QR alamat"); b.setAttribute("aria-label", l); b.title = l; } }
    document.addEventListener("DOMContentLoaded", _labelScanBtn);
    window.addEventListener("load", _labelScanBtn);
    const _prevApplyLang = window.applyLang;
    if (typeof _prevApplyLang === "function" && !window._cvApplyLangHooked) {
        window._cvApplyLangHooked = true;
        window.applyLang = function () { const r = _prevApplyLang.apply(this, arguments); _labelScanBtn(); return r; };
    }
    window.openColdVaultScanner = openColdVaultScanner;
    window.coldVaultScanForAddress = coldVaultScanForAddress;
    window.coldVaultConnectFromManager = coldVaultConnectFromManager;

})();

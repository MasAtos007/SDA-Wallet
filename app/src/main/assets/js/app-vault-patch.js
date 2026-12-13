// =====================================
// APP-VAULT-PATCH.JS  -  v2 PATCH
// [FIX-A] walletSelect change: pakai refreshAll bukan autoRefreshIfNeeded
// [FIX-B] window.onload: refreshAll setelah unlock selesai
// [FIX-C] _executeReset: hapus SEMUA cache saldo dari localStorage
// [FIX-D] cegah duplikat wallet saat sync (prioritas pk > cold-vault > watch)
// [FIX-E] type "cold-vault" TIDAK diblok Send/Swap/LP (hanya "watch" yang diblok)
// =====================================

window.onload = async () => {

    isNewDay?.();

    // --- LANGUAGE ---------------------------------------
    const savedLang = localStorage.getItem("lang") || "id";
    window.CURRENT_LANG = savedLang;
    if (typeof applyLang === "function") applyLang();

    document.querySelectorAll(".lang-item").forEach(el => el.classList.remove("active"));
    document.querySelector(`[data-lang-select="${savedLang}"]`)?.classList.add("active");

    // --- SPLASH -----------------------------------------
setTimeout(() => {
    const splash = document.getElementById("splash");
    if (!splash) return;

    splash.style.transition = "opacity 1s ease";
    splash.style.opacity = "0";

    setTimeout(() => {
        splash.remove();
    }, 1000);

}, 3000);

    // --- ROUTING ----------------------------------------

    // 1. Vault belum ada -> onboarding
    if (!vault.exists()) {
        setTimeout(() => showWelcomeScreen(), 1400);
        return;
    }

    // 2. Vault ada -> render UI dulu, lalu minta PIN
    safeCall("renderWallets");
    safeCall("restoreLastSelectedWallet");
    safeCall("updateActiveWalletName");
    safeCall("updateAddressUI");
    safeCall("renderAssets");
    safeCall("renderTokenSelect");
    safeCall("renderTokenTab");

    setImg("tokenLogoBalance",  "img/sda.png");
    setImg("tokenLogoDropdown", "img/sda.png");

    renderSessionStatus?.();

    // [FIX-B] Tampilkan PIN unlock, setelah unlock refreshAll otomatis
    // (refreshAll dipanggil dari wallet-session.js unlockWallet)
    setTimeout(() => {
        if (!SESSION.unlocked) showPINUnlockScreen();
    }, 1400);
};

// --- WALLET SELECT CHANGE ----------------------------------------------------
// [FIX-A] Ganti autoRefreshIfNeeded -> refreshAll agar saldo selalu fresh
// saat ganti wallet dari dropdown, bukan hanya kalau cache kosong
// -----------------------------------------------------------------------------
const _walletSelectEl = document.getElementById("walletSelect");

if (_walletSelectEl && !_walletSelectEl._patchedByVault) {
    _walletSelectEl._patchedByVault = true;

    _walletSelectEl.addEventListener("change", () => {
        const idx = _walletSelectEl.value;
        if (idx !== "" && idx !== undefined) {
            localStorage.setItem("selectedWalletIndex", String(idx));
        }

        localStorage.removeItem("txHistory");
        renderTxHistory?.();
        updateBellBadge?.();
        updateActiveWalletName?.();
        updateAddressUI?.();
        renderAssets?.();
        loadBalance?.();
        updateSendBalance?.();

        // [FIX-A] Selalu refresh saldo terkini dari blockchain
        setTimeout(() => {
            if (typeof refreshAll === "function") refreshAll();
        }, 100);
    });
}

// --- GLOBAL MODAL CLOSE -----------------------------------------------------
window.onclick = function(e) {
    document.querySelectorAll(".modal").forEach(modal => {
        if (modal.id === "walletPickerModal" || modal.id === "savedAddressModal") return; // dikelola sendiri
        if (e.target === modal) modal.style.display = "none";
    });
};

// --- SAFE HELPERS ------------------------------------------------------------
function safeCall(fnName) {
    if (typeof window[fnName] === "function") window[fnName]();
}

function setImg(id, src) {
    const el = document.getElementById(id);
    if (el) el.src = src;
}

function toggleMenu() {
    const el = document.getElementById("menuDropdown");
    if (!el) return;
    el.style.display = (el.style.display === "block") ? "none" : "block";
}

window.addEventListener("click", function(e) {
    if (!e.target.closest(".menu-wrapper")) {
        const menu = document.getElementById("menuDropdown");
        if (menu) menu.style.display = "none";
    }
});

function isNewDay() {
    const last  = localStorage.getItem("agg_last_session_day");
    const now   = new Date();
    const today = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`;
    if (last !== today) {
        localStorage.setItem("agg_last_session_day", today);
        window._sessionProfit = 0;
        localStorage.setItem("agg_session_profit", 0);
        return true;
    }
    return false;
}

// --- [FIX-C] RESET WALLET BERSIH ---------------------------------------------
// Override _executeReset dari ui-onboarding.js dengan versi yang
// hapus SEMUA cache saldo (key addr_native, addr_tokenaddr, dll)
// -----------------------------------------------------------------------------
function _executeReset() {
    // Hapus semua cache saldo terkait wallet PK
    // (key format: "0x...._native" atau "0x...._0x....")
    const keysToDelete = [];
    for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.match(/^0x[0-9a-fA-F]+_/)) {
            keysToDelete.push(k);
        }
    }
    keysToDelete.forEach(k => localStorage.removeItem(k));

    // Hapus vault & session
    vault.destroy();
    lockWallet?.();

    // Hapus semua data wallet
    localStorage.removeItem("sidra_wallets");
    localStorage.removeItem("sda_wallets");       // key alternatif
    localStorage.removeItem("selectedWalletIndex");
    localStorage.removeItem("PK_SESSION");
    localStorage.removeItem("sda_pk_wallet");
    localStorage.removeItem("PK_DELETED");
    localStorage.removeItem("txHistory");

    document.getElementById("resetConfirmBox")?.remove();

    // Re-render dropdown kosong
    renderWallets?.();

    showWelcomeScreen();
}

// --- [FIX-D] CEGAH DUPLIKAT WALLET ------------------------------------------
// Patch setWallets agar selalu deduplikasi berdasarkan address
// -----------------------------------------------------------------------------
const _origSetWallets = window.setWallets;
if (typeof _origSetWallets === "function") {
    window.setWallets = function(data) {
        // Deduplikasi per address, prioritas tipe: pk > cold-vault > watch.
        // (logika ada di storage.js -> dedupeWallets; fallback lokal kalau belum ada)
        let list = data || [];
        if (typeof window.dedupeWallets === "function") {
            list = window.dedupeWallets(list);
        } else {
            const rank = { "pk": 3, "cold-vault": 2, "watch": 1 };
            const seen = new Map();
            list.forEach(w => {
                const addr = w.address?.toLowerCase();
                if (!addr) return;
                const ex = seen.get(addr);
                if (!ex || (rank[w.type] || 0) > (rank[ex.type] || 0)) seen.set(addr, w);
            });
            list = Array.from(seen.values());
        }
        _origSetWallets(list);
    };
}


// =====================================
// [GUARD] BLOK SEND / SWAP / ADD LIQUIDITY
// UNTUK WALLET WATCH-ONLY (type === "watch")
// =====================================
function isWatchOnlyWallet() {
    const w = (typeof getSelectedWallet === "function") ? getSelectedWallet() : null;
    if (!w) return false; // tidak ada wallet -> biarkan flow lain yang handle
    // [FIX-E] HANYA "watch" yang diblok. "cold-vault" dan "pk" LOLOS:
    // cold-vault menandatangani lewat QR (COLD_VAULT_BRIDGE), tanpa signer lokal.
    return w.type === "watch";
}

function showWatchOnlyModal() {

    const lang = (window.LANG && window.LANG[window.CURRENT_LANG]) || {};
    const isRTL = window.CURRENT_LANG === "ar";

    const titleText = lang.watch_only_title || "Wallet Pantauan Saja";
    const descText  = lang.watch_only_desc  ||
        "Wallet ini hanya untuk memantau saldo. Kamu tidak bisa kirim, swap, atau tambah likuiditas karena tidak ada private key yang terhubung.";
    const btnText   = lang.watch_only_btn   || "Mengerti";

    let modal = document.getElementById("watchOnlyModal");

    if (!modal) {
        modal = document.createElement("div");
        modal.id = "watchOnlyModal";
        modal.style.cssText = `
            position: fixed; inset: 0; z-index: 99999;
            display: flex; align-items: center; justify-content: center;
            background: rgba(0,0,0,0.6);
        `;

        modal.innerHTML = `
            <div style="
                background:#14141c; color:#fff; width:88%; max-width:360px;
                border-radius:16px; padding:22px 20px; text-align:center;
                border:1px solid #ffaa0040;
            ">
                <div style="font-size:36px; margin-bottom:10px;">
                    <i class="fa-solid fa-eye" style="color:#ffaa00;"></i>
                </div>
                <div id="watchOnlyTitle" style="font-size:17px; font-weight:600; margin-bottom:8px;"></div>
                <div id="watchOnlyText" style="font-size:14px; color:#aaa; margin-bottom:20px; line-height:1.5;"></div>
                <button id="watchOnlyCloseBtn" style="
                    width:100%; padding:12px; border:none; border-radius:12px;
                    background:#ffaa00; color:#111; font-size:15px; font-weight:600;
                "></button>
            </div>
        `;

        document.body.appendChild(modal);

        modal.addEventListener("click", (e) => {
            if (e.target === modal) modal.style.display = "none";
        });
    }

    modal.dir = isRTL ? "rtl" : "ltr";

    const titleEl = document.getElementById("watchOnlyTitle");
    const textEl  = document.getElementById("watchOnlyText");
    const closeBtn = document.getElementById("watchOnlyCloseBtn");

    if (titleEl) titleEl.textContent = titleText;
    if (textEl)  textEl.textContent  = descText;
    if (closeBtn) {
        closeBtn.textContent = btnText;
        closeBtn.onclick = () => { modal.style.display = "none"; };
    }

    modal.style.display = "flex";
}

// Intercept klik di CAPTURE PHASE — dijalankan sebelum listener asli
// (openSendBtn, openSwapBtn, openLpBtn) sempat membuka modalnya.
function _guardWatchOnlyClick(e) {
    if (isWatchOnlyWallet()) {
        e.preventDefault();
        e.stopImmediatePropagation();
        showWatchOnlyModal();
    }
}

document.addEventListener("DOMContentLoaded", () => {
    ["openSendBtn", "openSwapBtn", "openLpBtn"].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.addEventListener("click", _guardWatchOnlyClick, true); // true = capture phase
    });

    // Bottom nav Send & Swap juga harus diblok kalau wallet watch-only
    const navSend = document.getElementById("navSend");
    const navSwap = document.getElementById("navSwap");
    if (navSend) navSend.addEventListener("click", _guardWatchOnlyClick, true);
    if (navSwap) navSwap.addEventListener("click", _guardWatchOnlyClick, true);
});
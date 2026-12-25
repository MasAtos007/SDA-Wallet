// =====================================================
// MODAL Z-INDEX & BACK BUTTON PATCH v5
// =====================================================

(function () {
    "use strict";

    const style = document.createElement("style");
    style.textContent = `

        /* Fix: body padding bikin modal tidak full layar di Android WebView */
        #txModal.modal {
            position: fixed !important;
            top: 0 !important;
            left: 0 !important;
            right: 0 !important;
            bottom: 0 !important;
            width: 100vw !important;
            height: 100vh !important;
            max-width: 100vw !important;
            margin: 0 !important;
        }

        /* Modal overlay lain: inset 0 tapi bukan full height (bottom sheet) */
        #txDetailModal,
        #sendSuccessModal,
        #swapSuccessModal,
        #swapConfirmModal,
        #sendConfirmModal {
            position: fixed !important;
            top: 0 !important;
            left: 0 !important;
            right: 0 !important;
            bottom: 0 !important;
            width: 100vw !important;
            max-width: 100vw !important;
            margin: 0 !important;
            height: auto !important;
        }


        /* RPC badge: turunkan saat txModal terbuka */
        #_fetchFloatBadge {
            transition: opacity .2s;
        }
        #txModal.modal.show {
            /* txModal terbuka: sembunyikan RPC badge via JS */
        }


        /* =============================================
           4 modal sukses/konfirm di atas bottom-nav
        ============================================= */
        #sendSuccessModal,
        #swapSuccessModal,
        #swapConfirmModal,
        #sendConfirmModal {
            z-index: 100010 !important;
        }

        /* txDetailModal fix */
        #txDetailModal {
            position: fixed !important;
            inset: 0 !important;
            z-index: 100010 !important;
            display: none;
            background: rgba(0,0,0,0.72) !important;
            align-items: flex-end !important;
            justify-content: center !important;
            padding: 0 !important;
        }
        #txDetailModal.show { display: flex !important; }
        #txDetailModal .ssm-sheet {
            max-height: 90vh !important;
            overflow-y: auto !important;
            padding-bottom: calc(80px + env(safe-area-inset-bottom, 0px)) !important;
        }
        #txDetailModal .ssm-btn-done {
            margin-bottom: 0 !important;
            width: 100% !important;
        }

        /* sendSuccessModal fix */
        #sendSuccessModal .ssm-sheet {
            max-height: 90vh !important;
            overflow-y: auto !important;
            padding-bottom: calc(80px + env(safe-area-inset-bottom, 0px)) !important;
        }
        .ssm-btn-done {
            margin-bottom: 0 !important;
            width: 100% !important;
        }

        /* =============================================
           TX HISTORY MODAL - full layar premium
        ============================================= */
        #txModal.modal {
            position: fixed !important;
            inset: 0 !important;
            background: rgba(0,0,0,0.65) !important;
            display: none;
            align-items: flex-end !important;
            justify-content: center !important;
            padding: 0 !important;
            z-index: 10000 !important;
        }
        #txModal.modal.show { display: flex !important; }

        /* Container full layar dari bawah */
        #txModal .modal-content {
            background: #111 !important;
            width: 100% !important;
            max-width: 100% !important;
            height: 100vh !important;
            max-height: none !important;
            padding: 0 !important;
            border-radius: 0 !important;
            overflow: hidden !important;
            overflow-y: unset !important;
            animation: txModalSlideUp .3s cubic-bezier(.32,1,.32,1) !important;
            display: flex !important;
            flex-direction: column !important;
            box-shadow: 0 -8px 40px rgba(0,0,0,0.6) !important;
        }
        @keyframes txModalSlideUp {
            from { transform: translateY(100%); opacity: 0; }
            to   { transform: translateY(0);    opacity: 1; }
        }

        #txModal .modal-content::before { display: none !important; }

        /* Sticky top: header + filter */
        #txModal .tx-sticky-top {
            flex-shrink: 0 !important;
            background: #111 !important;
        }

        /* Header */
        #txModal .modal-header {
            display: flex !important;
            justify-content: space-between !important;
            align-items: center !important;
            padding: 12px 16px !important;
            border-bottom: 1px solid #1f1f1f !important;
            margin-bottom: 0 !important;
            position: static !important;
        }
        #txModal .modal-header span {
            font-weight: 600 !important;
            font-size: 15px !important;
            color: #fff !important;
        }

        /* Close button - BUKAN full width */
        #txModal .modal-close {
            width: 32px !important;
            height: 32px !important;
            min-width: unset !important;
            max-width: 32px !important;
            flex: 0 0 32px !important;
            display: flex !important;
            align-items: center !important;
            justify-content: center !important;
            background: #1a1e28 !important;
            border: none !important;
            border-radius: 50% !important;
            color: #666 !important;
            font-size: 14px !important;
            cursor: pointer !important;
            padding: 0 !important;
        }

        /* Filter tabs */
        #txModal .tx-filter-tabs,
        #txFilterTabs {
            display: flex !important;
            flex-direction: row !important;
            flex-wrap: nowrap !important;
            overflow-x: auto !important;
            overflow-y: hidden !important;
            gap: 6px !important;
            padding: 10px 12px !important;
            background: #111 !important;
            border-bottom: 1px solid #1f1f1f !important;
            scrollbar-width: none !important;
            box-sizing: border-box !important;
            position: static !important;
            width: 100% !important;
        }
        #txModal .tx-filter-tabs::-webkit-scrollbar,
        #txFilterTabs::-webkit-scrollbar { display: none !important; }

        /* Filter buttons */
        #txModal .tx-filter-tab,
        #txFilterTabs .tx-filter-tab {
            flex: 0 0 auto !important;
            display: inline-flex !important;
            align-items: center !important;
            justify-content: center !important;
            width: auto !important;
            min-width: unset !important;
            max-width: unset !important;
            height: auto !important;
            padding: 6px 14px !important;
            border-radius: 20px !important;
            border: 1px solid #2a2a2a !important;
            background: #1a1a1a !important;
            color: #888 !important;
            font-size: 12px !important;
            font-weight: 500 !important;
            white-space: nowrap !important;
            line-height: normal !important;
            cursor: pointer !important;
        }
        #txModal .tx-filter-tab.active,
        #txFilterTabs .tx-filter-tab.active {
            background: #ff7a00 !important;
            border-color: #ff7a00 !important;
            color: #fff !important;
        }

        /* Scroll area */
        #txHistoryList {
            flex: 1 !important;
            overflow-y: auto !important;
            padding: 12px !important;
            -webkit-overflow-scrolling: touch !important;
        }
        
        
    `;
    document.head.appendChild(style);

    // ------------------------------------------------
    // ANDROID BACK BUTTON
    // ------------------------------------------------
    const byId = (id) => document.getElementById(id);
    const click = (sel) => () => document.querySelector(sel)?.click();
    const call = (name, id) => () => typeof window[name] === "function" ? window[name]() : hide(byId(id));

    // Cara menutup khusus. Modal yang tidak terdaftar di sini disembunyikan oleh hide().
    const CLOSERS = {
        sidraP2P:           () => window.backSidraP2P?.(),
        txDetailModal:      call("closeTxDetail", "txDetailModal"),
        txModal:            call("closeTxModal", "txModal"),
        swapSuccessModal:   call("closeSwapSuccessModal", "swapSuccessModal"),
        sendSuccessModal:   call("closeSendSuccessModal", "sendSuccessModal"),
        swapConfirmModal:   call("_closeSwapConfirm", "swapConfirmModal"),
        sendConfirmModal:   call("closeSendConfirm", "sendConfirmModal"),
        confirmModal:       call("closeConfirmModal", "confirmModal"),
        qrModal:            call("closeQRModal", "qrModal"),
        receiveModal:       call("closeReceiveModal", "receiveModal"),
        walletPickerModal:  call("closeWalletPicker", "walletPickerModal"),
        walletModal:        call("closeWalletSetting", "walletModal"),
        shareAppModal:      call("closeShareAppModal", "shareAppModal"),
        pkGlobalModal:      call("closePKModal", "pkGlobalModal"),
        lpModal:            click("#closeLpModal"),
        swapModal:          () => { hide(byId("swapModal")); window.setBottomNavActive?.("navHome"); },
        sendModal:          () => { hide(byId("sendModal")); window.setBottomNavActive?.("navHome"); },
        // Lewat tombol Batal / latar agar permintaan yang menunggu ikut dibatalkan
        "sidra-modal-overlay": () => byId("sidra-modal-overlay")?.click(),
        "sbr-perm-overlay":    () => byId("sbr-perm-overlay")?.click(),
        lpCollectConfirmModal: click("#cancelCollectBtn"),
        lpRemoveConfirmModal:  click("#cancelRemoveBtn"),
        lpConfirmModal:        click("#cancelLPBtn"),
        updateModal:           click("#updateLaterBtn"),
    };
    // Dibuat ulang setiap dibuka, jadi aman dihapus
    const REMOVE = ["tokenPopup", "aggCandidateModal", "accountDetailBox", "renameAccountBox",
        "deleteAccountBox", "resetConfirmBox", "swapFailModal", "insufficientBalanceModal"];
    const OTHERS = ["watchOnlyModal", "promptModal", "savedAddressModal",
        "lpCollectSuccessModal", "lpRemoveSuccessModal", "lpSuccessModal"];
    // Sedang memproses transaksi: back ditahan
    const BUSY = ["swapLoadingOverlay", "lpLoadingOverlay", "sendProcessModal"];
    const IDS = [...new Set([...Object.keys(CLOSERS), ...REMOVE, ...OTHERS, ...BUSY])];

    function isVisible(el) {
        if (!el || !el.getClientRects().length) return false;
        const cs = getComputedStyle(el);
        return cs.visibility !== "hidden" && cs.pointerEvents !== "none";
    }

    function hide(el) {
        if (!el) return;
        el.classList.remove("show");
        if (isVisible(el)) el.style.display = "none";
        document.body.style.overflow = "";
    }

    // Modal paling atas: z-index terbesar, jika sama yang terakhir di DOM
    function topModal() {
        const z = (el) => parseInt(getComputedStyle(el).zIndex, 10) || 0;
        return IDS.map(byId).filter(isVisible).sort((a, b) =>
            z(a) - z(b) || (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1)
        ).pop();
    }

    window._handleAndroidBack = function () {
        const top = topModal();

        const onboard = byId("onboardingOverlay");
        if (isVisible(onboard) && (!top || (parseInt(getComputedStyle(onboard).zIndex, 10) || 0) >= (parseInt(getComputedStyle(top).zIndex, 10) || 0))) {
            const screen = window._onboardState?.screen;
            const closable = ["WALLET_MANAGE", "IMPORT_CHOICE", "IMPORT_PHRASE", "IMPORT_PK",
                "ADD_ACCOUNT", "IMPORT_EXT", "SET_PIN", "SUCCESS"];
            // Layar kunci PIN / welcome: jangan ditutup, biarkan app di-minimize
            if (screen === "PIN_UNLOCK" || screen === "WELCOME" ||
                (!window.SESSION?.unlocked && !closable.includes(screen))) return false;
            window._hideOnboarding?.();
            return true;
        }

        if (!top) return false;
        if (BUSY.includes(top.id)) return true;
        try {
            if (CLOSERS[top.id]) CLOSERS[top.id]();
            else if (REMOVE.includes(top.id)) top.remove();
            else hide(top);
        } catch (e) {
            hide(top);
        }
        return true;
    };

    // Fallback closeSendSuccessModal
    document.addEventListener("DOMContentLoaded", () => {
        if (typeof window.closeSendSuccessModal === "undefined") {
            window.closeSendSuccessModal = function () {
                const el = document.getElementById("sendSuccessModal");
                if (!el) return;
                el.classList.remove("show");
                el.style.display = "none";
                document.body.style.overflow = "";
            };
        }
    });

})();


// ------------------------------------------------
// FIX: Sembunyikan RPC badge saat txModal terbuka
// ------------------------------------------------
(function() {
    function getBadge() { return document.getElementById("_fetchFloatBadge"); }

    function hideBadge() {
        const b = getBadge();
        if (b) b.style.display = "none";
    }
    function showBadge() {
        const b = getBadge();
        if (b) b.style.display = "";
    }

    function observeTxModal() {
        const modal = document.getElementById("txModal");
        if (!modal) { setTimeout(observeTxModal, 500); return; }

        new MutationObserver(() => {
            modal.classList.contains("show") ? hideBadge() : checkAndShowBadge();
        }).observe(modal, { attributes: true, attributeFilter: ["class"] });
    }

    function observeOnboarding() {
        const el = document.getElementById("onboardingOverlay");
        if (!el) { setTimeout(observeOnboarding, 500); return; }

        new MutationObserver(() => {
            el.style.display !== "none" ? hideBadge() : checkAndShowBadge();
        }).observe(el, { attributes: true, attributeFilter: ["style"] });
    }

    function checkAndShowBadge() {
        const txModal = document.getElementById("txModal");
        const onboard = document.getElementById("onboardingOverlay");
        const txOpen  = txModal?.classList.contains("show");
        const obOpen  = onboard?.style.display !== "none";
        if (!txOpen && !obOpen) showBadge();
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", () => { observeTxModal(); observeOnboarding(); });
    } else {
        observeTxModal();
        observeOnboarding();
    }
})();


// ------------------------------------------------
// FIX: Toast tertutup bottom-nav
// ------------------------------------------------
(function() {
    const s = document.createElement("style");
    s.textContent = `
        #toast {
            bottom: calc(64px + 16px + env(safe-area-inset-bottom, 0px)) !important;
            z-index: 999999 !important;
            left: 50% !important;
            transform: translateX(-50%) !important;
            white-space: nowrap !important;
        }
        .toast {
            bottom: calc(64px + 16px + env(safe-area-inset-bottom, 0px)) !important;
            z-index: 999999 !important;
        }
    `;
    document.head.appendChild(s);
})();


// ------------------------------------------------
// FIX: Wallet Manager header tidak bentrok RPC badge
// ------------------------------------------------
(function() {
    const s = document.createElement("style");
    s.textContent = `
        /* Onboarding overlay: beri padding-top agar tidak tertutup RPC badge */
        #onboardingOverlay {
            padding-top: env(safe-area-inset-top, 0px) !important;
        }
        /* Header wallet manager: padding kanan agar tidak bentrok RPC */
        #onboardingOverlay > div > div:first-child {
            padding-right: 70px !important;
            box-sizing: border-box !important;
        }
    `;
    document.head.appendChild(s);
})();
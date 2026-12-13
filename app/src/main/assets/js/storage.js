// ==========================
// STORAGE CORE (FIXED)
// ==========================
const KEY = "sda_wallets";

// ==========================
// TIPE WALLET + PRIORITAS DEDUP
// pk (full access) > cold-vault (air-gapped, tanda tangan via QR) > watch (pantau saja)
// ==========================
window.WALLET_TYPE_RANK = { "pk": 3, "cold-vault": 2, "watch": 1 };

function isColdVaultWallet(w){
    return !!w && w.type === "cold-vault";
}

// Satu address = satu entri. Yang tipenya berprioritas lebih tinggi menang,
// sehingga "cold-vault" TIDAK terhapus oleh entri "watch" dengan address sama.
function dedupeWallets(list){
    const rank = window.WALLET_TYPE_RANK;
    const seen = new Map();
    (list || []).forEach(w => {
        const addr = w && w.address ? String(w.address).toLowerCase() : "";
        if(!addr) return;
        const ex = seen.get(addr);
        if(!ex || (rank[w.type] || 0) > (rank[ex.type] || 0)) seen.set(addr, w);
    });
    return Array.from(seen.values());
}
window.dedupeWallets = dedupeWallets;
window.isColdVaultWallet = isColdVaultWallet;

// ==========================
// GET WALLET
// ==========================
function getWallets(){
    try {
        return JSON.parse(localStorage.getItem(KEY)) || [];
    } catch {
        return [];
    }
}

// ==========================
// SAVE WALLET
// ==========================
function setWallets(data){
    // type "cold-vault" disimpan apa adanya; hanya duplikat address yang dibuang (lihat dedupeWallets)
    localStorage.setItem(KEY, JSON.stringify(dedupeWallets(data)));
}

// ==========================
// GET ACTIVE INDEX SAFE
// ==========================
function getActiveIndex(){
    const el = document.getElementById("walletSelect");
    if(!el) return 0;
    return parseInt(el.value || "0");
}

// ==========================
// GET SELECTED WALLET (FIX UTAMA)
// ==========================
function getSelectedWallet(){
    const wallets = getWallets();
    const i = getActiveIndex();
    return wallets[i] || null;
}

// ==========================
// RENDER WALLET DROPDOWN (FIXED TOTAL)
// ==========================
function renderWallets(){

    const select = document.getElementById("walletSelect");
    if(!select) return;

    const wallets = getWallets();

    let currentIndex = parseInt(select.value);

    select.innerHTML = "";

    wallets.forEach((w, i) => {

        const opt = document.createElement("option");

        opt.value = String(i);

        // ==========================
        // LABEL
        // ==========================
        const name = w.name || ("Wallet " + (i + 1));
        opt.textContent = name;

        // ==========================
        // TYPE FLAG (PENTING)
        // ==========================
        opt.dataset.type = w.type || "watch";

        select.appendChild(opt);
    });

    // EMPTY STATE
    if(wallets.length === 0){

        select.value = "";

        const addrEl = document.getElementById("showAddress");
        if(addrEl) addrEl.textContent = "-";

        const balEl = document.getElementById("balance");
        if(balEl) balEl.textContent = "0.00 SDA";

        window.selectedToken = "native";

        updateActiveWalletName?.();
        return;
    }

    if(isNaN(currentIndex) || currentIndex >= wallets.length){
        currentIndex = wallets.length - 1;
    }

    select.value = String(currentIndex);

    updateActiveWalletName?.();
    updateAddressUI?.();
    loadBalance?.();
}
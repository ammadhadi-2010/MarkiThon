const INV_CROCKERY_KEYS = ['crockery', 'steel bartan', 'steelware', 'kitchen ware', 'dinner sets', 'glassware', 'serveware'];

function crockerySpecLabel(product) {
    if (!product) return '';
    const cat = String(product.category || '').toLowerCase();
    const sub = String(product.subCategory || '').toLowerCase();
    const hit = INV_CROCKERY_KEYS.some((key) => cat === key || sub === key || cat.includes(key) || sub.includes(key));
    if (!hit) return '';
    return [product.packType, product.material, product.piecesPerSet ? (product.piecesPerSet + ' pcs/set') : '']
        .filter(Boolean).join(' · ');
}

function isInvCrockery() {
    const cat = String(document.getElementById('invCategory')?.value || '').toLowerCase();
    const sub = String(document.getElementById('invSubCategory')?.value || '').toLowerCase();
    return INV_CROCKERY_KEYS.some((key) => cat === key || sub === key || cat.includes(key) || sub.includes(key));
}

function applyInvCrockeryMode() {
    const crockery = isInvCrockery();
    const wrap = document.getElementById('invCrockeryWrap');
    const fabric = document.getElementById('invFabricWrap');
    if (wrap) wrap.hidden = !crockery;
    if (!crockery) return;
    if (fabric) fabric.hidden = true;
    const sheet = document.getElementById('invBedsheetWrap');
    const blanket = document.getElementById('invBlanketWrap');
    if (sheet) sheet.hidden = true;
    if (blanket) blanket.hidden = true;
    const pack = document.getElementById('invPackType');
    const unit = pack && pack.value ? pack.value : 'Piece';
    if (typeof fillInvSelect === 'function') {
        fillInvSelect('invUnit', ['Piece', 'Set', 'Dozen', 'Carton', 'Pcs'], unit);
    }
    const unitEl = document.getElementById('invUnit');
    if (unitEl && pack) unitEl.value = pack.value === 'Piece' ? 'Piece' : pack.value;
    if (typeof paintInvConvert === 'function') paintInvConvert();
}

function fillInvCrockeryFields(product) {
    applyInvCrockeryMode();
    if (!isInvCrockery()) return;
    const pack = document.getElementById('invPackType');
    const pieces = document.getElementById('invPiecesPerSet');
    const material = document.getElementById('invCrockeryMaterial');
    const total = document.getElementById('invBreakageTotal');
    const add = document.getElementById('invBreakageAdd');
    if (pack) pack.value = product.packType || 'Piece';
    if (pieces) pieces.value = product.piecesPerSet || '';
    if (material) material.value = product.material || 'Stainless Steel';
    if (total) total.value = Number(product.breakageQty) || 0;
    if (add) add.value = 0;
    applyInvCrockeryMode();
}

function invCrockeryPayload() {
    if (!isInvCrockery()) return {};
    return {
        packType: document.getElementById('invPackType')?.value || 'Piece',
        piecesPerSet: document.getElementById('invPiecesPerSet')?.value || '',
        material: document.getElementById('invCrockeryMaterial')?.value || 'Stainless Steel'
    };
}

async function saveInvBreakage(productId) {
    const qty = Number(document.getElementById('invBreakageAdd')?.value) || 0;
    if (!(qty > 0) || !productId) return;
    const data = await api.post('/api/products/' + encodeURIComponent(productId) + '/breakage', { qty });
    showToast(data.message || 'Breakage recorded.');
    const add = document.getElementById('invBreakageAdd');
    if (add) add.value = 0;
}

function bindInvCrockery() {
    const cat = document.getElementById('invCategory');
    const sub = document.getElementById('invSubCategory');
    const pack = document.getElementById('invPackType');
    if (cat && !cat.dataset.crockeryBound) {
        cat.dataset.crockeryBound = '1';
        cat.addEventListener('change', applyInvCrockeryMode);
    }
    if (sub && !sub.dataset.crockeryBound) {
        sub.dataset.crockeryBound = '1';
        sub.addEventListener('change', applyInvCrockeryMode);
    }
    if (pack && !pack.dataset.crockeryBound) {
        pack.dataset.crockeryBound = '1';
        pack.addEventListener('change', applyInvCrockeryMode);
    }
}

function recvQrSlipRows() {
    const info = typeof lastRecvLabels !== 'undefined' ? lastRecvLabels : null;
    if (!info) return [];
    const sets = (info.variants && info.variants.length)
        ? info.variants
        : [{ sku: info.sku, color: '', qty: 1, thaan: 1, productTitle: info.title, retail: info.price }];
    return sets.map((row, index) => {
        const color = String(row.color || '').trim();
        const title = String(row.productTitle || info.title || 'Item').trim();
        const copies = Math.min(40, Math.max(1, Number(row.thaan || row.qty) || 1));
        let sku = String(row.sku || info.sku || '').trim();
        if (!sku && Array.isArray(productsCache) && row.productId) {
            const hit = productsCache.find((p) => String(p.id) === String(row.productId));
            sku = String((hit && hit.sku) || '').trim();
        }
        return {
            id: String(row.productId || row.sku || index),
            title: (title + (color && color !== 'Default' ? ' · ' + color : '')).slice(0, 48),
            sku,
            retailPrice: Number(row.retail != null ? row.retail : info.price) || 0,
            copies
        };
    }).filter((row) => row.title);
}

function openRecvQrSlipPicker() {
    const rows = recvQrSlipRows();
    if (!rows.length) {
        return showToast('Save a stock receipt before printing QR slips.');
    }
    if (typeof openQrSlipModalWithRows !== 'function') {
        return showToast('QR slip printer is not ready.');
    }
    openQrSlipModalWithRows(rows);
}

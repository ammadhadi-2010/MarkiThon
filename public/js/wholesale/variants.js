function applyWsLineColor(index, productId) {
    const product = (productsCache || []).find((p) => String(p.id) === String(productId));
    const line = wsLines[index];
    if (!line) return;
    if (!product) {
        line.color = productId;
        return;
    }
    const next = typeof wsLineFromProduct === 'function' ? wsLineFromProduct(product) : null;
    if (!next) return;
    next.qty = line.qty;
    wsLines[index] = next;
    renderWsLines();
}

function searchWsProducts(q) {
    const hits = document.getElementById('wsHits');
    const term = typeof rtNorm === 'function' ? rtNorm(q) : String(q || '').trim().toLowerCase();
    if (!term) {
        hits.hidden = true;
        return;
    }
    const pool = typeof posSellableRows === 'function'
        ? posSellableRows(productsCache)
        : shopInventory(productsCache).filter((p) => Number(p.stockMeters) > 0);
    const rows = pool.filter((p) =>
        (typeof posSearchBlob === 'function' ? posSearchBlob(p) : [p.title, p.sku, p.barcode, p.brand, p.color])
            .some((v) => String(v || '').toLowerCase().includes(term))
    ).slice(0, 20);
    hits.innerHTML = rows.map((p) => (
        typeof posHitButtonHtml === 'function'
            ? posHitButtonHtml(p, 'data-wsadd')
            : `<button type="button" data-wsadd="${p.id}">${escapeHtml(p.title)}</button>`
    )).join('') || '<button type="button">No matches</button>';
    hits.hidden = false;
}

function bindWsPosVariants() {
    const lines = document.getElementById('wsRows');
    if (!lines || lines.dataset.colorBound) return;
    lines.dataset.colorBound = '1';
    lines.addEventListener('change', (event) => {
        const color = event.target.closest('[data-wscolor]');
        if (color) {
            applyWsLineColor(Number(color.dataset.wscolor), color.value);
            return;
        }
        const design = event.target.closest('[data-wsdesign]');
        if (design && wsLines[Number(design.dataset.wsdesign)]) {
            wsLines[Number(design.dataset.wsdesign)].design = design.value;
            return;
        }
        const size = event.target.closest('[data-wssize]');
        if (size && wsLines[Number(size.dataset.wssize)]) {
            wsLines[Number(size.dataset.wssize)].size = size.value;
        }
    });
}

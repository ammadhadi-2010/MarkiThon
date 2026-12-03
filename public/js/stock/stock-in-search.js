function siApplyProduct(row, product) {
    if (!row || !product) return;
    const key = String(product.title || '').trim().toLowerCase();
    const pack = (productsCache || []).filter((p) =>
        String(p.title || '').trim().toLowerCase() === key
    );
    const base = pack.find((p) => !p.color) || product;
    row.querySelector('.si-product-id').value = base.id;
    row.querySelector('.si-search').value = `${base.title} (${base.sku || 'No SKU'})`;
    const rate = row.querySelector('.si-rate');
    const ws = row.querySelector('.si-wholesale');
    const rt = row.querySelector('.si-retail');
    const min = row.querySelector('.si-min');
    const empty = typeof recvEmptyIfZero === 'function' ? recvEmptyIfZero : String;
    if (rate && !rate.value) rate.value = empty(base.purchasePrice);
    if (ws && !ws.value) ws.value = empty(base.wholesalePrice);
    if (rt && !rt.value) rt.value = empty(base.retailPrice);
    if (min && !min.value) min.value = empty(base.minSellingRate);
    const buy = row.querySelector('.si-buy-unit');
    const sell = row.querySelector('.si-sell-unit');
    if (buy) buy.value = base.stockUnit || buy.value;
    if (sell) sell.value = base.sellUnit || base.stockUnit || sell.value;
    const first = document.getElementById('recvProductId');
    if (first && !first.value) first.value = base.id;
    row.querySelector('.si-hits').hidden = true;
    if (typeof siPaintRow === 'function') siPaintRow(row);
    if (typeof siPaintTotals === 'function') siPaintTotals();
}

function siSearchProducts(row, q) {
    const hits = row.querySelector('.si-hits');
    const term = String(q || '').toLowerCase().trim();
    if (!term) {
        hits.hidden = true;
        return;
    }
    const seen = new Set();
    const list = (typeof shopInventory === 'function' ? shopInventory(productsCache) : productsCache || []);
    const rows = list.filter((p) => {
        const hit = [p.title, p.sku, p.barcode, p.brand]
            .some((v) => String(v || '').toLowerCase().includes(term));
        if (!hit) return false;
        const key = String(p.title || '').trim().toLowerCase();
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
    }).slice(0, 8);
    hits.innerHTML = rows.map((p) =>
        `<button type="button" data-si-pick="${p.id}">${escapeHtml(p.title)} · ${escapeHtml(p.sku || 'No SKU')}</button>`
    ).join('') || '<button type="button">No catalog matches</button>';
    hits.hidden = false;
}

function bindStockInSearch() {
    const root = document.getElementById('siRows');
    if (!root || root.dataset.searchBound) return;
    root.dataset.searchBound = '1';
    root.addEventListener('input', (event) => {
        if (!event.target.classList.contains('si-search')) return;
        const row = event.target.closest('[data-si-row]');
        row.querySelector('.si-product-id').value = '';
        siSearchProducts(row, event.target.value);
    });
    root.addEventListener('click', (event) => {
        const pick = event.target.closest('[data-si-pick]');
        if (!pick) return;
        const row = pick.closest('[data-si-row]');
        const product = (productsCache || []).find((p) => String(p.id) === String(pick.dataset.siPick));
        if (product) siApplyProduct(row, product);
    });
}

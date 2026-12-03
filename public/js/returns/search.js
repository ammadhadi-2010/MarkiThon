function retNorm(value) {
    return String(value || '').trim().toLowerCase();
}

function searchRetProducts(q) {
    const hits = document.getElementById('retHits');
    const term = retNorm(q);
    if (!term) {
        hits.hidden = true;
        return;
    }
    const pool = typeof shopInventory === 'function' ? shopInventory(productsCache) : (productsCache || []);
    const rows = pool.filter((p) =>
        [p.title, p.sku, p.barcode, p.brand, p.color].some((v) => retNorm(v).includes(term))
    ).slice(0, 20);
    hits.innerHTML = rows.map((p) =>
        `<button type="button" data-retadd="${p.id}">${escapeHtml(p.title)} · ${escapeHtml(p.sku || 'No SKU')} · ${escapeHtml(p.color || 'No color')}</button>`
    ).join('') || '<button type="button">No matches</button>';
    hits.hidden = false;
}

async function searchRetBills(q) {
    const hits = document.getElementById('retBillHits');
    const term = String(q || '').trim();
    if (!term) {
        hits.hidden = true;
        return;
    }
    try {
        const bills = await api.get(`/api/returns/bills?q=${encodeURIComponent(term)}`);
        const list = Array.isArray(bills) ? bills : [];
        hits.innerHTML = list.map((b) =>
            `<button type="button" data-retbill="${b.id}">${escapeHtml(b.billNumber)} · ${escapeHtml(b.customerName)} · Rs. ${Number(b.grandTotal || 0).toLocaleString()}</button>`
        ).join('') || '<button type="button">No bills found</button>';
        hits.dataset.json = JSON.stringify(list);
        hits.hidden = false;
    } catch (error) {
        showToast(error.message);
    }
}

function bindRetSearch() {
    document.getElementById('retSearch')?.addEventListener('input', (e) => searchRetProducts(e.target.value));
    document.getElementById('retHits')?.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-retadd]');
        if (!btn) return;
        const product = (productsCache || []).find((p) => String(p.id) === String(btn.dataset.retadd));
        if (product) addRetLine(product);
        document.getElementById('retHits').hidden = true;
        document.getElementById('retSearch').value = '';
    });
    let timer = 0;
    document.getElementById('retBillSearch')?.addEventListener('input', (e) => {
        clearTimeout(timer);
        timer = setTimeout(() => searchRetBills(e.target.value), 220);
    });
    document.getElementById('retBillHits')?.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-retbill]');
        if (!btn) return;
        let list = [];
        try { list = JSON.parse(document.getElementById('retBillHits').dataset.json || '[]'); } catch (err) { list = []; }
        const bill = list.find((row) => String(row.id) === String(btn.dataset.retbill));
        if (bill) applyRetBill(bill);
        document.getElementById('retBillHits').hidden = true;
    });
}

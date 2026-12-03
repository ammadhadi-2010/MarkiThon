let retLines = [];
let retSettings = {
    autoRestock: true,
    requireBillNo: false,
    printOnSave: false,
    defaultRefund: 'Cash',
    reasons: ['Damaged', 'Wrong size / color', 'Customer changed mind', 'Excess purchase', 'Other']
};

function retLineFromProduct(product, extra) {
    const more = extra && typeof extra === 'object' ? extra : {};
    return {
        productId: product.id || product.productId,
        title: product.title || 'Product',
        sku: product.sku || '',
        color: product.color || '',
        design: product.design || '',
        size: more.size || '',
        imageUrl: product.imageUrl || '',
        qty: Number(more.qty != null ? more.qty : more.quantity) || 1,
        rate: Number(more.rate != null ? more.rate : product.retailPrice) || 0,
        sellUnit: product.sellUnit || product.stockUnit || 'Meter'
    };
}

function retTotals() {
    const grand = retLines.reduce((sum, line) => sum + (Number(line.qty) || 0) * (Number(line.rate) || 0), 0);
    const el = document.getElementById('retGrand');
    if (el) el.textContent = grand.toLocaleString();
    return grand;
}

function retRowHtml(line, index) {
    const total = ((Number(line.qty) || 0) * (Number(line.rate) || 0)).toLocaleString();
    return `<article class="ret-row" data-ret-row="${index}">
        <span class="ret-row-no">${index + 1}</span>
        <div class="ret-row-body">
            <strong>${escapeHtml(line.title)}</strong>
            <span class="sku-badge">${escapeHtml(line.sku || 'No SKU')}</span>
            <span class="ret-meta">${escapeHtml([line.color, line.design].filter(Boolean).join(' · ') || '—')}</span>
            <div class="ret-fields">
                <div class="field"><label>Qty</label>
                    <input class="ret-qty" data-retqty="${index}" type="number" min="0.01" step="0.01"
                        value="${line.qty}" autocomplete="off"></div>
                <div class="field"><label>Rate</label>
                    <input class="ret-rate" data-retrate="${index}" type="number" min="0" step="0.01"
                        value="${line.rate || ''}" autocomplete="off"></div>
                <div class="field"><label>Total</label>
                    <input class="ret-line-total" value="${total}" readonly tabindex="-1"></div>
            </div>
        </div>
        <button type="button" class="ghost" data-retremove="${index}" title="Remove">🗑</button>
    </article>`;
}

function renderRetLines() {
    const root = document.getElementById('retRows');
    if (!root) return;
    if (!retLines.length) {
        root.innerHTML = '<p class="wl-hint">Search an original bill or a product to add return lines.</p>';
    } else {
        root.innerHTML = retLines.map((line, i) => retRowHtml(line, i)).join('');
    }
    retTotals();
}

function addRetLine(product, extra) {
    const line = retLineFromProduct(product, extra);
    const existing = retLines.find((row) => String(row.productId) === String(line.productId)
        && String(row.color || '') === String(line.color || ''));
    if (existing) existing.qty = (Number(existing.qty) || 0) + (Number(line.qty) || 1);
    else retLines.push(line);
    renderRetLines();
}

function applyRetBill(bill) {
    document.getElementById('retBillId').value = bill.id || '';
    document.getElementById('retBillNo').value = bill.billNumber || '';
    document.getElementById('retBillSearch').value = bill.billNumber || '';
    document.getElementById('retCustomer').value = bill.customerName || 'Walk-in Customer';
    document.getElementById('retPhone').value = bill.customerPhone || '';
    retLines = (bill.items || []).map((item) => retLineFromProduct(item, item));
    renderRetLines();
}

function retPayload() {
    return {
        originalBillNo: document.getElementById('retBillNo').value,
        originalBillId: document.getElementById('retBillId').value,
        returnedAt: document.getElementById('retDate').value,
        customerName: document.getElementById('retCustomer').value,
        customerPhone: document.getElementById('retPhone').value,
        reason: document.getElementById('retReason').value,
        refundMethod: document.getElementById('retPay').value,
        notes: document.getElementById('retNotes').value,
        restock: retSettings.autoRestock !== false,
        items: retLines.map((line) => ({
            productId: line.productId,
            title: line.title,
            sku: line.sku,
            color: line.color,
            design: line.design,
            size: line.size,
            quantity: line.qty,
            rate: line.rate,
            sellUnit: line.sellUnit
        }))
    };
}

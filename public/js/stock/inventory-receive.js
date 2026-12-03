function todayInputDate() {
    return new Date().toISOString().slice(0, 10);
}

function mapStockUnit(value) {
    const raw = String(value || 'Meter');
    if (raw === 'Than' || raw === 'Thaan') return 'Meter';
    if (raw === 'Yard') return 'Gaz';
    if (raw === 'Unit') return 'Piece';
    return raw;
}

function resetRecvForm() {
    const form = document.getElementById('recvForm');
    if (!form) return;
    form.reset();
    recvProduct = null;
    const pid = document.getElementById('recvProductId');
    if (pid) pid.value = '';
    const date = document.getElementById('recvDate');
    if (date) date.value = todayInputDate();
    document.getElementById('recvDone').hidden = true;
    if (typeof resetRecvProofs === 'function') resetRecvProofs();
    fillInvSupplierOptions('');
    const vid = document.getElementById('recvVoucherId');
    if (vid) vid.value = '';
    if (typeof siResetRows === 'function') siResetRows();
    if (typeof setRecvSaveLabel === 'function') setRecvSaveLabel();
    if (typeof paintRecvTotals === 'function') paintRecvTotals();
}

function applyRecvProduct(product) {
    const row = document.querySelector('#siRows [data-si-row]');
    if (row && typeof siApplyProduct === 'function') {
        siApplyProduct(row, product);
        recvProduct = product;
        return;
    }
    const key = String(product.title || '').trim().toLowerCase();
    const pack = (productsCache || []).filter((p) =>
        String(p.title || '').trim().toLowerCase() === key
    );
    const base = pack.find((p) => !p.color) || product;
    recvProduct = base;
    document.getElementById('recvProductId').value = base.id;
    document.getElementById('recvSearch').value = `${base.title} (${base.sku || 'No SKU'})`;
    document.getElementById('recvPurchase').value = recvEmptyIfZero(base.purchasePrice);
    if (typeof markRecvAmountAuto === 'function') markRecvAmountAuto();
    document.getElementById('recvWholesale').value = recvEmptyIfZero(base.wholesalePrice);
    document.getElementById('recvRetail').value = recvEmptyIfZero(base.retailPrice);
    const minEl = document.getElementById('recvMinRate');
    if (minEl) minEl.value = recvEmptyIfZero(base.minSellingRate);
    if (typeof applyRecvBedsheetMode === 'function') applyRecvBedsheetMode();
    if (typeof applyRecvBlanketMode === 'function') applyRecvBlanketMode();
    if (typeof isRecvBedsheet === 'function' && isRecvBedsheet(base)) {
        document.getElementById('recvBuyUnit').value = 'Set';
        document.getElementById('recvSellUnit').value = typeof recvSheetSellValue === 'function'
            ? recvSheetSellValue(base.sellUnit)
            : (/set/i.test(String(base.sellUnit || '')) ? 'Set' : 'Piece');
    } else if (typeof isRecvBlanket === 'function' && isRecvBlanket(base)) {
        const unit = /carton/i.test(String(base.stockUnit || '')) ? 'Carton'
            : (/bag/i.test(String(base.stockUnit || '')) ? 'Bag' : 'Piece');
        document.getElementById('recvBuyUnit').value = unit;
        document.getElementById('recvSellUnit').value = unit;
    } else {
        const buy = mapStockUnit(base.stockUnit);
        document.getElementById('recvBuyUnit').value = buy;
        document.getElementById('recvSellUnit').value = base.sellUnit || 'Gaz';
    }
    if (typeof applyRecvMobileMode === 'function') applyRecvMobileMode();
    const stock = pack.reduce((s, p) => s + (Number(p.stockMeters) || 0), 0);
    const onHandUnit = (typeof isRecvMobile === 'function' && isRecvMobile(base))
        ? (document.getElementById('recvBuyUnit').value || 'Pcs')
        : (base.stockUnit || document.getElementById('recvBuyUnit').value);
    document.getElementById('recvOnHand').textContent = `On-hand (all colors): ${stock} ${onHandUnit}`;
    fillInvSupplierOptions(base.supplierId || '');
    document.getElementById('recvHits').hidden = true;
    if (typeof paintRecvCard === 'function') paintRecvCard(base);
    if (typeof fillInvColorOptions === 'function') fillInvColorOptions();
    paintRecvTotals();
}

function searchRecvProducts(q) {
    const hits = document.getElementById('recvHits');
    const term = q.toLowerCase().trim();
    if (!term) {
        hits.hidden = true;
        return;
    }
    const seen = new Set();
    const ranked = shopInventory(productsCache).slice().sort((a, b) => {
        const aBlank = !String(a.color || '').trim() ? 0 : 1;
        const bBlank = !String(b.color || '').trim() ? 0 : 1;
        return aBlank - bBlank;
    });
    const rows = ranked.filter((p) => {
        const hit = [p.title, p.sku, p.barcode, p.brand]
            .some((v) => String(v || '').toLowerCase().includes(term));
        if (!hit) return false;
        const key = String(p.title || '').trim().toLowerCase();
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
    }).slice(0, 8);
    hits.innerHTML = rows.map((p) =>
        `<button type="button" data-recvid="${p.id}">${escapeHtml(p.title)} · ${escapeHtml(p.sku || 'No SKU')} · ${p.stockMeters} ${escapeHtml((typeof posHardwareUnit === 'function' && isMobileProduct(p)) ? posHardwareUnit(p) : (p.stockUnit || 'Meter'))}</button>`
    ).join('') || '<button type="button">No catalog matches</button>';
    hits.hidden = false;
}

function recvPayload() {
    if (typeof stockInPayload === 'function' && document.getElementById('siRows')) {
        return stockInPayload();
    }
    const { qty, total } = recvPurchaseTotal();
    const paid = recvPaidAmount(total);
    const variants = typeof collectRecvVariants === 'function' ? collectRecvVariants() : [];
    if (typeof rememberInvColor === 'function') {
        variants.forEach((v) => rememberInvColor(v.color));
    }
    return {
        productId: document.getElementById('recvProductId').value,
        supplierId: document.getElementById('recvSupplierId').value,
        receivedAt: document.getElementById('recvDate').value,
        billNo: document.getElementById('recvBill').value,
        quantity: qty,
        stockUnit: document.getElementById('recvBuyUnit').value,
        sellUnit: document.getElementById('recvSellUnit').value,
        variants,
        purchasePrice: document.getElementById('recvPurchase').value,
        purchaseTotal: document.getElementById('recvAmount').value,
        wholesalePrice: document.getElementById('recvWholesale').value,
        retailPrice: document.getElementById('recvRetail').value,
        minSellingRate: document.getElementById('recvMinRate')?.value || '',
        paymentMode: document.getElementById('recvPayMode').value,
        amountPaid: paid,
        payMethod: document.getElementById('recvPayMethod').value,
        invoiceImage: typeof recvProofValue === 'function' ? recvProofValue('recvInvoiceImage') : '',
        paymentProof: document.getElementById('recvPayMode').value === 'credit'
            ? ''
            : (typeof recvProofValue === 'function' ? recvProofValue('recvPayProofImage') : '')
    };
}

function printRecvInvoice() {
    if (!lastRecvInvoice || typeof printDraftInvoice !== 'function') {
        return showToast('Save a stock receipt before printing.');
    }
    printDraftInvoice(lastRecvInvoice);
}

function captureRecvLabels(data) {
    const items = typeof stockInItems === 'function' ? stockInItems() : [];
    const rows = (data && data.variants && data.variants.length) ? data.variants : items;
    lastRecvLabels = {
        title: items.map((r) => r.title).filter(Boolean).join(', ') || 'Product',
        sku: (rows[0] && rows[0].sku) || '',
        billNo: (data.invoice && data.invoice.number) || document.getElementById('recvBill').value,
        price: Number(items[0] && items[0].retailPrice) || 0,
        variants: rows.map((v, index) => {
            const item = items[index] || items.find((row) => String(row.productId) === String(v.productId)) || {};
            return {
                productId: v.productId || item.productId,
                productTitle: v.productTitle || item.title || 'Item',
                color: v.color || item.color || '',
                sku: v.sku || item.sku || '',
                thaan: v.thaan || 1,
                qty: v.qty || item.qty,
                retail: v.retail || item.retailPrice
            };
        })
    };
}

async function performRecvSave() {
    try {
        const id = document.getElementById('recvVoucherId')?.value;
        const payload = recvPayload();
        let data;
        if (id) {
            data = await api.put(`/api/products/vouchers/${encodeURIComponent(id)}`, payload);
        } else {
            try {
                data = await api.post('/api/products/receipt', payload);
            } catch (postErr) {
                data = await api.post('/api/products/receive', payload);
            }
        }
        lastRecvInvoice = data.invoice || null;
        if (lastRecvInvoice) lastRecvInvoice.kind = 'stock';
        captureRecvLabels(data);
        showToast(data.message || 'Stock receipt saved.');
        const doneText = document.getElementById('recvDoneText');
        if (doneText) doneText.textContent = data.message || 'Stock receipt saved.';
        const done = document.getElementById('recvDone');
        if (done) done.hidden = false;
        if (typeof showSavedRecvVoucher === 'function') showSavedRecvVoucher(data, payload);
        if (typeof refreshRecvVouchers === 'function') await refreshRecvVouchers();
        if (typeof loadProducts === 'function') await loadProducts();
        if (typeof loadSuppliers === 'function') await loadSuppliers();
        if (typeof refreshStockView === 'function') await refreshStockView();
        if (typeof setRecvSaveLabel === 'function') setRecvSaveLabel();
    } catch (error) {
        showToast(error.message);
    }
}

function saveStockReceipt(event) {
    event.preventDefault();
    if (typeof openRecvConfirm === 'function') openRecvConfirm();
    else performRecvSave();
}

function bindInventoryReceive() {
    const form = document.getElementById('recvForm');
    if (!form || form.dataset.bound) return;
    form.dataset.bound = '1';
    const date = document.getElementById('recvDate');
    if (date) date.value = todayInputDate();
    if (typeof fillInvSupplierOptions === 'function') fillInvSupplierOptions('');
    if (typeof bindStockIn === 'function') bindStockIn();
    document.getElementById('recvPayMode')?.addEventListener('change', paintRecvTotals);
    document.getElementById('recvPaidNow')?.addEventListener('input', paintRecvTotals);
    document.getElementById('recvCancel')?.addEventListener('click', resetRecvForm);
    document.getElementById('recvPrintInv')?.addEventListener('click', printRecvInvoice);
    document.getElementById('recvPrintQr')?.addEventListener('click', () => {
        if (typeof openRecvQrSlipPicker === 'function') openRecvQrSlipPicker();
        else showToast('QR slip printer is not ready.');
    });
    document.getElementById('recvNew')?.addEventListener('click', resetRecvForm);
    if (typeof bindRecvProofs === 'function') bindRecvProofs();
    if (typeof bindRecvConfirm === 'function') bindRecvConfirm();
    if (typeof bindRecvVouchers === 'function') bindRecvVouchers();
    if (typeof setRecvSaveLabel === 'function') setRecvSaveLabel();
    form.addEventListener('submit', saveStockReceipt);
    paintRecvTotals();
}

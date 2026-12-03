function setRetTab(name) {
    document.querySelectorAll('.ret-tab').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.rettab === name);
    });
    document.getElementById('retPaneNew').hidden = name !== 'new';
    document.getElementById('retPaneList').hidden = name !== 'list';
    document.getElementById('retPaneSettings').hidden = name !== 'settings';
    if (name === 'list') loadRetVouchers();
    if (name === 'settings') loadRetSettings();
}

function printRetVoucher(voucher) {
    const row = voucher || {
        voucherNo: 'DRAFT',
        customerName: document.getElementById('retCustomer')?.value,
        customerPhone: document.getElementById('retPhone')?.value,
        refundMethod: document.getElementById('retPay')?.value,
        refundAmount: retTotals(),
        returnedAt: new Date().toISOString(),
        items: retLines
    };
    if (typeof printDraftInvoice !== 'function') return;
    printDraftInvoice({
        kind: 'return',
        number: row.voucherNo || 'DRAFT',
        customerName: row.customerName,
        customerPhone: row.customerPhone,
        subTotal: Number(row.refundAmount) || retTotals(),
        discount: 0,
        grandTotal: Number(row.refundAmount) || retTotals(),
        paymentMethod: row.refundMethod || 'Cash',
        createdAt: row.returnedAt || new Date().toISOString(),
        items: (row.items || retLines).map((l) => ({
            title: l.title,
            quantitySold: l.quantity != null ? l.quantity : l.qty,
            sellUnit: l.sellUnit,
            quantityMeters: l.quantity != null ? l.quantity : l.qty,
            rate: l.rate,
            total: l.total != null ? l.total : (Number(l.qty) || 0) * (Number(l.rate) || 0)
        }))
    });
}

async function saveRetVoucher(event) {
    event.preventDefault();
    if (!retLines.length) return showToast('Add at least one returned product.');
    if (retSettings.requireBillNo && !document.getElementById('retBillNo').value) {
        return showToast('Original bill number is required.');
    }
    const customer = document.getElementById('retCustomer').value || 'Walk-in Customer';
    const refund = retTotals();
    if (typeof confirmSavePopup === 'function') {
        const ok = await confirmSavePopup({
            title: 'Save return voucher',
            detail: `${retLines.length} line(s) · ${customer}`,
            warning: `Refund total: Rs. ${Number(refund).toLocaleString()}\nReturned goods will go back into stock.\nSave this voucher now?`
        });
        if (!ok) return;
    }
    try {
        const data = await api.post('/api/returns', retPayload());
        showToast(data.message);
        retLines = [];
        renderRetLines();
        document.getElementById('retForm').reset();
        document.getElementById('retDate').value = new Date().toISOString().slice(0, 10);
        document.getElementById('retCustomer').value = 'Walk-in Customer';
        fillRetReasons();
        if (data.printOnSave && data.voucher) printRetVoucher(data.voucher);
        if (typeof loadProducts === 'function') await loadProducts();
        await loadRetVouchers();
    } catch (error) {
        showToast(error.message);
    }
}

function bindRetQtyEdits() {
    const root = document.getElementById('retRows');
    if (!root || root.dataset.bound) return;
    root.dataset.bound = '1';
    root.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-retremove]');
        if (!btn) return;
        retLines.splice(Number(btn.dataset.retremove), 1);
        renderRetLines();
    });
    root.addEventListener('input', (e) => {
        const qty = e.target.closest('[data-retqty]');
        const rate = e.target.closest('[data-retrate]');
        const index = Number((qty || rate)?.dataset.retqty || (rate && rate.dataset.retrate));
        if (qty && retLines[Number(qty.dataset.retqty)]) {
            retLines[Number(qty.dataset.retqty)].qty = Number(qty.value) || 0;
        }
        if (rate && retLines[Number(rate.dataset.retrate)]) {
            retLines[Number(rate.dataset.retrate)].rate = Number(rate.value) || 0;
        }
        const line = retLines[index];
        const total = e.target.closest('[data-ret-row]')?.querySelector('.ret-line-total');
        if (line && total) {
            total.value = ((Number(line.qty) || 0) * (Number(line.rate) || 0)).toLocaleString();
        }
        retTotals();
    });
}

async function refreshReturnsView() {
    if (typeof loadProducts === 'function' && !(productsCache || []).length) {
        try { await loadProducts(); } catch (error) { /* search still works after visit inventory */ }
    }
    await loadRetSettings();
    await loadRetVouchers();
    renderRetLines();
}

document.addEventListener('DOMContentLoaded', async () => {
    const root = document.getElementById('view-returns');
    if (!root) return;
    root.innerHTML = returnsMarkup();
    disableAutofill(root);
    document.getElementById('retDate').value = new Date().toISOString().slice(0, 10);
    root.querySelectorAll('.ret-tab').forEach((btn) => {
        btn.addEventListener('click', () => setRetTab(btn.dataset.rettab));
    });
    document.getElementById('retForm').addEventListener('submit', saveRetVoucher);
    document.getElementById('retPrint').addEventListener('click', () => printRetVoucher());
    document.getElementById('retSetForm').addEventListener('submit', saveRetSettings);
    bindRetSearch();
    bindRetQtyEdits();
    await refreshReturnsView().catch((error) => showToast(error.message));
});

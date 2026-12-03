function setRecvSaveLabel() {
    const btn = document.getElementById('recvSave');
    const id = document.getElementById('recvVoucherId')?.value;
    if (btn) btn.textContent = id ? 'Update Stock Receipt' : 'Save Stock Receipt';
}

function fillRecvVariantRows(rows) {
    const body = document.getElementById('recvVariantBody');
    if (!body || typeof recvVariantRowHtml !== 'function') return;
    body.innerHTML = '';
    const list = rows && rows.length ? rows : [{}];
    list.forEach((row) => {
        body.insertAdjacentHTML('beforeend', recvVariantRowHtml(row));
        const tr = body.lastElementChild;
        if (!tr) return;
        const color = tr.querySelector('.recv-v-color');
        const thaan = tr.querySelector('.recv-v-thaan');
        const per = tr.querySelector('.recv-v-per');
        const qty = tr.querySelector('.recv-v-qty');
        if (color && !tr.classList.contains('recv-sheet-row')) color.value = row.color || '';
        if (thaan) thaan.value = row.thaan > 0 ? String(row.thaan) : '';
        const length = Number(row.perThaan || row.per) || (row.thaan > 0 && row.qty > 0
            ? Number(row.qty) / Number(row.thaan) : 0);
        if (per) per.value = length > 0 ? String(length) : '';
        if (qty && !tr.classList.contains('recv-sheet-row')) {
            qty.value = row.qty > 0 ? String(row.qty) : '';
        }
    });
    if (typeof fillInvColorOptions === 'function') fillInvColorOptions();
}

async function editRecvVoucher(id) {
    if (typeof loadProducts === 'function') await loadProducts();
    if (typeof loadSuppliers === 'function') await loadSuppliers();
    const v = await api.get(`/api/products/vouchers/${encodeURIComponent(id)}`);
    recvProduct = { id: v.productId, title: v.productTitle, sku: '', stockUnit: v.unit, sellUnit: v.sellUnit };
    const pid = document.getElementById('recvProductId');
    if (pid) pid.value = v.productId || '';
    document.getElementById('recvVoucherId').value = v.id;
    document.getElementById('recvBill').value = v.billNo || '';
    if (v.date) document.getElementById('recvDate').value = String(v.date).slice(0, 10);
    if (v.supplierId) fillInvSupplierOptions(v.supplierId);
    document.getElementById('recvPayMode').value = v.paymentMode || 'full';
    document.getElementById('recvPayMethod').value = v.payMethod || 'Cash';
    document.getElementById('recvPaidNow').value = recvEmptyIfZero(v.amountPaid);
    if (typeof siFillFromVoucher === 'function') siFillFromVoucher(v);
    else fillRecvVariantRows(v.variants);
    setRecvSaveLabel();
    if (typeof paintRecvTotals === 'function') paintRecvTotals();
    document.getElementById('recvForm')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    showToast('Receipt loaded. Update Stock Receipt to save changes.');
}

function labelsFromVoucher(v) {
    const variants = (v.variants || []).map((row) => ({
        productId: row.productId || v.productId,
        productTitle: row.productTitle || v.productTitle,
        color: row.color || '',
        sku: row.sku || '',
        thaan: row.thaan || 1,
        qty: row.qty,
        retail: row.retail || v.retailPrice
    }));
    return {
        title: v.productTitle,
        sku: (variants[0] && variants[0].sku) || '',
        billNo: v.billNo,
        price: v.retailPrice,
        variants
    };
}

function recvInvoiceFromRow(v) {
    const variants = v.variants || [];
    const rate = Number(v.purchasePrice || 0);
    const items = variants.map((r) => {
        const qty = Number(r.qty || 0);
        const lineRate = Number(r.rate != null ? r.rate : rate);
        const lineTotal = r.amount != null ? Number(r.amount) : qty * lineRate;
        return {
            productId: r.productId || v.productId,
            title: ((r.productTitle || v.productTitle || 'Item') + (r.color ? ' · ' + r.color : '')),
            sku: r.sku || '',
            quantitySold: qty,
            sellUnit: r.stockUnit || v.unit,
            rate: lineRate,
            total: lineTotal,
            retailPrice: r.retail || v.retailPrice
        };
    });
    const sub = items.reduce((sum, line) => sum + Number(line.total || 0), 0);
    return {
        id: v.id,
        kind: 'stock',
        number: v.billNo,
        customerName: v.supplierName,
        customerPhone: v.supplierPhone || '',
        paymentMethod: v.status || 'Unpaid',
        amountPaid: Number(v.amountPaid || 0),
        subTotal: sub || Number(v.total || 0),
        discount: 0,
        grandTotal: Number(v.total || 0) || sub,
        createdAt: v.date,
        items,
        stickers: {
            title: v.productTitle,
            sku: (variants[0] && variants[0].sku) || '',
            billNo: v.billNo,
            price: v.retailPrice,
            variants
        }
    };
}

function printRecvVoucher(id) {
    const v = recvVoucherCache.find((row) => String(row.id) === String(id));
    if (!v) return showToast('Voucher was not found.');
    lastRecvInvoice = recvInvoiceFromRow(v);
    lastRecvLabels = labelsFromVoucher(v);
    if (typeof printDraftInvoice === 'function') printDraftInvoice(lastRecvInvoice);
}

async function printRecvVoucherQr(id) {
    let v = recvVoucherCache.find((row) => String(row.id) === String(id));
    if (!v) return showToast('Voucher was not found.');
    if (!Array.isArray(v.variants) || !v.variants.length) {
        try {
            v = await api.get('/api/products/vouchers/' + encodeURIComponent(id));
        } catch (error) {
            return showToast(error.message || 'Could not load voucher items.');
        }
    }
    lastRecvLabels = labelsFromVoucher(v);
    if (typeof openRecvQrSlipPicker === 'function') openRecvQrSlipPicker();
    else showToast('QR slip printer is not ready.');
}

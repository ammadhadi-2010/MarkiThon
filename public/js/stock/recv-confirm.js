function recvFormEl(id) {
    return document.querySelector('#recvForm #' + id) || document.getElementById(id);
}

function recvPayLabel() {
    const sel = recvFormEl('recvPayMode');
    return sel && sel.selectedOptions[0] ? sel.selectedOptions[0].textContent : 'Paid';
}

function recvConfirmTotals() {
    const items = typeof stockInItems === 'function' ? stockInItems() : [];
    const qty = items.reduce((sum, row) => sum + (Number(row.qty) || 0), 0);
    const total = items.reduce((sum, row) => sum + (Number(row.purchaseTotal) || 0), 0);
    return { items, qty, total };
}

function recvConfirmSummary() {
    const { items, qty, total } = recvConfirmTotals();
    const colorLine = items.length
        ? items.map((v) => `${v.title || 'Product'} · ${v.color} (${v.qty} ${v.stockUnit})`).join(', ')
        : '-';
    const paid = typeof recvPaidAmount === 'function' ? recvPaidAmount(total) : total;
    return [
        `Lines: ${colorLine}`,
        `Quantity: ${qty}`,
        `Voucher total: Rs. ${total.toLocaleString()}`,
        `Payment: ${recvPayLabel()}`,
        `Balance due: Rs. ${Math.max(total - paid, 0).toLocaleString()}`
    ].join('\n');
}

function closeRecvConfirm() {
    document.getElementById('recvConfirm')?.classList.remove('open');
}

function openRecvConfirm() {
    const items = typeof stockInItems === 'function' ? stockInItems() : [];
    if (!items.length) {
        return showToast('Select a product and enter quantity on at least one row.');
    }
    if (!document.getElementById('recvSupplierId')?.value) {
        return showToast('Select a supplier.');
    }
    if (!document.getElementById('recvBill')?.value.trim()) {
        return showToast('Enter the reference bill number.');
    }
    const body = document.getElementById('recvConfirmBody');
    if (body) body.textContent = recvConfirmSummary();
    document.getElementById('recvConfirm')?.classList.add('open');
}

function bindRecvConfirm() {
    const yes = document.getElementById('recvConfirmYes');
    const no = document.getElementById('recvConfirmNo');
    if (!yes || yes.dataset.bound) return;
    yes.dataset.bound = '1';
    no.addEventListener('click', closeRecvConfirm);
    yes.addEventListener('click', () => {
        closeRecvConfirm();
        if (typeof performRecvSave === 'function') performRecvSave();
    });
}

async function loadRetVouchers() {
    const tbody = document.getElementById('retTable');
    if (!tbody) return;
    try {
        const rows = await api.get('/api/returns');
        const list = Array.isArray(rows) ? rows : [];
        tbody.innerHTML = list.map((row) => `
            <tr>
                <td>${escapeHtml(row.voucherNo)}</td>
                <td>${row.returnedAt ? new Date(row.returnedAt).toLocaleDateString('en-GB') : '-'}</td>
                <td>${escapeHtml(row.customerName || '-')}</td>
                <td>${escapeHtml(row.originalBillNo || '-')}</td>
                <td>${Number(row.refundAmount || 0).toLocaleString()}</td>
                <td>${row.restocked ? 'Restocked' : 'Not restocked'}</td>
            </tr>`).join('') || '<tr><td colspan="6" class="empty">No return vouchers yet.</td></tr>';
    } catch (error) {
        tbody.innerHTML = `<tr><td colspan="6" class="empty">${escapeHtml(error.message)}</td></tr>`;
    }
}

function fillRetReasons() {
    const select = document.getElementById('retReason');
    if (!select) return;
    const names = retSettings.reasons || [];
    select.innerHTML = names.map((name) => `<option>${escapeHtml(name)}</option>`).join('');
}

async function loadRetSettings() {
    try {
        const data = await api.get('/api/returns/settings');
        retSettings = Object.assign(retSettings, data || {});
    } catch (error) { /* keep defaults */ }
    fillRetReasons();
    const pay = document.getElementById('retPay');
    if (pay && retSettings.defaultRefund) pay.value = retSettings.defaultRefund;
    const restock = document.getElementById('retSetRestock');
    if (restock) restock.checked = retSettings.autoRestock !== false;
    const bill = document.getElementById('retSetBill');
    if (bill) bill.checked = Boolean(retSettings.requireBillNo);
    const print = document.getElementById('retSetPrint');
    if (print) print.checked = Boolean(retSettings.printOnSave);
    const paySet = document.getElementById('retSetPay');
    if (paySet) paySet.value = retSettings.defaultRefund || 'Cash';
    const reasons = document.getElementById('retSetReasons');
    if (reasons) reasons.value = (retSettings.reasons || []).join('\n');
}

async function saveRetSettings(event) {
    event.preventDefault();
    const reasons = String(document.getElementById('retSetReasons').value || '')
        .split('\n').map((row) => row.trim()).filter(Boolean);
    try {
        const data = await api.put('/api/returns/settings', {
            autoRestock: document.getElementById('retSetRestock').checked,
            requireBillNo: document.getElementById('retSetBill').checked,
            printOnSave: document.getElementById('retSetPrint').checked,
            defaultRefund: document.getElementById('retSetPay').value,
            reasons
        });
        retSettings = Object.assign(retSettings, data.settings || {});
        fillRetReasons();
        showToast(data.message);
    } catch (error) {
        showToast(error.message);
    }
}

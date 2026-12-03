function siNum(el) {
    return Number(el && el.value) || 0;
}

function siProfitLabel(rate, sell) {
    const profit = sell - rate;
    const pct = rate ? (profit / rate) * 100 : 0;
    return `Rs.${profit.toLocaleString()} (${pct.toFixed(1)}%)`;
}

function siPaintRow(row) {
    if (!row) return;
    const rate = siNum(row.querySelector('.si-rate'));
    const qty = siNum(row.querySelector('.si-qty'));
    const amountEl = row.querySelector('.si-amount');
    if (amountEl && amountEl.dataset.manual !== '1' && document.activeElement !== amountEl) {
        const total = rate * qty;
        amountEl.value = total > 0 ? String(Number(total.toFixed(2))) : '';
    }
    const wholesale = siNum(row.querySelector('.si-wholesale'));
    const retail = siNum(row.querySelector('.si-retail'));
    const ws = row.querySelector('.si-ws-profit');
    const rt = row.querySelector('.si-rt-profit');
    if (ws) ws.textContent = siProfitLabel(rate, wholesale);
    if (rt) rt.textContent = siProfitLabel(rate, retail);
}

function siGrand() {
    let qty = 0;
    let total = 0;
    document.querySelectorAll('#siRows [data-si-row]').forEach((row) => {
        qty += siNum(row.querySelector('.si-qty'));
        total += siNum(row.querySelector('.si-amount')) || (siNum(row.querySelector('.si-rate')) * siNum(row.querySelector('.si-qty')));
    });
    return { price: qty ? total / qty : 0, qty, total };
}

function siPaintTotals() {
    document.querySelectorAll('#siRows [data-si-row]').forEach(siPaintRow);
    const { total } = siGrand();
    const badge = document.getElementById('siGrandBadge');
    if (badge) badge.textContent = `Voucher Grand Total: Rs. ${total.toLocaleString()}`;
    const mode = document.getElementById('recvPayMode')?.value || 'full';
    const wrap = document.getElementById('recvPaidWrap');
    const method = document.getElementById('recvMethodField');
    const slip = document.getElementById('recvPayProofWrap');
    if (wrap) wrap.hidden = mode !== 'partial';
    if (method) method.hidden = mode === 'credit';
    if (slip) slip.hidden = mode === 'credit';
    const paid = typeof recvPaidAmount === 'function' ? recvPaidAmount(total) : total;
    const bal = document.getElementById('recvBalance');
    if (bal) {
        const due = Math.max(total - paid, 0);
        bal.textContent = `Ledger balance due: Rs. ${due.toLocaleString()}`;
    }
}

function siCycleColor(input, step) {
    const names = typeof allInvColors === 'function' ? allInvColors() : [];
    const list = names.length ? names : ['Navy Blue', 'Black', 'White', 'Red', 'Green'];
    const cur = String(input.value || '').trim().toLowerCase();
    let index = list.findIndex((name) => String(name).toLowerCase() === cur);
    if (index < 0) index = step > 0 ? -1 : 0;
    input.value = list[(index + step + list.length) % list.length];
}

function siNudge(btn) {
    const wrap = btn.closest('.si-spin');
    const input = wrap && wrap.querySelector('input');
    if (!input) return;
    const step = Number(btn.dataset.siSpin) || 0;
    if (input.classList.contains('si-color')) siCycleColor(input, step);
    else {
        input.value = String(Math.max(0, (Number(input.value) || 0) + step));
        input.dataset.manual = '';
    }
    const row = btn.closest('[data-si-row]');
    if (row) siPaintRow(row);
    siPaintTotals();
}

function bindStockInCalc() {
    const root = document.getElementById('siRows');
    if (!root || root.dataset.calcBound) return;
    root.dataset.calcBound = '1';
    root.addEventListener('input', (event) => {
        const row = event.target.closest('[data-si-row]');
        if (!row) return;
        if (event.target.classList.contains('si-amount')) event.target.dataset.manual = '1';
        if (event.target.classList.contains('si-rate') || event.target.classList.contains('si-qty')) {
            const amount = row.querySelector('.si-amount');
            if (amount) amount.dataset.manual = '';
        }
        siPaintRow(row);
        siPaintTotals();
    });
    document.getElementById('recvPayMode')?.addEventListener('change', siPaintTotals);
    document.getElementById('recvPaidNow')?.addEventListener('input', siPaintTotals);
}

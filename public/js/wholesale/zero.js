function onWsNumFocus(event) {
    const el = event.target;
    if (el.value === '' || el.value === '0' || Number(el.value) === 0) {
        el.value = '';
        return;
    }
    el.select();
}

function wsLineAvail(index) {
    return Number(wsLines[index] && wsLines[index].stockMeters) || 0;
}

function paintWsLineTotal(input, line) {
    const totalCell = input.closest('[data-ws-row]')?.querySelector('.ws-line-total, .pos-line-total');
    if (totalCell) {
        const text = ((Number(line.qty) || 0) * (Number(line.rate) || 0)).toLocaleString();
        totalCell.value = text;
        totalCell.textContent = text;
    }
    if (typeof wsTotals === 'function') wsTotals();
}

function updateWsLineQty(input) {
    const index = Number(input.dataset.wsqty);
    if (!wsLines[index]) return;
    const avail = wsLineAvail(index);
    let qty = Number(input.value);
    if (!Number.isFinite(qty) || qty < 0) qty = 0;
    if (!(avail > 0)) qty = 0;
    else if (qty > avail) qty = avail;
    if (String(input.value).trim() !== '' && Number(input.value) !== qty) input.value = qty || '';
    wsLines[index].qty = qty;
    const wrap = input.closest('.field');
    if (wrap) wrap.classList.toggle('rt-qty-block', !(avail > 0) || qty > avail || qty <= 0);
    paintWsLineTotal(input, wsLines[index]);
}

function updateWsLineRate(input) {
    const index = Number(input.dataset.wsrate);
    if (!wsLines[index]) return;
    const rate = Number(input.value);
    wsLines[index].rate = Number.isFinite(rate) && rate >= 0 ? rate : 0;
    const min = Number(wsLines[index].minSellingRate) || 0;
    const cell = input.closest('.pos-rate');
    if (cell) cell.classList.toggle('pos-rate-low', min > 0 && wsLines[index].rate > 0 && wsLines[index].rate < min);
    paintWsLineTotal(input, wsLines[index]);
}

function bindWsZeroInputs() {
    const disc = document.getElementById('wsDiscount');
    if (disc && !disc.dataset.zeroBound) {
        disc.dataset.zeroBound = '1';
        disc.addEventListener('focus', onWsNumFocus);
        disc.addEventListener('blur', (event) => {
            if (String(event.target.value).trim() === '') event.target.value = '0';
            if (typeof wsTotals === 'function') wsTotals();
        });
    }
    const lines = document.getElementById('wsRows');
    if (!lines || lines.dataset.zeroBound) return;
    lines.dataset.zeroBound = '1';
    lines.addEventListener('focusin', (event) => {
        if (event.target.dataset.wsqty === undefined && event.target.dataset.wsrate === undefined) return;
        onWsNumFocus(event);
    });
    lines.addEventListener('input', (event) => {
        if (event.target.dataset.wsrate !== undefined) return updateWsLineRate(event.target);
        if (event.target.dataset.wsqty !== undefined) updateWsLineQty(event.target);
    });
    lines.addEventListener('focusout', (event) => {
        const el = event.target;
        if (el.dataset.wsrate !== undefined) {
            if (String(el.value).trim() === '' || Number(el.value) < 0) el.value = '0';
            updateWsLineRate(el);
            return;
        }
        if (el.dataset.wsqty === undefined) return;
        const avail = wsLineAvail(Number(el.dataset.wsqty));
        if (!(avail > 0)) el.value = '';
        else if (Number(el.value) > avail) el.value = String(avail);
        updateWsLineQty(el);
    });
}

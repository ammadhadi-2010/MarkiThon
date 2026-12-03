function onRtNumFocus(event) {
    const el = event.target;
    if (el.value === '' || el.value === '0' || Number(el.value) === 0) {
        el.value = '';
        return;
    }
    el.select();
}

function rtLineAvail(index) {
    return Number(rtLines[index] && rtLines[index].stockMeters) || 0;
}

function updateRtLineQty(input) {
    const index = Number(input.dataset.rtqty);
    if (!rtLines[index]) return;
    const avail = rtLineAvail(index);
    let qty = Number(input.value);
    if (!Number.isFinite(qty) || qty < 0) qty = 0;
    if (!(avail > 0)) qty = 0;
    else if (qty > avail) qty = avail;
    if (String(input.value).trim() !== '' && Number(input.value) !== qty) input.value = qty || '';
    rtLines[index].qty = qty;
    const wrap = input.closest('.field');
    if (wrap) wrap.classList.toggle('rt-qty-block', !(avail > 0) || qty > avail || qty <= 0);
    const totalCell = input.closest('[data-rt-row], tr')?.querySelector('.rt-line-total, .pos-line-total');
    if (totalCell) {
        totalCell.value = (rtLines[index].qty * rtLines[index].rate).toLocaleString();
        totalCell.textContent = totalCell.value;
    }
    if (typeof rtTotals === 'function') rtTotals();
}

function bindRtZeroInputs() {
    const disc = document.getElementById('rtDiscount');
    if (disc && !disc.dataset.zeroBound) {
        disc.dataset.zeroBound = '1';
        disc.addEventListener('focus', onRtNumFocus);
        disc.addEventListener('blur', (event) => {
            if (String(event.target.value).trim() === '') event.target.value = '0';
            if (typeof rtTotals === 'function') rtTotals();
        });
    }
    const lines = document.getElementById('rtRows');
    if (!lines || lines.dataset.zeroBound) return;
    lines.dataset.zeroBound = '1';
    lines.addEventListener('focusin', (event) => {
        if (event.target.dataset.rtqty === undefined && event.target.dataset.rtrate === undefined) return;
        onRtNumFocus(event);
    });
    lines.addEventListener('focusout', (event) => {
        const el = event.target;
        if (el.dataset.rtrate !== undefined) {
            if (String(el.value).trim() === '' || Number(el.value) < 0) el.value = '0';
            if (typeof posApplyRateInput === 'function') posApplyRateInput(rtLines, el, 'rtrate');
            if (typeof rtTotals === 'function') rtTotals();
            return;
        }
        if (el.dataset.rtqty === undefined) return;
        if (!(rtLineAvail(Number(el.dataset.rtqty)) > 0)) el.value = '';
        else if (Number(el.value) > rtLineAvail(Number(el.dataset.rtqty))) {
            el.value = String(rtLineAvail(Number(el.dataset.rtqty)));
        }
        updateRtLineQty(el);
    });
    lines.addEventListener('input', (event) => {
        if (event.target.dataset.rtrate !== undefined) {
            if (typeof posApplyRateInput === 'function') posApplyRateInput(rtLines, event.target, 'rtrate');
            if (typeof rtTotals === 'function') rtTotals();
            return;
        }
        if (event.target.dataset.rtqty === undefined) return;
        updateRtLineQty(event.target);
    });
}

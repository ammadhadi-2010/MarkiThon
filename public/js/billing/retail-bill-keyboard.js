function rtNavFields(form) {
    return [...form.querySelectorAll('[data-rt-nav]')].filter((el) => {
        if (el.disabled || el.readOnly) return false;
        const wrap = el.closest('[hidden]');
        if (wrap) return false;
        return el.offsetParent !== null;
    });
}

function rtMarkNav(form, el) {
    if (!form || !el) return;
    form.querySelectorAll('.rt-nav-on').forEach((node) => node.classList.remove('rt-nav-on'));
    el.classList.add('rt-nav-on');
    el.focus();
    if (el.tagName === 'INPUT' && /number|text/.test(el.type) && typeof el.select === 'function') {
        try { el.select(); } catch (error) { /* ignore */ }
    }
}

function rtQtyAvailOf(input) {
    const index = Number(input && input.dataset.rtqty);
    const line = typeof rtLines !== 'undefined' ? rtLines[index] : null;
    if (line) return Number(line.stockMeters) || 0;
    return Number(input && input.dataset.rtAvail) || 0;
}

function rtQtyEnterBlock(input) {
    if (!input || input.dataset.rtqty === undefined) return '';
    const avail = rtQtyAvailOf(input);
    const line = typeof rtLines !== 'undefined' ? rtLines[Number(input.dataset.rtqty)] : null;
    const unit = (line && (line.stockUnit || line.sellUnit)) || 'unit';
    if (!(avail > 0)) return 'No stock available. Enter cannot continue.';
    const raw = String(input.value || '').trim();
    if (!raw) return 'Enter quantity before continuing.';
    const qty = Number(raw);
    if (!Number.isFinite(qty) || qty <= 0) return 'Enter quantity before continuing.';
    if (qty > avail) return `Quantity cannot exceed available stock (${avail} ${unit}).`;
    return '';
}

function rtFocusNext(form, current) {
    const fields = rtNavFields(form);
    const index = fields.indexOf(current);
    const next = fields[index + 1] || document.getElementById('rtDiscount') || fields[0];
    if (next) rtMarkNav(form, next);
}

function bindRetailBillKeyboard() {
    const form = document.getElementById('rtForm');
    if (!form || form.dataset.keyBound) return;
    form.dataset.keyBound = '1';
    form.addEventListener('focusin', (event) => {
        const el = event.target.closest('[data-rt-nav]');
        if (el) rtMarkNav(form, el);
    });
    form.addEventListener('focusout', (event) => {
        const el = event.target;
        if (el && el.classList) el.classList.remove('rt-nav-on');
    });
    form.addEventListener('keydown', (event) => {
        if (event.key !== 'Enter') return;
        const target = event.target;
        if (!target || target.id === 'rtSearch') return;
        if (target.matches('textarea, button, [type=submit]')) return;
        event.preventDefault();
        const blocked = rtQtyEnterBlock(target);
        if (blocked) {
            rtMarkNav(form, target);
            if (typeof showToast === 'function') showToast(blocked);
            return;
        }
        rtFocusNext(form, target);
    });
}

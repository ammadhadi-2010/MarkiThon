function wsNavFields(form) {
    return [...form.querySelectorAll('[data-ws-nav]')].filter((el) => {
        if (el.disabled || el.readOnly) return false;
        if (el.closest('[hidden]')) return false;
        return el.offsetParent !== null;
    });
}

function wsMarkNav(form, el) {
    if (!form || !el) return;
    form.querySelectorAll('.rt-nav-on').forEach((node) => node.classList.remove('rt-nav-on'));
    el.classList.add('rt-nav-on');
    el.focus();
    if (el.tagName === 'INPUT' && /number|text/.test(el.type) && typeof el.select === 'function') {
        try { el.select(); } catch (error) { /* ignore */ }
    }
}

function wsQtyEnterBlock(input) {
    if (!input || input.dataset.wsqty === undefined) return '';
    const index = Number(input.dataset.wsqty);
    const line = typeof wsLines !== 'undefined' ? wsLines[index] : null;
    const avail = Number(line && line.stockMeters) || Number(input.dataset.wsAvail) || 0;
    const unit = (line && (line.stockUnit || line.sellUnit)) || 'unit';
    if (!(avail > 0)) return 'No stock available. Enter cannot continue.';
    const raw = String(input.value || '').trim();
    if (!raw) return 'Enter quantity before continuing.';
    const qty = Number(raw);
    if (!Number.isFinite(qty) || qty <= 0) return 'Enter quantity before continuing.';
    if (qty > avail) return `Quantity cannot exceed available stock (${avail} ${unit}).`;
    return '';
}

function bindWholesaleKeyboard() {
    const form = document.getElementById('wsForm');
    if (!form || form.dataset.keyBound) return;
    form.dataset.keyBound = '1';
    form.addEventListener('focusin', (event) => {
        const el = event.target.closest('[data-ws-nav]');
        if (el) wsMarkNav(form, el);
    });
    form.addEventListener('focusout', (event) => {
        if (event.target && event.target.classList) event.target.classList.remove('rt-nav-on');
    });
    form.addEventListener('keydown', (event) => {
        if (event.key !== 'Enter') return;
        const target = event.target;
        if (!target || target.id === 'wsSearch') return;
        if (target.matches('textarea, button, [type=submit]')) return;
        event.preventDefault();
        const blocked = wsQtyEnterBlock(target);
        if (blocked) {
            wsMarkNav(form, target);
            if (typeof showToast === 'function') showToast(blocked);
            return;
        }
        const fields = wsNavFields(form);
        const next = fields[fields.indexOf(target) + 1] || document.getElementById('wsDiscount') || fields[0];
        if (next) wsMarkNav(form, next);
    });
}

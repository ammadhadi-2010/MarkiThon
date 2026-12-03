function siNavFields(form) {
    return [...form.querySelectorAll('[data-si-nav]')].filter((el) => {
        if (el.disabled) return false;
        const wrap = el.closest('[hidden]');
        if (wrap) return false;
        return el.offsetParent !== null;
    });
}

function siMarkNav(form, el) {
    form.querySelectorAll('.si-nav-on').forEach((node) => node.classList.remove('si-nav-on'));
    el.classList.add('si-nav-on');
    el.focus();
    if (el.tagName === 'INPUT' && el.type !== 'date' && typeof el.select === 'function') {
        try { el.select(); } catch (error) { /* select not supported */ }
    }
    el.addEventListener('blur', () => el.classList.remove('si-nav-on'), { once: true });
}

function siFocusNext(form, current) {
    const fields = siNavFields(form);
    const index = fields.indexOf(current);
    const next = fields[index + 1] || fields[0];
    if (!next) return;
    siMarkNav(form, next);
}

function bindStockInKeyboard() {
    const form = document.getElementById('recvForm');
    if (!form || form.dataset.keyBound) return;
    form.dataset.keyBound = '1';
    form.addEventListener('keydown', (event) => {
        if (event.key !== 'Enter') return;
        const target = event.target;
        if (!target || !form.contains(target)) return;
        if (target.matches('textarea, button, [type=submit], [type=file]')) return;
        event.preventDefault();
        siFocusNext(form, target);
    });
}

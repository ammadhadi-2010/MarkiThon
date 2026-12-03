const DEFAULT_INV_COLORS = ['Black', 'White', 'Off-White', 'Navy Blue', 'Red', 'Green'];

function allInvColors() {
    if (typeof catalogItems === 'function') {
        const rows = catalogItems('color');
        if (rows.length) return rows.map((row) => row.name);
    }
    return DEFAULT_INV_COLORS.slice();
}

function fillInvColorOptions(selected) {
    const lists = ['invColorList', 'recvColorList']
        .map((id) => document.getElementById(id))
        .filter(Boolean);
    const names = allInvColors();
    const html = names.map((name) =>
        `<option value="${escapeHtml(name)}"></option>`
    ).join('');
    lists.forEach((list) => { list.innerHTML = html; });
    const selHtml = names.map((name) => `<option>${escapeHtml(name)}</option>`).join('');
    document.querySelectorAll('select.recv-v-color, select.si-color').forEach((sel) => {
        const keep = selected || sel.value;
        sel.innerHTML = selHtml;
        if (keep && ![...sel.options].some((opt) => opt.value === keep)) {
            sel.insertAdjacentHTML('beforeend', `<option>${escapeHtml(keep)}</option>`);
        }
        if (keep) sel.value = keep;
    });
    const input = document.getElementById('invColor');
    if (input && selected) input.value = selected;
}

function rememberInvColor(name) {
    const color = String(name || '').trim();
    if (!color) return;
    if (allInvColors().some((c) => c.toLowerCase() === color.toLowerCase())) return;
    if (typeof saveCatalogTerm !== 'function') return;
    saveCatalogTerm('color', color, '').then(() => fillInvColorOptions(color)).catch(() => {});
}

function renderColorPage() {
    const tbody = document.getElementById('colorTable');
    if (!tbody) return;
    const rows = typeof catalogItems === 'function' ? catalogItems('color') : [];
    tbody.innerHTML = (rows.length ? rows : DEFAULT_INV_COLORS.map((name) => ({
        name, source: 'standard', locked: true
    }))).map((row) => `
        <tr>
            <td>${escapeHtml(row.name)}</td>
            <td>${row.source === 'custom' ? 'Custom' : 'Standard'}</td>
            <td>${row.locked
                ? '<span class="sku">Locked</span>'
                : `<button type="button" class="ghost" data-colordel="${escapeHtml(row.name)}">Delete</button>`}</td>
        </tr>`).join('');
    fillInvColorOptions();
}

async function saveStoreColor(event) {
    event.preventDefault();
    const name = document.getElementById('colorName').value.trim();
    if (!name) return;
    try {
        const data = await saveCatalogTerm('color', name, '');
        document.getElementById('colorForm').reset();
        showToast(data.message || 'Color saved for this shop.');
    } catch (error) {
        showToast(error.message);
    }
}

async function deleteStoreColor(name) {
    const row = typeof catalogTerm === 'function' ? catalogTerm('color', name) : null;
    if (!row || row.locked || row.source !== 'custom') {
        return showToast('Standard colors cannot be deleted.');
    }
    try {
        const data = await deleteCatalogTerm('color', name);
        showToast(data.message || 'Color removed.');
    } catch (error) {
        showToast(error.message);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const root = document.getElementById('view-colors');
    if (!root) return;
    root.innerHTML = colorsMarkup();
    disableAutofill(root);
    bindCatalogPageActions(root);
    document.getElementById('colorBack').addEventListener('click', () => showView('inventory'));
    document.getElementById('colorForm').addEventListener('submit', saveStoreColor);
    document.getElementById('colorTable').addEventListener('click', (e) => {
        const btn = e.target.closest('[data-colordel]');
        if (btn) deleteStoreColor(btn.dataset.colordel);
    });
    loadCatalogScope().catch((error) => showToast(error.message));
});

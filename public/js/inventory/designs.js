const DEFAULT_INV_DESIGNS = [
    'Plain', 'Floral', 'Printed', 'Embroidered', 'Check', 'Stripe', 'Jacquard', 'Dyed'
];

function allInvDesigns() {
    if (typeof catalogItems === 'function') {
        const rows = catalogItems('design');
        if (rows.length) return rows.map((row) => row.name);
    }
    return DEFAULT_INV_DESIGNS.slice();
}

function fillInvDesignOptions(selected) {
    const names = allInvDesigns();
    const blank = '<option value="">Select design</option>';
    const selHtml = blank + names.map((name) => `<option>${escapeHtml(name)}</option>`).join('');
    document.querySelectorAll('select.si-design, #invDesign').forEach((sel) => {
        const keep = selected || sel.value;
        sel.innerHTML = selHtml;
        if (keep && ![...sel.options].some((opt) => opt.value === keep)) {
            sel.insertAdjacentHTML('beforeend', `<option>${escapeHtml(keep)}</option>`);
        }
        if (keep) sel.value = keep;
    });
}

function rememberInvDesign(name) {
    const design = String(name || '').trim();
    if (!design) return;
    if (allInvDesigns().some((d) => d.toLowerCase() === design.toLowerCase())) return;
    if (typeof saveCatalogTerm !== 'function') return;
    saveCatalogTerm('design', design, '').then(() => fillInvDesignOptions(design)).catch(() => {});
}

function renderDesignPage() {
    const tbody = document.getElementById('designTable');
    if (!tbody) return;
    const rows = typeof catalogItems === 'function' ? catalogItems('design') : [];
    tbody.innerHTML = (rows.length ? rows : DEFAULT_INV_DESIGNS.map((name) => ({
        name, source: 'standard', locked: true
    }))).map((row) => `
        <tr>
            <td>${escapeHtml(row.name)}</td>
            <td>${row.source === 'custom' ? 'Custom' : 'Standard'}</td>
            <td>${row.locked
                ? '<span class="sku">Locked</span>'
                : `<button type="button" class="ghost" data-designdel="${escapeHtml(row.name)}">Delete</button>`}</td>
        </tr>`).join('');
    fillInvDesignOptions();
}

async function saveStoreDesign(event) {
    event.preventDefault();
    const name = document.getElementById('designName').value.trim();
    if (!name) return;
    try {
        const data = await saveCatalogTerm('design', name, '');
        document.getElementById('designForm').reset();
        showToast(data.message || 'Design saved for this shop.');
    } catch (error) {
        showToast(error.message);
    }
}

async function deleteStoreDesign(name) {
    const row = typeof catalogTerm === 'function' ? catalogTerm('design', name) : null;
    if (!row || row.locked || row.source !== 'custom') {
        return showToast('Standard designs cannot be deleted.');
    }
    try {
        const data = await deleteCatalogTerm('design', name);
        showToast(data.message || 'Design removed.');
    } catch (error) {
        showToast(error.message);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const root = document.getElementById('view-designs');
    if (!root) return;
    root.innerHTML = designsMarkup();
    disableAutofill(root);
    bindCatalogPageActions(root);
    document.getElementById('designBack').addEventListener('click', () => showView('inventory'));
    document.getElementById('designForm').addEventListener('submit', saveStoreDesign);
    document.getElementById('designTable').addEventListener('click', (e) => {
        const btn = e.target.closest('[data-designdel]');
        if (btn) deleteStoreDesign(btn.dataset.designdel);
    });
    loadCatalogScope().catch((error) => showToast(error.message));
});

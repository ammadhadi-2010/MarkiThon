let invShopCategories = [];

function allInvCategories() {
    if (typeof catalogNames === 'function') {
        const names = catalogNames('category');
        if (names.length) return names;
    }
    return invShopCategories.length ? invShopCategories.slice() : [];
}

function isStandardInvCategory(name) {
    const row = typeof catalogTerm === 'function' ? catalogTerm('category', name) : null;
    return !row || row.source === 'standard' || row.locked;
}

async function loadInvShopCategories() {
    if (typeof loadCatalogScope === 'function') return loadCatalogScope();
    fillInvCategoryOptions();
}

function invSubNamesFor(category) {
    const parent = String(category || '').trim().toLowerCase();
    const type = String((typeof catalogScope !== 'undefined' && catalogScope.shopType) || '').trim().toLowerCase();
    const rows = (typeof catalogScope !== 'undefined' && Array.isArray(catalogScope.subcategories))
        ? catalogScope.subcategories
        : [];
    const crockery = ['crockery', 'steel bartan', 'kitchen ware'].includes(parent);
    return rows.filter((row) => {
        const rowType = String(row.shopType || '').trim().toLowerCase();
        if (!crockery && type && rowType && rowType !== type) return false;
        return String(row.parentName || '').trim().toLowerCase() === parent;
    }).map((row) => row.name).filter(Boolean);
}

function fillInvSubCategoryOptions(selected) {
    const select = document.getElementById('invSubCategory');
    const cat = document.getElementById('invCategory');
    if (!select) return;
    const names = invSubNamesFor(cat && cat.value);
    const allowed = selected && names.includes(selected) ? selected : '';
    if (!names.length) {
        select.innerHTML = '<option value="">No subcategories</option>';
        select.disabled = true;
        return;
    }
    select.disabled = false;
    select.innerHTML = '<option value="">Select subcategory</option>' + names.map((name) =>
        `<option>${escapeHtml(name)}</option>`).join('');
    if (allowed) select.value = allowed;
}

function fillInvCategoryOptions(selected, selectedSub) {
    const select = document.getElementById('invCategory');
    if (!select) return;
    const names = allInvCategories();
    const allowed = selected && names.includes(selected) ? selected : '';
    select.innerHTML = (names.length
        ? names
        : ['']).map((name) => `<option>${escapeHtml(name || 'No categories for this shop type')}</option>`).join('');
    if (allowed) select.value = allowed;
    else if (names[0]) select.value = names[0];
    fillInvSubCategoryOptions(selectedSub);
}

function fillInvSupplierOptions(selected) {
    const rows = (typeof suppliersCache !== 'undefined' ? suppliersCache : [])
        .filter((s) => s.status !== 'Inactive');
    ['invSupplierId', 'recvSupplierId'].forEach((id) => {
        const select = document.getElementById(id);
        if (!select) return;
        const keep = selected || select.value;
        select.innerHTML = '<option value="">Select supplier</option>' + rows.map((s) =>
            `<option value="${s.id}">${escapeHtml(s.name)} — ${escapeHtml(s.phone || '')}</option>`
        ).join('');
        if (keep) select.value = keep;
    });
}

function focusAddProduct() {
    if (typeof showView === 'function') showView('inventory', { invMode: 'product' });
    if (typeof setInvPageMode === 'function') setInvPageMode('product');
    if (typeof resetInvForm === 'function') resetInvForm();
    if (typeof setInvTab === 'function') setInvTab('basic');
    const title = document.getElementById('invTitle');
    if (title) title.focus();
}

function openQuickPage(act) {
    if (act === 'product') return focusAddProduct();
    if (act === 'stockin') {
        if (typeof showView === 'function') showView('stock');
        if (typeof setStockTab === 'function') setStockTab('in');
        return;
    }
    if (act === 'supplier') {
        if (typeof focusInvAddSupplier === 'function') return focusInvAddSupplier();
        showView('inventory');
        return;
    }
    if (act === 'wholesaler') {
        showView('wholesalers');
        if (typeof resetWholesalerForm === 'function') resetWholesalerForm();
        const name = document.getElementById('wlName');
        if (name) name.focus();
        return;
    }
    if (act === 'category') {
        showView('categories');
        if (typeof renderCategoryPage === 'function') renderCategoryPage();
        return;
    }
    if (act === 'design') {
        showView('designs');
        if (typeof renderDesignPage === 'function') renderDesignPage();
    }
}

function bindInventorySupplier() {
    const cat = document.getElementById('invCategory');
    if (cat && !cat.dataset.subBound) {
        cat.dataset.subBound = '1';
        cat.addEventListener('change', () => fillInvSubCategoryOptions());
    }
    loadInvShopCategories().catch(() => fillInvCategoryOptions());
    const quick = document.getElementById('invQuickActions');
    if (quick && !quick.dataset.bound) {
        quick.dataset.bound = '1';
        quick.addEventListener('click', (e) => {
            const btn = e.target.closest('[data-invquick]');
            if (btn) openQuickPage(btn.dataset.invquick);
        });
    }
    if (typeof loadSuppliers === 'function') {
        loadSuppliers().then(() => fillInvSupplierOptions()).catch(() => {});
    }
}

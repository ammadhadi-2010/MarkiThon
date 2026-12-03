function siUnitOptions(selected) {
    const units = ['Meter', 'Gaz', 'Pcs', 'Suit', 'Piece', 'Set', 'Pack', 'Thaan'];
    const cur = selected || 'Meter';
    const list = units.includes(cur) ? units : [cur].concat(units);
    return list.map((u) => `<option${u === cur ? ' selected' : ''}>${u}</option>`).join('');
}

function siPickOptions(list, selected, blank) {
    const cur = String(selected || '').trim();
    const names = (list || []).slice();
    if (cur && !names.includes(cur)) names.push(cur);
    const head = blank != null ? `<option value="">${escapeHtml(blank)}</option>` : '';
    return head + names.map((name) =>
        `<option${name === cur ? ' selected' : ''}>${escapeHtml(name)}</option>`
    ).join('');
}

function siColorOptions(selected) {
    const names = typeof allInvColors === 'function'
        ? allInvColors()
        : ['Navy Blue', 'Black', 'White', 'Off-White', 'Red', 'Green'];
    return siPickOptions(names, selected || (names.includes('Navy Blue') ? 'Navy Blue' : names[0]));
}

function siSizeOptions(selected) {
    const names = typeof INV_SIZE_PRESETS !== 'undefined'
        ? INV_SIZE_PRESETS
        : ['S', 'M', 'L', 'XL', 'XXL'];
    return siPickOptions(names, selected, 'Optional');
}

function siDesignOptions(selected) {
    const names = typeof allInvDesigns === 'function'
        ? allInvDesigns()
        : ['Plain', 'Floral', 'Printed', 'Check', 'Stripe'];
    return siPickOptions(names, selected, 'Select design');
}

function siRenumber() {
    document.querySelectorAll('#siRows [data-si-row]').forEach((row, index) => {
        const no = row.querySelector('.si-row-no');
        if (no) no.textContent = String(index + 1);
    });
}

function siRowHtml(seed) {
    const s = seed || {};
    return `<article class="si-row" data-si-row>
        <span class="si-row-no" aria-label="Row number">1</span>
        <div class="si-row-body">
            <div class="field si-product-field">
                <label>Select Product *</label>
                <div class="list-search">
                    <input class="si-search" placeholder="Search catalog..." data-si-nav autocomplete="off"
                        value="${escapeHtml(s.title || '')}">
                    <input class="si-product-id" type="hidden" value="${escapeHtml(s.productId || '')}">
                    <div class="si-hits search-hits" hidden></div>
                </div>
            </div>
            <div class="si-split">
                <div class="si-side">
                    <p class="si-side-title">Purchase</p>
                    <div class="si-buy-line">
                        <div class="field"><label>Color</label>
                            <select class="si-color" data-si-nav autocomplete="off">${siColorOptions(s.color)}</select></div>
                        <div class="field"><label>Design Name</label>
                            <select class="si-design" data-si-nav autocomplete="off">${siDesignOptions(s.design)}</select></div>
                        <div class="field"><label>Sizes / Variants (Optional)</label>
                            <select class="si-size" data-si-nav autocomplete="off">${siSizeOptions(s.size)}</select></div>
                        <div class="field"><label>Purchase Unit</label>
                            <select class="si-buy-unit" data-si-nav autocomplete="off">${siUnitOptions(s.stockUnit)}</select></div>
                        <div class="field"><label>Purchase Rate</label>
                            <input class="si-rate" type="number" min="0" step="0.01" data-si-nav placeholder="0"
                                value="${s.purchasePrice || ''}" autocomplete="off"></div>
                        <div class="field"><label>Total Quantity</label>
                            <input class="si-qty" type="number" min="0" step="1" data-si-nav placeholder="0" autocomplete="off"></div>
                        <div class="field"><label>Total Purchase Amount</label>
                            <input class="si-amount" type="number" min="0" step="0.01" data-si-nav placeholder="0" autocomplete="off"></div>
                    </div>
                </div>
                <div class="si-side si-sell-side">
                    <p class="si-side-title">Selling rates</p>
                    <div class="si-sell-line">
                        <div class="field"><label>Selling Unit</label>
                            <select class="si-sell-unit" data-si-nav autocomplete="off">${siUnitOptions(s.sellUnit || s.stockUnit)}</select></div>
                        <div class="field"><label>Wholesale Selling Rate</label>
                            <input class="si-wholesale" type="number" min="0" step="0.01" data-si-nav placeholder="0"
                                value="${s.wholesalePrice || ''}" autocomplete="off"></div>
                        <div class="field"><label>Retail Selling Rate</label>
                            <input class="si-retail" type="number" min="0" step="0.01" data-si-nav placeholder="0"
                                value="${s.retailPrice || ''}" autocomplete="off"></div>
                        <div class="field"><label>Target / Min Selling Rate</label>
                            <input class="si-min" type="number" min="0" step="0.01" data-si-nav placeholder="Optional"
                                value="${s.minSellingRate || ''}" autocomplete="off"></div>
                    </div>
                </div>
            </div>
        </div>
        <button type="button" class="si-row-del ghost" title="Delete row" aria-label="Delete row">🗑</button>
    </article>`;
}

function siRowsRoot() {
    return document.getElementById('siRows');
}

function siAddRow(seed) {
    const root = siRowsRoot();
    if (!root) return null;
    root.insertAdjacentHTML('beforeend', siRowHtml(seed));
    const row = root.lastElementChild;
    if (seed && seed.qty != null && row.querySelector('.si-qty')) {
        row.querySelector('.si-qty').value = seed.qty > 0 ? String(seed.qty) : '';
    }
    if (seed && seed.size && row.querySelector('.si-size')) {
        row.querySelector('.si-size').value = seed.size;
    }
    if (seed && seed.amount && row.querySelector('.si-amount')) {
        row.querySelector('.si-amount').value = seed.amount;
        row.querySelector('.si-amount').dataset.manual = '1';
    }
    if (typeof siPaintRow === 'function') siPaintRow(row);
    siRenumber();
    row.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    return row;
}

function siResetRows() {
    const root = siRowsRoot();
    if (!root) return;
    root.innerHTML = '';
    siAddRow({});
    if (typeof siPaintTotals === 'function') siPaintTotals();
}

function siLastProductSeed() {
    const rows = [...document.querySelectorAll('#siRows [data-si-row]')];
    const last = rows[rows.length - 1];
    if (!last) return {};
    return {
        productId: last.querySelector('.si-product-id')?.value || '',
        title: last.querySelector('.si-search')?.value || '',
        stockUnit: last.querySelector('.si-buy-unit')?.value,
        sellUnit: last.querySelector('.si-sell-unit')?.value,
        purchasePrice: last.querySelector('.si-rate')?.value,
        wholesalePrice: last.querySelector('.si-wholesale')?.value,
        retailPrice: last.querySelector('.si-retail')?.value,
        minSellingRate: last.querySelector('.si-min')?.value
    };
}

function bindStockIn() {
    const root = siRowsRoot();
    if (!root || root.dataset.bound) return;
    root.dataset.bound = '1';
    siResetRows();
    document.getElementById('siAddProduct')?.addEventListener('click', () => {
        siAddRow({});
        if (typeof siPaintTotals === 'function') siPaintTotals();
    });
    document.getElementById('siAddColor')?.addEventListener('click', () => {
        siAddRow(siLastProductSeed());
        if (typeof siPaintTotals === 'function') siPaintTotals();
    });
    root.addEventListener('click', (event) => {
        const del = event.target.closest('.si-row-del');
        if (del) {
            const row = del.closest('[data-si-row]');
            const all = document.querySelectorAll('#siRows [data-si-row]');
            if (all.length < 2) return showToast('Keep at least one product row.');
            row.remove();
            siRenumber();
            if (typeof siPaintTotals === 'function') siPaintTotals();
        }
        const spin = event.target.closest('[data-si-spin]');
        if (spin && typeof siNudge === 'function') siNudge(spin);
    });
    if (typeof fillInvColorOptions === 'function') fillInvColorOptions();
    if (typeof fillInvDesignOptions === 'function') fillInvDesignOptions();
    if (typeof bindStockInSearch === 'function') bindStockInSearch();
    if (typeof bindStockInCalc === 'function') bindStockInCalc();
    if (typeof bindStockInKeyboard === 'function') bindStockInKeyboard();
}

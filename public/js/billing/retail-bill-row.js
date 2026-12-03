function rtStockSizes(product) {
    const listed = Array.isArray(product && product.sizes)
        ? product.sizes.map((s) => String(s || '').trim()).filter(Boolean)
        : [];
    const one = String((product && (product.size || product.bedsheetSize || product.blanketSize)) || '').trim();
    if (one && !listed.some((s) => s.toLowerCase() === one.toLowerCase())) listed.push(one);
    return listed;
}

function rtFamilyRows(line) {
    const family = typeof rtColorSiblings === 'function' ? rtColorSiblings(line) : [];
    const inStock = family.filter((p) =>
        Number(p.stockMeters) > 0 || String(p.id) === String(line.productId));
    if (inStock.length) return inStock;
    return [line];
}

function rtLineFromProduct(product) {
    const sizes = rtStockSizes(product);
    return {
        productId: product.id,
        title: product.title,
        sku: product.sku,
        brand: product.brand || '',
        imageUrl: product.imageUrl || '',
        color: product.color || '',
        design: product.design || '',
        size: sizes[0] || '',
        sizes,
        rate: Number(product.retailPrice) || 0,
        sellUnit: typeof sellUnitOf === 'function' ? sellUnitOf(product) : (product.sellUnit || 'Meter'),
        stockUnit: product.stockUnit || product.sellUnit || 'Meter',
        stockMeters: product.stockMeters,
        qty: 1,
        ...(typeof posCopyMinRate === 'function' ? posCopyMinRate(product) : {}),
        ...(typeof copyBedsheetFields === 'function' ? copyBedsheetFields(product) : {}),
        ...(typeof copyBlanketFields === 'function' ? copyBlanketFields(product) : {})
    };
}

function rtPickOptions(list, selected, blank) {
    if (typeof siPickOptions === 'function') return siPickOptions(list, selected, blank);
    const cur = String(selected || '').trim();
    const names = (list || []).slice();
    if (cur && !names.includes(cur)) names.push(cur);
    const head = blank != null ? `<option value="">${escapeHtml(blank)}</option>` : '';
    return head + names.map((name) =>
        `<option${name === cur ? ' selected' : ''}>${escapeHtml(name)}</option>`
    ).join('');
}

function rtColorOptions(line) {
    const family = rtFamilyRows(line).filter((p) => String(p.color || '').trim());
    if (family.length > 1) {
        return family.map((p) => {
            const selected = String(p.id) === String(line.productId) ? ' selected' : '';
            return `<option value="${p.id}"${selected}>${escapeHtml(p.color)}</option>`;
        }).join('');
    }
    const names = [...new Set(family.map((p) => String(p.color || '').trim()).filter(Boolean))];
    if (line.color && !names.includes(line.color)) names.unshift(line.color);
    return rtPickOptions(names, line.color, names.length ? null : 'Color');
}

function rtDesignOptions(line) {
    const names = [...new Set(rtFamilyRows(line)
        .map((p) => String(p.design || '').trim()).filter(Boolean))];
    if (line.design && !names.includes(line.design)) names.unshift(line.design);
    return rtPickOptions(names, line.design, names.length ? null : 'Select design');
}

function rtSizeOptions(line) {
    const names = [...new Set(rtFamilyRows(line).flatMap((p) => rtStockSizes(p)))];
    if (line.size && !names.includes(line.size)) names.unshift(line.size);
    return rtPickOptions(names, line.size, names.length ? null : 'Optional');
}

function rtThumbHtml(url) {
    const src = String(url || '').trim();
    if (!src) return '<span class="rt-thumb rt-thumb-empty" aria-hidden="true"></span>';
    return `<img class="rt-thumb" src="${escapeHtml(src)}" alt=""
        onerror="this.classList.add('rt-thumb-empty');this.removeAttribute('src')">`;
}

function rtRowHtml(line, index) {
    const min = Number(line.minSellingRate) || 0;
    const avail = Number(line.stockMeters) || 0;
    const unit = line.stockUnit || line.sellUnit || 'Meter';
    const low = typeof posRateIsLow === 'function' && posRateIsLow(line) ? ' pos-rate-low' : '';
    const total = ((Number(line.qty) || 0) * (Number(line.rate) || 0)).toLocaleString();
    return `<article class="rt-row" data-rt-row="${index}">
        <span class="rt-row-no">${index + 1}</span>
        <div class="rt-row-body">
            <div class="rt-prod">
                ${rtThumbHtml(line.imageUrl)}
                <div class="rt-prod-meta">
                    <strong>${escapeHtml(line.title || 'Product')}</strong>
                    <span class="sku-badge">${escapeHtml(line.sku || 'No SKU')}</span>
                </div>
            </div>
            <div class="rt-fields">
                <div class="field"><label>Color</label>
                    <select class="rt-color" data-rtcolor="${index}" data-rt-nav autocomplete="off">${rtColorOptions(line)}</select></div>
                <div class="field"><label>Design</label>
                    <select class="rt-design" data-rtdesign="${index}" data-rt-nav autocomplete="off">${rtDesignOptions(line)}</select></div>
                <div class="field"><label>Sizes / Variants</label>
                    <select class="rt-size" data-rtsize="${index}" data-rt-nav autocomplete="off">${rtSizeOptions(line)}</select></div>
                <div class="field pos-rate${low}"><label>Retail Rate</label>
                    <input class="rt-rate" data-rtrate="${index}" data-rt-nav type="number" min="0" step="0.01"
                        value="${Number(line.rate) > 0 ? line.rate : ''}" autocomplete="off">
                    <span class="pos-min-badge${low ? ' pos-min-warn' : ''}">Min: Rs. ${min > 0 ? min.toLocaleString() : 0}</span></div>
                <div class="field${!(avail > 0) ? ' rt-qty-block' : ''}"><label>Quantity</label>
                    <input class="rt-qty" data-rtqty="${index}" data-rt-avail="${avail}" data-rt-nav
                        type="number" min="${avail > 0 ? 0.01 : 0}" max="${avail}" step="0.01"
                        value="${avail > 0 ? line.qty : ''}" autocomplete="off">
                    <span class="rt-avail">Avail: ${avail} ${escapeHtml(unit)}</span></div>
                <div class="field"><label>Total Rate</label>
                    <input class="rt-line-total pos-line-total" value="${total}" readonly tabindex="-1"></div>
            </div>
        </div>
        <button type="button" class="ghost rt-row-del" data-rtremove="${index}" title="Remove">🗑</button>
    </article>`;
}

function renderRtLines() {
    const root = document.getElementById('rtRows');
    if (!root) return;
    if (!rtLines.length) {
        root.innerHTML = '<p class="wl-hint rt-empty">Search a product by name, SKU, or barcode to add a line.</p>';
    } else {
        root.innerHTML = rtLines.map((line, i) => rtRowHtml(line, i)).join('');
    }
    if (typeof rtTotals === 'function') rtTotals();
}

function rtAddColorRow() {
    if (!rtLines.length) {
        return showToast('Add a product first, then use Add Color.');
    }
    const last = rtLines[rtLines.length - 1];
    const copy = { ...last, qty: 1 };
    rtLines.push(copy);
    renderRtLines();
    const color = document.querySelector(`[data-rt-row="${rtLines.length - 1}"] .rt-color`);
    if (color && typeof rtMarkNav === 'function') rtMarkNav(document.getElementById('rtForm'), color);
    else color?.focus();
}

function rtFocusProductSearch() {
    const search = document.getElementById('rtSearch');
    if (!search) return;
    search.focus();
    if (typeof search.select === 'function') search.select();
}

function bindRtBillRows() {
    document.getElementById('rtAddColor')?.addEventListener('click', rtAddColorRow);
    document.getElementById('rtAddProduct')?.addEventListener('click', rtFocusProductSearch);
}

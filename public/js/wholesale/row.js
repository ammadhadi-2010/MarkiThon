function wsLineFromProduct(product) {
    const sizes = typeof rtStockSizes === 'function' ? rtStockSizes(product) : [];
    const minQty = Number(product.minWholesaleQty) || 1;
    const avail = Number(product.stockMeters) || 0;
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
        rate: Number(product.wholesalePrice) || 0,
        minSellingRate: Number(product.minSellingRate) || 0,
        sellUnit: typeof sellUnitOf === 'function' ? sellUnitOf(product) : (product.sellUnit || 'Meter'),
        stockUnit: product.stockUnit || product.sellUnit || 'Meter',
        stockMeters: product.stockMeters,
        qty: avail > 0 ? Math.min(minQty, avail) : minQty,
        ...(typeof copyBedsheetFields === 'function' ? copyBedsheetFields(product) : {}),
        ...(typeof copyBlanketFields === 'function' ? copyBlanketFields(product) : {})
    };
}

function wsSaleItem(line) {
    const qty = Number(line.qty) || 0;
    const rate = Number(line.rate) || 0;
    return {
        productId: line.productId,
        color: line.color || '',
        design: line.design || '',
        size: line.size || '',
        sizeVariant: line.size || '',
        wholesaleRate: rate,
        quantity: qty,
        quantitySold: qty,
        rate,
        totalRate: qty * rate,
        sellUnit: line.sellUnit || line.stockUnit
    };
}

function wsColorOptions(line) {
    if (typeof rtColorOptions === 'function') return rtColorOptions(line);
    return `<option>${escapeHtml(line.color || 'Color')}</option>`;
}

function wsRowHtml(line, index) {
    const min = Number(line.minSellingRate) || 0;
    const avail = Number(line.stockMeters) || 0;
    const unit = line.stockUnit || line.sellUnit || 'Meter';
    const low = min > 0 && Number(line.rate) > 0 && Number(line.rate) < min ? ' pos-rate-low' : '';
    const total = ((Number(line.qty) || 0) * (Number(line.rate) || 0)).toLocaleString();
    const thumb = typeof rtThumbHtml === 'function'
        ? rtThumbHtml(line.imageUrl)
        : `<img class="rt-thumb" src="${escapeHtml(line.imageUrl || '')}" alt="">`;
    const design = typeof rtDesignOptions === 'function' ? rtDesignOptions(line) : '';
    const size = typeof rtSizeOptions === 'function' ? rtSizeOptions(line) : '';
    return `<article class="rt-row" data-ws-row="${index}">
        <span class="rt-row-no">${index + 1}</span>
        <div class="rt-row-body">
            <div class="rt-prod">
                ${thumb}
                <div class="rt-prod-meta">
                    <strong>${escapeHtml(line.title || 'Product')}</strong>
                    <span class="sku-badge">${escapeHtml(line.sku || 'No SKU')}</span>
                </div>
            </div>
            <div class="rt-fields">
                <div class="field"><label>Color</label>
                    <select class="ws-color" data-wscolor="${index}" data-ws-nav autocomplete="off">${wsColorOptions(line)}</select></div>
                <div class="field"><label>Design</label>
                    <select class="ws-design" data-wsdesign="${index}" data-ws-nav autocomplete="off">${design}</select></div>
                <div class="field"><label>Sizes / Variants (Optional)</label>
                    <select class="ws-size" data-wssize="${index}" data-ws-nav autocomplete="off">${size}</select></div>
                <div class="field pos-rate${low}"><label>Wholesale Rate</label>
                    <input class="ws-rate" data-wsrate="${index}" data-ws-nav type="number" min="0" step="0.01"
                        value="${Number(line.rate) > 0 ? line.rate : ''}" autocomplete="off">
                    <span class="pos-min-badge${low ? ' pos-min-warn' : ''}">Min: Rs. ${min > 0 ? min.toLocaleString() : 0}</span></div>
                <div class="field${!(avail > 0) ? ' rt-qty-block' : ''}"><label>Quantity</label>
                    <input class="ws-qty" data-wsqty="${index}" data-ws-avail="${avail}" data-ws-nav
                        type="number" min="${avail > 0 ? 0.01 : 0}" max="${avail}" step="0.01"
                        value="${avail > 0 ? line.qty : ''}" autocomplete="off">
                    <span class="rt-avail">Avail: ${avail} ${escapeHtml(unit)}</span></div>
                <div class="field"><label>Total Rate</label>
                    <input class="ws-line-total pos-line-total" value="${total}" readonly tabindex="-1"></div>
            </div>
        </div>
        <button type="button" class="ghost rt-row-del" data-wsremove="${index}" title="Remove">🗑</button>
    </article>`;
}

function renderWsLines() {
    const root = document.getElementById('wsRows');
    if (!root) return;
    if (!wsLines.length) {
        root.innerHTML = '<p class="wl-hint rt-empty">Search a product by name, SKU, or barcode to add a line.</p>';
    } else {
        root.innerHTML = wsLines.map((line, i) => wsRowHtml(line, i)).join('');
    }
    if (typeof wsTotals === 'function') wsTotals();
}

function wsAddColorRow() {
    if (!wsLines.length) return showToast('Add a product first, then use Add Color.');
    const last = wsLines[wsLines.length - 1];
    wsLines.push({ ...last, qty: 1 });
    renderWsLines();
    const color = document.querySelector(`[data-ws-row="${wsLines.length - 1}"] .ws-color`);
    if (color && typeof wsMarkNav === 'function') wsMarkNav(document.getElementById('wsForm'), color);
    else color?.focus();
}

function wsFocusProductSearch() {
    const search = document.getElementById('wsSearch');
    if (!search) return;
    search.focus();
    if (typeof search.select === 'function') search.select();
}

function bindWsBillRows() {
    document.getElementById('wsAddColor')?.addEventListener('click', wsAddColorRow);
    document.getElementById('wsAddProduct')?.addEventListener('click', wsFocusProductSearch);
}

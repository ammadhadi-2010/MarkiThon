let wsLines = [];
let wsPay = 'Cash';
let wsOrdersCache = [];
let wsEditId = null;

function wsTotals() {
    const sub = wsLines.reduce((sum, line) => sum + line.qty * line.rate, 0);
    const raw = Number(document.getElementById('wsDiscount').value) || 0;
    const type = document.getElementById('wsDiscountType').value;
    const disc = type === 'percent' ? sub * (raw / 100) : raw;
    const grand = Math.max(sub - disc, 0);
    document.getElementById('wsSub').textContent = sub.toLocaleString();
    document.getElementById('wsDiscVal').textContent = disc.toLocaleString();
    document.getElementById('wsGrand').textContent = grand.toLocaleString();
    return { sub, disc, grand };
}

function addWsProduct(product, opts) {
    const line = typeof wsLineFromProduct === 'function'
        ? wsLineFromProduct(product)
        : { productId: product.id, title: product.title, rate: Number(product.wholesalePrice) || 0, qty: 1 };
    const keyOf = typeof rtLineMatchKey === 'function' ? rtLineMatchKey : (p) => String(p.id || p.productId);
    const existing = !(opts && opts.forceRow) && wsLines.find((row) => keyOf(row) === keyOf(product));
    const minQty = Number(product.minWholesaleQty) || 1;
    if (existing) existing.qty += minQty;
    else wsLines.push(line);
    document.getElementById('wsHits').hidden = true;
    const search = document.getElementById('wsSearch');
    if (search) search.value = '';
    renderWsLines();
    if (opts && opts.scanned) {
        if (search) search.focus();
        showToast(`${product.title}${product.color ? ` · ${product.color}` : ''} added to the order.`);
        return;
    }
    const color = document.querySelector('#wsRows [data-ws-row]:last-child .ws-color');
    if (color && typeof wsMarkNav === 'function') wsMarkNav(document.getElementById('wsForm'), color);
    else color?.focus();
}

async function loadWsCustomers() {
    const select = document.getElementById('wsCustomer');
    if (!select) return;
    if (typeof loadWholesalers === 'function') await loadWholesalers();
    const list = Array.isArray(wholesalersCache) ? wholesalersCache : [];
    select.innerHTML = '<option value="">Select wholesaler</option>' +
        list.map((w) => `<option value="${w.id}" data-phone="${escapeHtml(w.phone || '')}">${escapeHtml(w.name)}</option>`).join('');
}

async function refreshWholesaleView() {
    await loadWsCustomers();
    wsOrdersCache = await api.get('/api/wholesale/list');
    renderWsOrders();
}

function renderWsOrders() {
    document.getElementById('wsOrders').innerHTML = wsOrdersCache.map((o) => `
        <tr>
            <td>${escapeHtml(o.orderNumber)}</td>
            <td>${escapeHtml(o.customerName)}</td>
            <td>${Number(o.grandTotal).toLocaleString()}</td>
            <td>${escapeHtml(o.paymentMethod)}</td>
            <td class="col-actions">${billMenuHtml(o.id, 'wholesale')}</td>
        </tr>`).join('') || '<tr><td colspan="5" class="empty">No wholesale orders yet.</td></tr>';
}

async function loadWholesaleBillForEdit(bill) {
    if (typeof loadProducts === 'function') await loadProducts();
    await loadWsCustomers();
    wsEditId = bill.id;
    wsLines = (bill.items || []).map((line) => {
        const product = (productsCache || []).find((p) => String(p.id) === String(line.productId)) || {};
        return {
            productId: line.productId,
            title: line.title || product.title || 'Product',
            sku: line.sku || product.sku || '',
            imageUrl: product.imageUrl || '',
            color: product.color || line.color || '',
            design: product.design || line.design || '',
            size: line.size || line.sizeVariant || '',
            brand: product.brand || '',
            stockUnit: product.stockUnit || product.sellUnit,
            stockMeters: product.stockMeters,
            minSellingRate: Number(product.minSellingRate) || 0,
            sellUnit: line.sellUnit || product.sellUnit || 'Meter',
            ...(typeof copyBedsheetFields === 'function' ? copyBedsheetFields(product) : {}),
            ...(typeof copyBlanketFields === 'function' ? copyBlanketFields(product) : {}),
            rate: Number(line.rate) || 0,
            qty: Number(line.quantitySold != null ? line.quantitySold : line.quantityMeters) || 0
        };
    });
    const select = document.getElementById('wsCustomer');
    const name = bill.customerName || '';
    const match = [...select.options].find((o) => o.text === name);
    if (match) {
        select.value = match.value;
        document.getElementById('wsPhone').value = match.dataset.phone || bill.customerPhone || '';
    } else {
        const opt = document.createElement('option');
        opt.value = 'edit-loaded';
        opt.textContent = name;
        opt.dataset.phone = bill.customerPhone || '';
        select.appendChild(opt);
        select.value = 'edit-loaded';
        document.getElementById('wsPhone').value = bill.customerPhone || '';
    }
    document.getElementById('wsDiscountType').value = 'flat';
    document.getElementById('wsDiscount').value = Number(bill.discount) || 0;
    document.getElementById('wsNotes').value = bill.notes || '';
    wsPay = bill.paymentMethod || 'Cash';
    document.querySelectorAll('#view-wholesale [data-pay]').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.pay === wsPay);
    });
    renderWsLines();
}

async function saveWholesale(event) {
    event.preventDefault();
    const customer = document.getElementById('wsCustomer');
    const name = customer.options[customer.selectedIndex]?.text || '';
    if (!customer.value) return showToast('Select a wholesaler.');
    if (!wsLines.length) return showToast('Add at least one product.');
    const totals = wsTotals();
    if (typeof confirmSavePopup === 'function') {
        const ok = await confirmSavePopup({
            title: 'Save wholesale order',
            detail: `${wsLines.length} line(s) · ${name}`,
            warning: `Grand total: Rs. ${totals.grand.toLocaleString()}\nPayment: ${wsPay}\nSave this order now?`
        });
        if (!ok) return;
    }
    const payload = {
        wholesalerId: customer.value === 'edit-loaded' ? null : customer.value,
        customerName: name,
        customerPhone: document.getElementById('wsPhone').value,
        discount: document.getElementById('wsDiscount').value,
        discountType: document.getElementById('wsDiscountType').value,
        paymentMethod: wsPay,
        notes: document.getElementById('wsNotes').value,
        items: wsLines.map((l) => (typeof wsSaleItem === 'function' ? wsSaleItem(l) : {
            productId: l.productId, quantitySold: l.qty, quantity: l.qty, rate: l.rate,
            wholesaleRate: l.rate, totalRate: l.qty * l.rate, color: l.color, design: l.design,
            size: l.size, sizeVariant: l.size, sellUnit: l.sellUnit
        }))
    };
    try {
        const data = wsEditId
            ? await api.put(`/api/wholesale/${wsEditId}`, payload)
            : await api.post('/api/wholesale/create', payload);
        showToast(data.message);
        wsEditId = null;
        wsLines = [];
        renderWsLines();
        await loadProducts();
        wsOrdersCache = await api.get('/api/wholesale/list');
        renderWsOrders();
        if (typeof loadWholesalers === 'function') await loadWholesalers();
    } catch (error) {
        showToast(error.message);
    }
}

function printWsBill(event) {
    if (event) event.preventDefault();
    const totals = wsTotals();
    const customer = document.getElementById('wsCustomer');
    const name = customer.options[customer.selectedIndex]?.text || '';
    printDraftInvoice({
        number: 'DRAFT',
        customerName: name,
        customerPhone: document.getElementById('wsPhone').value,
        subTotal: totals.sub,
        discount: totals.disc,
        grandTotal: totals.grand,
        paymentMethod: wsPay,
        createdAt: new Date().toISOString(),
        items: wsLines.map((l) => (typeof posInvoiceLine === 'function' ? posInvoiceLine(l) : {
            title: l.title,
            quantityMeters: l.qty,
            quantitySold: l.qty,
            sellUnit: l.sellUnit,
            rate: l.rate,
            total: l.qty * l.rate
        }))
    });
}

document.addEventListener('DOMContentLoaded', async () => {
    const root = document.getElementById('view-wholesale');
    if (!root || typeof wholesaleMarkup !== 'function') return;
    root.innerHTML = wholesaleMarkup();
    disableAutofill(root);
    await loadWsCustomers();
    document.getElementById('wsCustomer').addEventListener('change', (e) => {
        const opt = e.target.selectedOptions[0];
        document.getElementById('wsPhone').value = opt?.dataset.phone || '';
    });
    document.getElementById('wsViewCustomer').addEventListener('click', () => {
        const customer = document.getElementById('wsCustomer');
        if (!customer.value) return showToast('Select a wholesaler.');
        if (typeof openWholesalerLedger === 'function') {
            openWholesalerLedger(customer.value).catch((err) => showToast(err.message));
        } else showView('wholesalers');
    });
    document.getElementById('wsSearch').addEventListener('input', (e) => searchWsProducts(e.target.value));
    document.getElementById('wsHits').addEventListener('click', (e) => {
        const btn = e.target.closest('[data-wsadd]');
        if (!btn) return;
        const product = (productsCache || []).find((p) => String(p.id) === String(btn.dataset.wsadd));
        if (product) addWsProduct(product);
    });
    document.getElementById('wsRows').addEventListener('click', (e) => {
        const btn = e.target.closest('[data-wsremove]');
        if (!btn) return;
        wsLines.splice(Number(btn.dataset.wsremove), 1);
        renderWsLines();
    });
    document.getElementById('wsDiscount').addEventListener('input', wsTotals);
    document.getElementById('wsDiscountType').addEventListener('change', wsTotals);
    root.querySelectorAll('[data-pay]').forEach((btn) => btn.addEventListener('click', () => {
        wsPay = btn.dataset.pay;
        root.querySelectorAll('[data-pay]').forEach((b) => b.classList.toggle('active', b === btn));
    }));
    document.getElementById('wsForm').addEventListener('submit', saveWholesale);
    document.getElementById('wsPrint').addEventListener('click', printWsBill);
    if (typeof bindWsZeroInputs === 'function') bindWsZeroInputs();
    if (typeof bindWsBillRows === 'function') bindWsBillRows();
    if (typeof bindWholesaleKeyboard === 'function') bindWholesaleKeyboard();
    if (typeof bindWsScanner === 'function') bindWsScanner();
    if (typeof bindWsPosVariants === 'function') bindWsPosVariants();
    if (typeof renderWsLines === 'function') renderWsLines();
    try {
        wsOrdersCache = await api.get('/api/wholesale/list');
        renderWsOrders();
    } catch (error) { console.error(error); }
});

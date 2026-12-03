function stockInItems() {
    return [...document.querySelectorAll('#siRows [data-si-row]')].map((row) => {
        const qty = Number(row.querySelector('.si-qty')?.value) || 0;
        const rate = Number(row.querySelector('.si-rate')?.value) || 0;
        const amount = Number(row.querySelector('.si-amount')?.value);
        const color = (row.querySelector('.si-color')?.value || '').trim();
        const design = (row.querySelector('.si-design')?.value || '').trim();
        return {
            productId: row.querySelector('.si-product-id')?.value || '',
            title: row.querySelector('.si-search')?.value || '',
            color: color || 'Default',
            design,
            size: (row.querySelector('.si-size')?.value || '').trim(),
            qty,
            stockUnit: row.querySelector('.si-buy-unit')?.value || 'Meter',
            sellUnit: row.querySelector('.si-sell-unit')?.value || 'Meter',
            purchasePrice: rate,
            purchaseTotal: Number.isFinite(amount) && amount > 0 ? amount : rate * qty,
            wholesalePrice: row.querySelector('.si-wholesale')?.value || '',
            retailPrice: row.querySelector('.si-retail')?.value || '',
            minSellingRate: row.querySelector('.si-min')?.value || '',
            variants: [{
                color: color || 'Default',
                design,
                qty,
                size: (row.querySelector('.si-size')?.value || '').trim()
            }]
        };
    }).filter((row) => row.productId && row.qty > 0);
}

function stockInPayload() {
    const items = stockInItems();
    if (typeof rememberInvDesign === 'function') {
        items.forEach((row) => rememberInvDesign(row.design));
    }
    const grand = items.reduce((s, row) => s + Number(row.purchaseTotal || 0), 0);
    const paid = typeof recvPaidAmount === 'function' ? recvPaidAmount(grand) : grand;
    const first = items[0] || {};
    return {
        items,
        productId: first.productId || document.getElementById('recvProductId')?.value || '',
        supplierId: document.getElementById('recvSupplierId')?.value,
        receivedAt: document.getElementById('recvDate')?.value,
        invoiceDate: document.getElementById('recvDate')?.value,
        billNo: document.getElementById('recvBill')?.value,
        refBillNo: document.getElementById('recvBill')?.value,
        quantity: items.reduce((s, row) => s + Number(row.qty || 0), 0),
        stockUnit: first.stockUnit,
        sellUnit: first.sellUnit,
        variants: items.map((row) => ({
            color: row.color,
            design: row.design,
            qty: row.qty,
            size: row.size,
            productId: row.productId
        })),
        purchasePrice: first.purchasePrice,
        purchaseTotal: grand,
        wholesalePrice: first.wholesalePrice,
        retailPrice: first.retailPrice,
        minSellingRate: first.minSellingRate,
        paymentMode: document.getElementById('recvPayMode')?.value,
        paymentStatus: document.getElementById('recvPayMode')?.value,
        amountPaid: paid,
        paidAmount: paid,
        payMethod: document.getElementById('recvPayMethod')?.value,
        invoiceImage: typeof recvProofValue === 'function' ? recvProofValue('recvInvoiceImage') : '',
        invoicePhoto: typeof recvProofValue === 'function' ? recvProofValue('recvInvoiceImage') : '',
        paymentProof: document.getElementById('recvPayMode')?.value === 'credit'
            ? ''
            : (typeof recvProofValue === 'function' ? recvProofValue('recvPayProofImage') : ''),
        paymentSlip: document.getElementById('recvPayMode')?.value === 'credit'
            ? ''
            : (typeof recvProofValue === 'function' ? recvProofValue('recvPayProofImage') : '')
    };
}

function siFillFromVoucher(v) {
    const root = document.getElementById('siRows');
    if (!root) return;
    root.innerHTML = '';
    const variants = Array.isArray(v.variants) && v.variants.length ? v.variants : [{}];
    variants.forEach((row) => {
        siAddRow({
            productId: row.productId || v.productId,
            title: row.productTitle || v.productTitle,
            color: row.color,
            design: row.design,
            size: row.size,
            qty: row.qty,
            stockUnit: row.stockUnit || v.unit,
            sellUnit: row.sellUnit || v.sellUnit,
            purchasePrice: recvEmptyIfZero(row.rate || v.purchasePrice),
            wholesalePrice: recvEmptyIfZero(row.wholesale || v.wholesalePrice),
            retailPrice: recvEmptyIfZero(row.retail || v.retailPrice),
            minSellingRate: recvEmptyIfZero(row.minRate || 0),
            amount: row.amount
        });
    });
    if (typeof siPaintTotals === 'function') siPaintTotals();
}

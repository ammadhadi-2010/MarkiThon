const { toNum } = require('./profit');

function parseVoucherVariants(raw) {
    if (Array.isArray(raw)) return raw;
    if (raw && typeof raw === 'object') return [];
    try {
        const rows = JSON.parse(raw || '[]');
        return Array.isArray(rows) ? rows : [];
    } catch (error) {
        return [];
    }
}

function payStatus(total, paid) {
    const bill = toNum(total);
    const got = toNum(paid);
    if (got <= 0) return 'Unpaid';
    if (got + 0.009 < bill) return 'Partial';
    return 'Paid';
}

function voucherFields(result, body) {
    const variants = (result.posted || []).map((r) => ({
        color: r.color,
        sku: r.sku,
        thaan: r.thaan,
        perThaan: r.per,
        qty: r.qty,
        meters: r.meters,
        weight: r.weight,
        weightUnit: r.weightUnit,
        size: r.size,
        design: r.design,
        dimensions: r.dimensions,
        productId: r.product && r.product.id,
        productTitle: r.productTitle || (result.product && result.product.title),
        rate: r.rate,
        amount: r.amount,
        stockUnit: r.stockUnit,
        sellUnit: r.sellUnit,
        wholesale: r.wholesale,
        retail: r.retail,
        minRate: r.minRate
    }));
    const titles = result.titles
        || [...new Set(variants.map((v) => v.productTitle).filter(Boolean))].join(', ');
    return {
        billNo: result.billNo,
        receivedAt: result.receivedAt,
        supplierId: result.supplier.id,
        supplierName: result.supplier.name,
        productId: result.product.id,
        productTitle: titles || result.product.title,
        stockUnit: result.unit,
        sellUnit: body.sellUnit || result.product.sellUnit || 'Gaz',
        purchasePrice: result.rate,
        wholesalePrice: toNum(body.wholesalePrice),
        retailPrice: toNum(body.retailPrice),
        quantity: result.qty,
        total: result.total,
        amountPaid: result.paid,
        paymentMode: result.mode,
        payMethod: body.payMethod || 'Cash',
        variants: JSON.stringify(variants),
        ShopId: Number(result.shopId || result.product.ShopId) || 1
    };
}

function serializeVoucher(row) {
    try {
        const json = row && row.toJSON ? row.toJSON() : (row || {});
        const variants = parseVoucherVariants(json.variants);
        return {
            id: json.id,
            date: json.receivedAt,
            billNo: json.billNo,
            supplierId: json.supplierId,
            supplierName: json.supplierName || '-',
            productId: json.productId,
            productTitle: json.productTitle || '-',
            colors: variants.map((v) => {
                if (!v) return '';
                const title = v.productTitle && v.productTitle !== json.productTitle ? v.productTitle : '';
                return [title, v.color].filter(Boolean).join(' · ');
            }).filter(Boolean).join(', ') || '-',
            qty: json.quantity,
            unit: json.stockUnit || 'Meter',
            total: json.total,
            amountPaid: json.amountPaid,
            status: payStatus(json.total, json.amountPaid),
            paymentMode: json.paymentMode,
            payMethod: json.payMethod,
            purchasePrice: json.purchasePrice,
            wholesalePrice: json.wholesalePrice,
            retailPrice: json.retailPrice,
            sellUnit: json.sellUnit,
            variants
        };
    } catch (error) {
        return {
            id: row && row.id,
            date: null,
            billNo: '-',
            supplierName: '-',
            productTitle: '-',
            colors: '-',
            qty: 0,
            unit: 'Meter',
            total: 0,
            amountPaid: 0,
            status: 'Unpaid',
            variants: []
        };
    }
}

function invoiceFromVoucher(v) {
    const variants = v.variants || [];
    const rate = toNum(v.purchasePrice);
    const items = variants.map((r) => {
        const qty = toNum(r.qty);
        const lineRate = toNum(r.rate != null ? r.rate : rate);
        const lineTotal = r.amount != null ? toNum(r.amount) : qty * lineRate;
        return {
            productId: r.productId,
            title: `${r.productTitle || v.productTitle} · ${r.color || ''}`.replace(/ · $/, ''),
            sku: r.sku || '',
            quantitySold: qty,
            sellUnit: r.stockUnit || v.unit,
            quantityMeters: r.meters,
            rate: lineRate,
            total: lineTotal
        };
    });
    const sub = items.reduce((sum, line) => sum + toNum(line.total), 0) || toNum(v.total);
    return {
        id: v.id,
        kind: 'stock',
        number: v.billNo,
        customerName: v.supplierName,
        customerPhone: v.supplierPhone || '',
        paymentMethod: v.status || 'Unpaid',
        amountPaid: toNum(v.amountPaid),
        subTotal: sub,
        discount: 0,
        grandTotal: toNum(v.total) || sub,
        createdAt: v.date,
        items,
        stickers: {
            title: v.productTitle,
            sku: (variants[0] && variants[0].sku) || '',
            billNo: v.billNo,
            price: v.retailPrice,
            variants
        }
    };
}

module.exports = {
    parseVoucherVariants,
    payStatus,
    voucherFields,
    serializeVoucher,
    invoiceFromVoucher
};

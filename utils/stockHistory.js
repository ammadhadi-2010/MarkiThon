const StockHistory = require('../models/StockHistory');

function logRef(json) {
    return String((json && (json.referenceNumber || json.ref)) || '').trim();
}

function inferLogUnit(json, extra) {
    const meta = extra && typeof extra === 'object' ? extra : { unit: extra };
    const fromVoucher = String(meta.voucherUnit || '').trim();
    if (fromVoucher) return fromVoucher;
    const saved = String((json && json.unit) || '').trim();
    if (saved) return saved;
    return String(meta.unit || 'Meter').trim() || 'Meter';
}

async function logStock(entry, transaction) {
    const quantity = Number(entry.quantityChange ?? entry.quantity) || 0;
    const productKey = entry.ProductId || entry.productId;
    const reference = entry.referenceNumber || entry.ref || null;
    const unit = String(entry.unit || '').trim() || null;

    return StockHistory.create({
        date: entry.date || new Date(),
        ProductId: productKey,
        productId: productKey,
        type: entry.type,
        quantityChange: quantity,
        quantity,
        balance: entry.balance,
        referenceNumber: reference,
        ref: reference,
        unit,
        ShopId: entry.ShopId || 1
    }, { transaction });
}

function serializeLog(row, extra) {
    const json = row.toJSON ? row.toJSON() : row;
    const meta = extra && typeof extra === 'object' && !extra.toJSON ? extra : { unit: extra };
    return {
        id: json.id,
        date: json.date || json.createdAt,
        ProductId: json.ProductId || json.productId,
        type: json.type,
        quantityChange: json.quantityChange ?? json.quantity,
        balance: json.balance,
        referenceNumber: json.referenceNumber || json.ref,
        unit: inferLogUnit(json, meta),
        productTitle: meta.title || json.productTitle || ''
    };
}

module.exports = { logStock, serializeLog, inferLogUnit, logRef };

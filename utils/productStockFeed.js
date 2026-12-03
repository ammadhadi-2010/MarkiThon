const StockVoucher = require('../models/StockVoucher');
const { parseVoucherVariants } = require('./stockVoucher');

function mergeSizeList(current, size) {
    const list = Array.isArray(current)
        ? current.map((s) => String(s || '').trim()).filter(Boolean)
        : [];
    const add = String(size || '').trim();
    if (add && !list.some((s) => s.toLowerCase() === add.toLowerCase())) list.push(add);
    return list;
}

function feedByProduct(vouchers) {
    const byId = {};
    (vouchers || []).forEach((row) => {
        parseVoucherVariants(row.variants).forEach((v) => {
            const id = String((v && v.productId) || '');
            if (!id || byId[id]) return;
            byId[id] = v;
        });
    });
    return byId;
}

function applyStockFeed(json, feed) {
    if (!feed) return json;
    return {
        ...json,
        color: json.color || feed.color || '',
        design: json.design || feed.design || '',
        sizes: mergeSizeList(json.sizes, feed.size)
    };
}

async function attachStockInFeed(products, shopId) {
    const list = Array.isArray(products) ? products : [];
    if (!list.length || !shopId) return list;
    const vouchers = await StockVoucher.findAll({
        where: { ShopId: shopId },
        order: [['receivedAt', 'DESC']],
        attributes: ['variants', 'receivedAt']
    });
    const byId = feedByProduct(vouchers);
    return list.map((row) => applyStockFeed(row, byId[String(row.id)]));
}

module.exports = { mergeSizeList, attachStockInFeed };

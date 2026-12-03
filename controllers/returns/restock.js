const Product = require('../../models/Product');
const { toNum } = require('../../utils/profit');
const { saleFromLine } = require('../../utils/units');
const { logStock } = require('../../utils/stockHistory');
const { sameShop, foreignProductError } = require('../../utils/shopScope');

function itemQty(item) {
    return toNum(item.quantity != null ? item.quantity : item.qty);
}

async function restockReturnItem(item, ctx, t) {
    const product = await Product.findByPk(item.productId || item.ProductId, { transaction: t });
    if (!product) {
        const err = new Error('A returned product was not found in the catalog.');
        err.status = 404;
        throw err;
    }
    if (!sameShop(product, ctx.shopId)) throw foreignProductError();
    const qty = itemQty(item);
    if (qty <= 0) return null;
    const sale = saleFromLine({
        quantitySold: qty,
        sellUnit: item.sellUnit || product.sellUnit,
        rate: item.rate
    }, product);
    const next = toNum(product.stockMeters) + sale.meters;
    product.stockMeters = next;
    await product.save({ transaction: t });
    await logStock({
        productId: product.id,
        type: 'Return',
        quantity: sale.meters,
        balance: next,
        ref: ctx.voucherNo,
        date: ctx.returnedAt,
        unit: product.stockUnit || sale.sellUnit,
        ShopId: ctx.shopId
    }, t);
    const rate = toNum(item.rate != null ? item.rate : product.retailPrice);
    return {
        ProductId: product.id,
        title: product.title,
        sku: product.sku,
        color: item.color || product.color || '',
        design: item.design || product.design || '',
        size: item.size || '',
        quantity: qty,
        rate,
        total: qty * rate,
        sellUnit: sale.sellUnit
    };
}

async function restockReturnItems(items, ctx, t) {
    const posted = [];
    for (const item of items || []) {
        const row = await restockReturnItem(item, ctx, t);
        if (row) posted.push(row);
    }
    if (!posted.length) {
        const err = new Error('Add at least one return line with quantity.');
        err.status = 400;
        throw err;
    }
    return posted;
}

module.exports = { restockReturnItems, itemQty };

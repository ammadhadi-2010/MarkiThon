const Product = require('../models/Product');
const Ledger = require('../models/Ledger');
const WholesalerLedger = require('../models/WholesalerLedger');
const { toNum } = require('./profit');
const { destroyLogsByRef } = require('./stockHistoryRef');

async function restockSaleItems(items, transaction) {
    for (const item of items || []) {
        const product = await Product.findByPk(item.ProductId, { transaction });
        if (!product) continue;
        product.stockMeters = toNum(product.stockMeters) + toNum(item.quantityMeters);
        await product.save({ transaction });
    }
}

async function revertRetailSale(bill, items, transaction) {
    await restockSaleItems(items, transaction);
    await destroyLogsByRef(bill.billNumber, transaction);
    const desc = 'Retail ' + String(bill.billNumber || '').trim();
    if (desc.trim() !== 'Retail') {
        await Ledger.destroy({
            where: { description: desc },
            transaction
        });
    }
}

async function revertWholesaleSale(order, items, transaction) {
    await restockSaleItems(items, transaction);
    await destroyLogsByRef(order.orderNumber, transaction);
    const ref = String(order.orderNumber || '').trim();
    if (ref) {
        await WholesalerLedger.destroy({ where: { ref }, transaction });
    }
}

module.exports = { revertRetailSale, revertWholesaleSale, restockSaleItems };

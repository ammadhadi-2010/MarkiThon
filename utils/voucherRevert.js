const Product = require('../models/Product');
const StockHistory = require('../models/StockHistory');
const SupplierLedger = require('../models/SupplierLedger');
const { toNum } = require('./profit');
const { destroyLogsByRef, refWhere } = require('./stockHistoryRef');

async function revertVoucherStock(billNo, transaction) {
    const ref = String(billNo || '').trim();
    if (!ref) return;
    const where = Object.assign({ type: 'Purchase' }, refWhere(ref) || {});
    const logs = await StockHistory.findAll({ where, transaction });
    for (const log of logs) {
        const pid = log.ProductId || log.productId;
        const product = pid ? await Product.findByPk(pid, { transaction }) : null;
        const qty = toNum(log.quantityChange ?? log.quantity);
        if (product) {
            product.stockMeters = Math.max(0, toNum(product.stockMeters) - qty);
            await product.save({ transaction });
        }
    }
    await destroyLogsByRef(ref, transaction);
    await SupplierLedger.destroy({ where: { ref }, transaction });
}

module.exports = { revertVoucherStock };

const { Op } = require('sequelize');
const StockHistory = require('../../models/StockHistory');
const Product = require('../../models/Product');
const StockVoucher = require('../../models/StockVoucher');
const { serializeLog, logRef } = require('../../utils/stockHistory');
const { dropOrphanLogs } = require('../../utils/stockHistoryRef');
const { activeShopId, sameShop } = require('../../utils/shopScope');

async function voucherUnitMap(shopId) {
    const rows = await StockVoucher.findAll({
        where: { ShopId: shopId },
        attributes: ['billNo', 'stockUnit']
    });
    const map = {};
    rows.forEach((row) => {
        const key = String(row.billNo || '').trim();
        if (key) map[key] = row.stockUnit || 'Meter';
    });
    return map;
}

function logMeta(row, productMeta, vouchers) {
    const json = row.toJSON ? row.toJSON() : row;
    const pid = json.ProductId || json.productId;
    const base = productMeta[pid] || productMeta || {};
    const ref = logRef(json);
    return {
        unit: base.unit || base.stockUnit,
        title: base.title,
        voucherUnit: (ref && vouchers[ref]) || ''
    };
}

function whereProduct(productId) {
    return { [Op.or]: [{ ProductId: productId }, { productId }] };
}

exports.getProductStockHistory = async (req, res) => {
    try {
        const product = await Product.findByPk(req.params.productId);
        if (!product) return res.status(404).json({ message: 'Product not found.' });
        if (!sameShop(product, await activeShopId())) {
            return res.status(403).json({ message: 'You can only view stock for this shop.' });
        }

        const logs = await StockHistory.findAll({
            where: whereProduct(req.params.productId),
            order: [['date', 'DESC'], ['createdAt', 'DESC']]
        });
        const shopId = await activeShopId();
        const live = await dropOrphanLogs(logs, shopId);
        const vouchers = await voucherUnitMap(shopId);
        const productMeta = {
            [product.id]: { unit: product.stockUnit, title: product.title }
        };

        res.status(200).json({
            product,
            logs: live.map((row) => serializeLog(row, logMeta(row, productMeta, vouchers)))
        });
    } catch (error) {
        res.status(500).json({ message: 'Error fetching stock history', error: error.message });
    }
};

exports.getStockMovement = async (req, res) => {
    try {
        const shopId = await activeShopId();
        const owned = await Product.findAll({
            where: { ShopId: shopId },
            attributes: ['id', 'stockUnit', 'title']
        });
        const ids = owned.map((row) => row.id);
        const meta = {};
        owned.forEach((row) => {
            meta[row.id] = { unit: row.stockUnit || 'Meter', title: row.title || '' };
        });
        const vouchers = await voucherUnitMap(shopId);
        const logs = ids.length ? await StockHistory.findAll({
            where: { [Op.or]: [{ ProductId: ids }, { productId: ids }] },
            order: [['date', 'DESC'], ['createdAt', 'DESC']]
        }) : [];
        const live = await dropOrphanLogs(logs, shopId);
        res.status(200).json(live.map((row) => serializeLog(row, logMeta(row, meta, vouchers))));
    } catch (error) {
        res.status(500).json({ message: 'Error fetching stock movement', error: error.message });
    }
};

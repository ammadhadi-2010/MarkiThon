const { Op } = require('sequelize');
const StockHistory = require('../models/StockHistory');
const StockVoucher = require('../models/StockVoucher');
const RetailBill = require('../models/RetailBill');
const WholesaleOrder = require('../models/WholesaleOrder');

function refWhere(ref) {
    const key = String(ref || '').trim();
    if (!key) return null;
    return {
        [Op.or]: [
            { referenceNumber: key },
            { ref: key }
        ]
    };
}

async function destroyLogsByRef(ref, transaction) {
    const where = refWhere(ref);
    if (!where) return 0;
    return StockHistory.destroy({ where, transaction });
}

async function liveRefSet(shopId) {
    const where = shopId ? { ShopId: shopId } : {};
    const [vouchers, bills, orders] = await Promise.all([
        StockVoucher.findAll({ attributes: ['billNo'], where, raw: true }),
        RetailBill.findAll({ attributes: ['billNumber'], where, raw: true }),
        WholesaleOrder.findAll({ attributes: ['orderNumber'], where, raw: true })
    ]);
    const live = new Set(['OPEN']);
    vouchers.forEach((row) => {
        if (row.billNo) live.add(String(row.billNo).trim());
    });
    bills.forEach((row) => {
        if (row.billNumber) live.add(String(row.billNumber).trim());
    });
    orders.forEach((row) => {
        if (row.orderNumber) live.add(String(row.orderNumber).trim());
    });
    return live;
}

function logRef(row) {
    const data = row.toJSON ? row.toJSON() : row;
    return String(data.referenceNumber || data.ref || '').trim();
}

async function dropOrphanLogs(logs, shopId) {
    const live = await liveRefSet(shopId);
    const keep = [];
    const dropIds = [];
    logs.forEach((row) => {
        const ref = logRef(row);
        if (!ref || live.has(ref)) keep.push(row);
        else dropIds.push(row.id);
    });
    if (dropIds.length) {
        await StockHistory.destroy({ where: { id: dropIds } });
    }
    return keep;
}

module.exports = { destroyLogsByRef, liveRefSet, dropOrphanLogs, refWhere };

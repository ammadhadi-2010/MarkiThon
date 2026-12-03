const sequelize = require('../../config/database');
const ReturnVoucher = require('../../models/ReturnVoucher');
const ReturnVoucherItem = require('../../models/ReturnVoucherItem');
const { activeShopId } = require('../../utils/shopScope');
const { loadReturnSettings } = require('./settings');
const { restockReturnItems } = require('./restock');

async function nextVoucherNo(shopId, t) {
    const count = await ReturnVoucher.count({ where: { ShopId: shopId }, transaction: t });
    return `RET-${String(count + 1).padStart(4, '0')}`;
}

function serializeVoucher(row) {
    const json = row.toJSON ? row.toJSON() : row;
    return {
        id: json.id,
        voucherNo: json.voucherNo,
        returnedAt: json.returnedAt,
        customerName: json.customerName,
        customerPhone: json.customerPhone || '',
        originalBillNo: json.originalBillNo || '',
        reason: json.reason || '',
        refundMethod: json.refundMethod,
        refundAmount: json.refundAmount,
        restocked: json.restocked,
        notes: json.notes || '',
        items: (json.items || []).map((item) => ({
            productId: item.ProductId,
            title: item.title,
            sku: item.sku,
            color: item.color,
            design: item.design,
            size: item.size,
            quantity: item.quantity,
            rate: item.rate,
            total: item.total,
            sellUnit: item.sellUnit
        }))
    };
}

exports.createReturn = async (req, res) => {
    const t = await sequelize.transaction();
    try {
        const body = req.body || {};
        const shopId = await activeShopId();
        const { settings } = await loadReturnSettings(shopId);
        const billNo = String(body.originalBillNo || '').trim();
        if (settings.requireBillNo && !billNo) {
            const err = new Error('Original bill number is required.');
            err.status = 400;
            throw err;
        }
        const voucherNo = await nextVoucherNo(shopId, t);
        const returnedAt = body.returnedAt ? new Date(body.returnedAt) : new Date();
        const restock = settings.autoRestock !== false && body.restock !== false;
        const posted = restock
            ? await restockReturnItems(body.items, { shopId, voucherNo, returnedAt }, t)
            : (body.items || []).map((item) => ({
                ProductId: item.productId,
                title: item.title,
                sku: item.sku,
                color: item.color,
                design: item.design,
                size: item.size,
                quantity: Number(item.quantity || item.qty) || 0,
                rate: Number(item.rate) || 0,
                total: (Number(item.quantity || item.qty) || 0) * (Number(item.rate) || 0),
                sellUnit: item.sellUnit
            })).filter((row) => row.quantity > 0);
        if (!posted.length) {
            const err = new Error('Add at least one return line with quantity.');
            err.status = 400;
            throw err;
        }
        const refundAmount = posted.reduce((sum, row) => sum + Number(row.total || 0), 0);
        const voucher = await ReturnVoucher.create({
            voucherNo,
            returnedAt,
            customerName: String(body.customerName || 'Walk-in Customer').trim() || 'Walk-in Customer',
            customerPhone: String(body.customerPhone || '').trim(),
            originalBillNo: billNo,
            originalBillId: body.originalBillId ? Number(body.originalBillId) : null,
            reason: String(body.reason || 'Customer return').trim(),
            refundMethod: String(body.refundMethod || settings.defaultRefund || 'Cash').trim(),
            refundAmount,
            restocked: restock,
            notes: String(body.notes || '').trim(),
            ShopId: shopId
        }, { transaction: t });
        await ReturnVoucherItem.bulkCreate(
            posted.map((row) => Object.assign({ ReturnVoucherId: voucher.id }, row)),
            { transaction: t }
        );
        await t.commit();
        const saved = await ReturnVoucher.findByPk(voucher.id, { include: [{ model: ReturnVoucherItem, as: 'items' }] });
        res.status(201).json({
            message: restock
                ? 'Return voucher saved. Stock has been restored.'
                : 'Return voucher saved without restocking.',
            voucher: serializeVoucher(saved),
            printOnSave: settings.printOnSave
        });
    } catch (error) {
        await t.rollback();
        const status = error.status || 500;
        res.status(status).json({
            message: status === 500 ? 'Could not save return voucher.' : error.message
        });
    }
};

exports.serializeVoucher = serializeVoucher;

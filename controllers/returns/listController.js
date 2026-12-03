const { Op } = require('sequelize');
const ReturnVoucher = require('../../models/ReturnVoucher');
const ReturnVoucherItem = require('../../models/ReturnVoucherItem');
const RetailBill = require('../../models/RetailBill');
const RetailBillItem = require('../../models/RetailBillItem');
const Product = require('../../models/Product');
const { activeShopId, sameShop } = require('../../utils/shopScope');
const { serializeVoucher } = require('./createController');

exports.listReturns = async (req, res) => {
    try {
        const rows = await ReturnVoucher.findAll({
            where: { ShopId: await activeShopId() },
            include: [{ model: ReturnVoucherItem, as: 'items' }],
            order: [['returnedAt', 'DESC']]
        });
        res.status(200).json(rows.map(serializeVoucher));
    } catch (error) {
        res.status(500).json({ message: 'Could not load return vouchers.' });
    }
};

exports.getReturn = async (req, res) => {
    try {
        const row = await ReturnVoucher.findByPk(req.params.id, {
            include: [{ model: ReturnVoucherItem, as: 'items' }]
        });
        if (!row || !sameShop(row, await activeShopId())) {
            return res.status(404).json({ message: 'Return voucher not found.' });
        }
        res.status(200).json(serializeVoucher(row));
    } catch (error) {
        res.status(500).json({ message: 'Could not load return voucher.' });
    }
};

function billItemJson(item) {
    const product = item.Product || {};
    const qty = Number(item.quantitySold != null ? item.quantitySold : item.quantityMeters) || 0;
    return {
        productId: item.ProductId,
        title: product.title || 'Product',
        sku: product.sku || '',
        color: product.color || '',
        design: product.design || '',
        imageUrl: product.imageUrl || '',
        quantity: qty,
        rate: Number(item.rate) || 0,
        sellUnit: item.sellUnit || product.sellUnit || product.stockUnit || 'Meter',
        stockMeters: product.stockMeters
    };
}

exports.searchReturnBills = async (req, res) => {
    try {
        const shopId = await activeShopId();
        const term = String(req.query.q || '').trim();
        const where = { ShopId: shopId };
        if (term) {
            where[Op.or] = [
                { billNumber: { [Op.iLike]: `%${term}%` } },
                { customerName: { [Op.iLike]: `%${term}%` } },
                { customerPhone: { [Op.iLike]: `%${term}%` } }
            ];
        }
        const bills = await RetailBill.findAll({
            where,
            include: [{
                model: RetailBillItem,
                as: 'items',
                include: [{ model: Product, attributes: ['id', 'title', 'sku', 'color', 'design', 'imageUrl', 'sellUnit', 'stockUnit', 'stockMeters'] }]
            }],
            order: [['createdAt', 'DESC']],
            limit: 20
        });
        res.status(200).json(bills.map((bill) => ({
            id: bill.id,
            billNumber: bill.billNumber,
            customerName: bill.customerName,
            customerPhone: bill.customerPhone || '',
            grandTotal: bill.grandTotal,
            paymentMethod: bill.paymentMethod,
            items: (bill.items || []).map(billItemJson)
        })));
    } catch (error) {
        res.status(500).json({ message: 'Could not search original bills.' });
    }
};

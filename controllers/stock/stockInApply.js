const Product = require('../../models/Product');
const Supplier = require('../../models/Supplier');
const { toNum } = require('../../utils/profit');
const { logSupplierPurchase, logSupplierPayment } = require('../../utils/supplierPurchase');
const { receiveColorRow } = require('./receiveVariants');
const { applyStockReceive } = require('./receiveApply');
const { activeShopId, sameShop, foreignProductError } = require('../../utils/shopScope');
const { parseDataImage } = require('../../utils/safeUpload');

function safeProof(raw) {
    const text = String(raw || '').trim();
    if (!text) return '';
    if (parseDataImage(text)) return text;
    if (/^https?:\/\//i.test(text)) return text.slice(0, 500);
    return '';
}

function pickDate(body) {
    const receivedAt = new Date();
    const raw = body.receivedAt || body.invoiceDate;
    if (!raw) return receivedAt;
    const picked = new Date(raw);
    if (Number.isNaN(picked.getTime())) return receivedAt;
    picked.setHours(receivedAt.getHours(), receivedAt.getMinutes(), receivedAt.getSeconds());
    return picked;
}

function paidNow(mode, amount, total) {
    if (mode === 'credit') return 0;
    if (mode === 'partial') return Math.min(Math.max(toNum(amount), 0), total);
    return total;
}

function itemVariant(item) {
    const qty = toNum(item.qty != null ? item.qty : item.quantity);
    const color = String(item.color || 'Default').trim() || 'Default';
    return {
        color,
        design: String(item.design || '').trim(),
        qty,
        size: String(item.size || '').trim(),
        thaan: toNum(item.thaan),
        per: toNum(item.perThaan || item.per)
    };
}

async function applyOneItem(item, ctx, t) {
    const product = await Product.findByPk(item.productId, { transaction: t });
    if (!product) {
        const err = new Error('A catalog product on this voucher was not found.');
        err.status = 404;
        throw err;
    }
    if (!sameShop(product, ctx.shopId)) throw foreignProductError();
    const variant = itemVariant(item);
    if (variant.qty < 0 || toNum(item.purchasePrice != null ? item.purchasePrice : item.rate) < 0) {
        const err = new Error('Quantity and purchase rate must be zero or greater.');
        err.status = 400;
        throw err;
    }
    if (variant.qty <= 0) return null;
    const rate = toNum(item.purchasePrice != null ? item.purchasePrice : item.rate);
    const amount = item.purchaseTotal === undefined || item.purchaseTotal === ''
        ? rate * variant.qty
        : toNum(item.purchaseTotal);
    const posted = await receiveColorRow({
        base: product,
        variant,
        unit: item.stockUnit || product.stockUnit || 'Meter',
        sellUnit: item.sellUnit || product.sellUnit,
        rate,
        wholesale: item.wholesalePrice,
        retail: item.retailPrice,
        minRate: item.minSellingRate,
        supplierId: ctx.supplierId,
        billNo: ctx.billNo,
        receivedAt: ctx.receivedAt,
        ShopId: ctx.shopId,
        t
    });
    product.purchasePrice = rate;
    if (item.wholesalePrice !== undefined && item.wholesalePrice !== '') {
        product.wholesalePrice = toNum(item.wholesalePrice);
    }
    if (item.retailPrice !== undefined && item.retailPrice !== '') {
        product.retailPrice = toNum(item.retailPrice);
    }
    if (item.minSellingRate !== undefined) product.minSellingRate = toNum(item.minSellingRate);
    product.supplierId = ctx.supplierId;
    await product.save({ transaction: t });
    return Object.assign(posted, {
        productTitle: product.title,
        rate,
        amount,
        stockUnit: item.stockUnit,
        sellUnit: item.sellUnit,
        wholesale: item.wholesalePrice,
        retail: item.retailPrice,
        minRate: item.minSellingRate
    });
}

async function applyStockInBatch(body, t) {
    const items = Array.isArray(body.items) ? body.items : [];
    if (!items.length) return applyStockReceive(body, t);
    const shopId = await activeShopId();
    const supplierId = Number(body.supplierId);
    const supplier = supplierId ? await Supplier.findByPk(supplierId, { transaction: t }) : null;
    if (!supplier) {
        const err = new Error('Select a supplier for this receipt.');
        err.status = 400;
        throw err;
    }
    if (supplier.ShopId && !sameShop(supplier, shopId)) throw foreignProductError();
    const billNo = String(body.billNo || body.refBillNo || '').trim()
        || `GRN-${Date.now().toString().slice(-6)}`;
    const receivedAt = pickDate(body);
    const ctx = { shopId, supplierId, billNo, receivedAt };
    const posted = [];
    for (const item of items) {
        const row = await applyOneItem(item, ctx, t);
        if (row) posted.push(row);
    }
    if (!posted.length) {
        const err = new Error('Add at least one product row with quantity.');
        err.status = 400;
        throw err;
    }
    const total = posted.reduce((s, r) => s + toNum(r.amount), 0);
    const qty = posted.reduce((s, r) => s + toNum(r.qty), 0);
    const mode = String(body.paymentMode || body.paymentStatus || 'full');
    const paid = paidNow(mode, body.amountPaid != null ? body.amountPaid : body.paidAmount, total);
    const titles = [...new Set(posted.map((r) => r.productTitle).filter(Boolean))].join(', ');
    await logSupplierPurchase({
        supplierId,
        qty,
        unitPrice: qty ? total / qty : 0,
        amount: total,
        ref: billNo,
        productId: posted[0].product.id,
        note: `Purchase ${billNo}: ${titles}`,
        invoiceImage: safeProof(body.invoiceImage || body.invoicePhoto),
        entryDate: receivedAt,
        transaction: t
    });
    await logSupplierPayment({
        supplierId,
        amount: paid,
        method: body.payMethod,
        ref: billNo,
        note: paid < total
            ? `Installment 1 on ${billNo} (remaining Rs. ${(total - paid).toFixed(0)})`
            : `Payment on ${billNo}`,
        paymentProof: mode === 'credit' ? '' : safeProof(body.paymentProof || body.paymentSlip),
        entryDate: receivedAt,
        transaction: t
    });
    return {
        product: posted[0].product,
        supplier,
        posted,
        qty,
        unit: posted[0].stockUnit || 'Meter',
        rate: qty ? total / qty : 0,
        total,
        paid,
        mode,
        billNo,
        receivedAt,
        titles,
        shopId
    };
}

module.exports = { applyStockInBatch };

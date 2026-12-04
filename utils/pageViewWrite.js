const PageView = require('../models/PageView');
const ShopProfile = require('../models/ShopProfile');
const Product = require('../models/Product');

const KINDS = new Set(['shop', 'product', 'category']);

function cleanKind(value) {
    const kind = String(value || '').trim().toLowerCase();
    return KINDS.has(kind) ? kind : '';
}

async function labelShop(shopId, fallback) {
    const id = Number(shopId) || 0;
    if (!id) return String(fallback || '').trim();
    const row = await ShopProfile.findOne({ where: { ShopId: id }, attributes: ['shopName'] });
    return (row && row.shopName) || String(fallback || '').trim();
}

async function labelProduct(productId, fallback) {
    const id = String(productId || '').trim();
    if (!id) return { title: String(fallback || '').trim(), shopId: 0 };
    const row = await Product.findByPk(id, { attributes: ['title', 'ShopId'] });
    if (!row) return { title: String(fallback || '').trim(), shopId: 0 };
    return { title: row.title || String(fallback || '').trim(), shopId: Number(row.ShopId) || 0 };
}

async function startPageView(actor, body) {
    const pageKind = cleanKind(body && body.pageKind);
    if (!actor || !pageKind) return null;
    const productId = String((body && body.productId) || '').trim().slice(0, 80);
    const product = productId ? await labelProduct(productId, body.productTitle) : { title: '', shopId: 0 };
    let shopId = Number((body && body.shopId) || product.shopId) || null;
    const shopName = await labelShop(shopId, (body && body.shopName) || '');
    const now = new Date();
    return PageView.create({
        accountKind: actor.accountKind,
        accountId: actor.accountId,
        email: actor.email,
        pageKind,
        path: String((body && body.path) || '').trim().slice(0, 180),
        shopId,
        shopName,
        productId,
        productTitle: product.title || String((body && body.productTitle) || '').trim().slice(0, 120),
        categorySlug: String((body && body.categorySlug) || '').trim().slice(0, 80),
        seconds: 0,
        startedAt: now,
        lastPingAt: now
    });
}

async function pingPageView(actor, id, seconds) {
    if (!actor || !id) return null;
    const row = await PageView.findByPk(id);
    if (!row || row.accountId !== actor.accountId) return null;
    const next = Math.min(7200, Math.max(Number(row.seconds) || 0, Number(seconds) || 0));
    await row.update({ seconds: next, lastPingAt: new Date() });
    return row;
}

module.exports = { startPageView, pingPageView, cleanKind };

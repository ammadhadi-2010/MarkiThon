const LoginEvent = require('../models/LoginEvent');
const { applyBuyerAttribution, attributionFromReq, normalizeAttr } = require('./buyerAttribution');

async function recordAccountLogin(row, kind, source, attr) {
    if (!row) return;
    try {
        const bits = normalizeAttr(attr);
        if (kind === 'customer') await applyBuyerAttribution(row, bits);
        row.lastLoginAt = new Date();
        row.loginCount = Number(row.loginCount || 0) + 1;
        await row.save();
        await LoginEvent.create({
            accountKind: kind,
            accountId: String(row.id),
            email: String(row.email || ''),
            source: String(source || 'email'),
            referralCode: String(row.referredByCode || bits.referralCode || ''),
            vendorId: kind === 'shopkeeper' ? row.id : (row.referredByVendorId || null),
            sourceShopId: Number(row.sourceShopId || bits.sourceShopId) || null
        });
    } catch (error) {
        console.warn('[login-track]', error.message);
    }
}

function referralFromReq(req) {
    return attributionFromReq(req).referralCode;
}

module.exports = { recordAccountLogin, applyReferral: applyBuyerAttribution, referralFromReq };

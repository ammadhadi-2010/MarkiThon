const LoginEvent = require('../models/LoginEvent');
const { findVendorByReferral } = require('./referralCode');

async function applyReferral(buyer, code) {
    if (!buyer || buyer.referredByVendorId) return buyer;
    const vendor = await findVendorByReferral(code);
    if (!vendor) return buyer;
    buyer.referredByVendorId = vendor.id;
    buyer.referredByCode = vendor.referralCode || code;
    await buyer.save();
    return buyer;
}

async function recordAccountLogin(row, kind, source, referralCode) {
    if (!row) return;
    try {
        if (kind === 'customer') await applyReferral(row, referralCode);
        row.lastLoginAt = new Date();
        row.loginCount = Number(row.loginCount || 0) + 1;
        await row.save();
        await LoginEvent.create({
            accountKind: kind,
            accountId: String(row.id),
            email: String(row.email || ''),
            source: String(source || 'email'),
            referralCode: String(row.referredByCode || referralCode || ''),
            vendorId: kind === 'shopkeeper' ? row.id : (row.referredByVendorId || null)
        });
    } catch (error) {
        console.warn('[login-track]', error.message);
    }
}

function referralFromReq(req) {
    const body = (req && req.body) || {};
    return String(body.referralCode || body.ref || '').trim();
}

module.exports = { recordAccountLogin, applyReferral, referralFromReq };

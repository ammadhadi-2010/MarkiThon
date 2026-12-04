const VendorAccount = require('../models/VendorAccount');

function fallbackCode(vendor) {
    const sku = String(vendor.shopkeeperId || '').trim();
    if (sku) return sku;
    return 'MT-' + String(vendor.id || '').replace(/-/g, '').slice(0, 8).toUpperCase();
}

async function ensureVendorReferral(vendor) {
    if (!vendor) return '';
    if (vendor.referralCode) return vendor.referralCode;
    let code = fallbackCode(vendor);
    const clash = await VendorAccount.findOne({ where: { referralCode: code } });
    if (clash && clash.id !== vendor.id) code = code + '-' + String(Date.now()).slice(-4);
    vendor.referralCode = code;
    await vendor.save();
    return code;
}

async function findVendorByReferral(code) {
    const raw = String(code || '').trim();
    if (!raw) return null;
    const byCode = await VendorAccount.findOne({ where: { referralCode: raw } });
    if (byCode) return byCode;
    return VendorAccount.findOne({ where: { shopkeeperId: raw } });
}

module.exports = { ensureVendorReferral, findVendorByReferral };

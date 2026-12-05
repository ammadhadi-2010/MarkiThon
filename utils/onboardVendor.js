const crypto = require('crypto');
const VendorAccount = require('../models/VendorAccount');
const BuyerAccount = require('../models/BuyerAccount');
const { hashPassword, cleanEmail } = require('./authCrypto');
const { nextShopkeeperId } = require('./vendorProfile');
const { ensureVendorShopBound } = require('./vendorShopBind');
const { ensureVendorReferral } = require('./referralCode');
const { isPlatformAdminEmail } = require('./platformEmails');

const PENDING = 'Pending Admin Approval';

function isVendorRole(role) {
    return role === 'vendor' || role === 'shopkeeper';
}

async function vendorFromCustomer(buyer) {
    const email = cleanEmail(buyer && buyer.email);
    if (!email || isPlatformAdminEmail(email)) return null;
    let vendor = await VendorAccount.findOne({ where: { email } });
    if (vendor) {
        await ensureVendorShopBound(vendor);
        await ensureVendorReferral(vendor);
        return vendor;
    }
    const name = String(buyer.name || email.split('@')[0] || 'Owner').trim().slice(0, 80) || 'Owner';
    const phone = String(buyer.phone || '').replace(/[^\d]/g, '');
    const google = buyer.authProvider === 'google' || !buyer.password;
    const localHash = buyer.password && /^\$2[aby]\$/.test(String(buyer.password || ''))
        ? buyer.password
        : null;
    vendor = await VendorAccount.create({
        shopkeeperId: await nextShopkeeperId(),
        shopName: name,
        ownerName: name,
        email,
        phone: phone.length >= 10 ? phone : '',
        address: String(buyer.address || '').trim() || 'Address pending',
        password: localHash || await hashPassword('google:' + crypto.randomBytes(18).toString('hex')),
        authProvider: google ? 'google' : 'email',
        hasLocalPassword: Boolean(localHash) && !google,
        status: PENDING
    });
    await ensureVendorShopBound(vendor);
    await ensureVendorReferral(vendor);
    return vendor;
}

async function ensureOnboardingVendor(auth) {
    if (!auth || !auth.sub) return null;
    if (isVendorRole(auth.role)) {
        const vendor = await VendorAccount.findByPk(auth.sub);
        if (!vendor) return null;
        await ensureVendorShopBound(vendor);
        return vendor;
    }
    if (auth.role !== 'customer') return null;
    const buyer = await BuyerAccount.findByPk(auth.sub);
    if (!buyer) return null;
    return vendorFromCustomer(buyer);
}

module.exports = { ensureOnboardingVendor, PENDING };

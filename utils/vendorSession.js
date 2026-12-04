const { signAuth, setAuthCookie } = require('./authToken');
const { publicVendor } = require('./vendorProfile');
const { ensureVendorShopBound } = require('./vendorShopBind');
const { ensureVendorReferral } = require('./referralCode');
const { recordAccountLogin } = require('./recordLogin');

function vendorAppHome(vendor) {
    return vendor && vendor.status === 'Active' ? '/dashboard' : '/settings';
}

function pendingShopMessage() {
    return 'Pending Admin Approval. Complete Profile Settings now. Dashboard, Inventory, and POS unlock after an admin approves your shop.';
}

async function issueVendorSession(res, vendor, extra) {
    const pack = Object.assign({}, extra || {});
    const source = pack.source || 'vendor';
    delete pack.source;
    const shopId = await ensureVendorShopBound(vendor);
    await ensureVendorReferral(vendor);
    await recordAccountLogin(vendor, 'shopkeeper', source, '');
    const token = signAuth({
        sub: vendor.id,
        role: 'vendor',
        status: vendor.status,
        shopId
    }, '30d');
    setAuthCookie(res, token);
    const pending = vendor.status !== 'Active';
    const user = publicVendor(vendor);
    return res.status(200).json(Object.assign({
        token,
        role: 'shopkeeper',
        redirect: vendorAppHome(vendor),
        pending,
        user,
        shopId,
        shopName: user.shopName,
        fullName: user.ownerName || user.shopName,
        accountKind: 'shopkeeper',
        message: pending ? pendingShopMessage() : 'Signed in as shopkeeper.'
    }, pack));
}

module.exports = { vendorAppHome, pendingShopMessage, issueVendorSession };

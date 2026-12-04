const { signAuth, setAuthCookie } = require('./authToken');
const { publicVendor } = require('./vendorProfile');
const { ensureVendorShopBound } = require('./vendorShopBind');
const { ensureVendorReferral } = require('./referralCode');
const { recordAccountLogin } = require('./recordLogin');
const { shopOpsFlags, withOpsFlags, LOCK_MESSAGE } = require('./shopOpsAccess');

function vendorAppHome(flags) {
    return flags && flags.opsUnlocked ? '/dashboard' : '/settings';
}

function pendingShopMessage() {
    return LOCK_MESSAGE;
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
    vendor.shopId = shopId;
    const flags = await shopOpsFlags(vendor);
    const user = withOpsFlags(publicVendor(vendor), flags);
    const pending = !flags.opsUnlocked;
    return res.status(200).json(Object.assign({
        token,
        role: 'shopkeeper',
        redirect: vendorAppHome(flags),
        pending,
        user,
        shopId,
        shopName: user.shopName,
        fullName: user.ownerName || user.shopName,
        accountKind: user.accountKind,
        message: pending ? pendingShopMessage() : 'Signed in as shopkeeper.'
    }, pack));
}

module.exports = { vendorAppHome, pendingShopMessage, issueVendorSession };

const BuyerAccount = require('../models/BuyerAccount');
const VendorAccount = require('../models/VendorAccount');
const { shopOpsFlags } = require('./shopOpsAccess');

async function actorFromAuth(auth) {
    if (!auth || !auth.sub) return null;
    const role = String(auth.role || '');
    if (role === 'customer' || role === 'buyer') {
        const buyer = await BuyerAccount.findByPk(auth.sub);
        if (!buyer) return null;
        return {
            accountKind: 'customer',
            accountId: String(buyer.id),
            email: String(buyer.email || '')
        };
    }
    if (role !== 'vendor' && role !== 'shopkeeper') return null;
    const vendor = await VendorAccount.findByPk(auth.sub);
    if (!vendor) return null;
    const flags = await shopOpsFlags(vendor);
    return {
        accountKind: flags.opsUnlocked ? 'shopkeeper' : 'visitor',
        accountId: String(vendor.id),
        email: String(vendor.email || '')
    };
}

module.exports = { actorFromAuth };

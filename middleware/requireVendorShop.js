const { requireRole } = require('./authGuard');
const VendorAccount = require('../models/VendorAccount');
const { ensureVendorShopBound } = require('../utils/vendorShopBind');
const { runWithShopContext } = require('../utils/shopScope');
const { scrubClientShopId } = require('./tenantGuard');
const { shopOpsFlags, LOCK_MESSAGE } = require('../utils/shopOpsAccess');

const vendorRole = requireRole('vendor');

function denyOps(res) {
    return res.status(403).json({
        code: 'PENDING_APPROVAL',
        message: LOCK_MESSAGE
    });
}

/** Require submitted + admin-approved shopkeeper before shop operations (inventory, POS). */
function requireVendorShop(req, res, next) {
    vendorRole(req, res, async () => {
        try {
            const vendor = await VendorAccount.findByPk(req.auth.sub);
            if (!vendor) {
                return res.status(401).json({ message: 'Sign in as a shopkeeper to continue.' });
            }
            const shopId = await ensureVendorShopBound(vendor);
            if (!shopId) {
                return res.status(403).json({ message: 'No shop is linked to this account.' });
            }
            vendor.shopId = shopId;
            const flags = await shopOpsFlags(vendor);
            if (!flags.opsUnlocked) return denyOps(res);
            req.auth.shopId = shopId;
            req.shopId = shopId;
            req.vendor = vendor;
            req.shopOps = flags;
            scrubClientShopId(req);
            return runWithShopContext(shopId, 'vendor', () => next());
        } catch (error) {
            return res.status(500).json({ message: 'Could not verify shop ownership.' });
        }
    });
}

module.exports = { requireVendorShop };

const { requireAuth } = require('./authGuard');
const { ensureOnboardingVendor } = require('../utils/onboardVendor');
const { runWithShopContext } = require('../utils/shopScope');
const { scrubClientShopId } = require('./tenantGuard');
const { signAuth, setAuthCookie } = require('../utils/authToken');

function requireOnboardingShop(req, res, next) {
    requireAuth(req, res, async () => {
        try {
            const role = req.auth && req.auth.role;
            if (role === 'admin') {
                return res.status(403).json({
                    message: 'Use a customer or shopkeeper account to set up a shop.'
                });
            }
            const fromCustomer = role === 'customer';
            const vendor = await ensureOnboardingVendor(req.auth);
            if (!vendor) {
                return res.status(401).json({ message: 'Sign in to continue shop setup.' });
            }
            const shopId = Number(vendor.shopId) || 0;
            if (!shopId) {
                return res.status(403).json({ message: 'No shop is linked to this account.' });
            }
            req.auth.sub = vendor.id;
            req.auth.role = 'vendor';
            req.auth.status = vendor.status;
            req.auth.shopId = shopId;
            req.auth.fromCustomer = fromCustomer;
            req.shopId = shopId;
            req.vendor = vendor;
            scrubClientShopId(req);
            if (fromCustomer) {
                setAuthCookie(res, signAuth({
                    sub: vendor.id,
                    role: 'vendor',
                    status: vendor.status,
                    shopId
                }, '30d'));
            }
            return runWithShopContext(shopId, 'vendor', () => next());
        } catch (error) {
            return res.status(500).json({ message: 'Could not open shop setup.' });
        }
    });
}

module.exports = { requireOnboardingShop };

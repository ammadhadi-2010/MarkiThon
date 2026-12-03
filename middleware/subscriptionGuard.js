const { loadAndSync, snapshot } = require('../utils/subscriptionExpiry');

const EXPIRED_MESSAGE = 'Your package has expired. Please renew to continue using the inventory system.';

async function requireActiveSubscription(req, res, next) {
    try {
        const shopId = Number(req.shopId || (req.auth && req.auth.shopId) || 0);
        if (!shopId) {
            return res.status(403).json({
                code: 'PACKAGE_EXPIRED',
                message: EXPIRED_MESSAGE,
                subscriptionEndDate: null
            });
        }
        const row = await loadAndSync(shopId);
        const now = Date.now();
        const view = snapshot(row, now);
        req.subscription = view;
        if (view.expired) {
            return res.status(403).json({
                code: 'PACKAGE_EXPIRED',
                message: EXPIRED_MESSAGE,
                subscriptionEndDate: view.subscriptionEndDate
            });
        }
        return next();
    } catch (error) {
        return res.status(500).json({ message: 'Could not verify the subscription package.' });
    }
}

function subscriptionWriteGuard(req, res, next) {
    const method = String(req.method || 'GET').toUpperCase();
    if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return next();
    return requireActiveSubscription(req, res, next);
}

module.exports = {
    requireActiveSubscription,
    subscriptionWriteGuard,
    EXPIRED_MESSAGE
};

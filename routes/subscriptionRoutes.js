const express = require('express');
const { requireRole } = require('../middleware/authGuard');
const { requireVendorShop } = require('../middleware/requireVendorShop');
const {
    getPlans,
    savePlans,
    getShopSubscription,
    subscribeStep4,
    overrideShopLimits,
    approvePayment,
    listPendingPayments
} = require('../controllers/subscriptionController');
const {
    getTenantSubscription,
    putTenantTerm
} = require('../controllers/subscriptionTermController');

const router = express.Router();
const adminOnly = requireRole('admin');

router.get('/plans', getPlans);
router.get('/shop', requireVendorShop, getShopSubscription);
router.post('/subscribe', requireVendorShop, subscribeStep4);
router.get('/pending-payments', adminOnly, listPendingPayments);
router.post('/approve-payment', adminOnly, approvePayment);
router.put('/plans', adminOnly, savePlans);
router.post('/plans', adminOnly, savePlans);
router.put('/shop-limits', adminOnly, overrideShopLimits);
router.post('/shop-limits', adminOnly, overrideShopLimits);
router.get('/tenant/:shopId', adminOnly, getTenantSubscription);
router.put('/tenant/:shopId', adminOnly, putTenantTerm);
router.post('/tenant/:shopId', adminOnly, putTenantTerm);

module.exports = router;

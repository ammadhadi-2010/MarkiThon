const express = require('express');
const router = express.Router();
const { createSale, getSales } = require('../../controllers/billing/saleController');
const { requireVendorShop } = require('../../middleware/requireVendorShop');
const { subscriptionWriteGuard } = require('../../middleware/subscriptionGuard');

router.use(requireVendorShop);
router.use(subscriptionWriteGuard);
router.post('/create', createSale);
router.get('/list', getSales);

module.exports = router;

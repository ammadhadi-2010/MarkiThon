const express = require('express');
const router = express.Router();
const { createOrder, getOrders, getOrder, deleteOrder } = require('../../controllers/wholesale/wholesaleController');
const { updateWholesale } = require('../../controllers/billing/billReviseController');
const { requireVendorShop } = require('../../middleware/requireVendorShop');
const { subscriptionWriteGuard } = require('../../middleware/subscriptionGuard');

router.use(requireVendorShop);
router.use(subscriptionWriteGuard);
router.post('/create', createOrder);
router.get('/list', getOrders);
router.get('/:id', getOrder);
router.put('/:id', updateWholesale);
router.delete('/:id', deleteOrder);

module.exports = router;

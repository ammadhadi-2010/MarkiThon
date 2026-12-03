const express = require('express');
const { requireRole } = require('../../middleware/authGuard');
const { orders, createOrder, updateOrder } = require('../../controllers/admin/orders/orders');

const router = express.Router();
const adminOnly = requireRole('admin');

router.get('/orders', adminOnly, orders);
router.post('/orders', adminOnly, createOrder);
router.post('/orders/:id', adminOnly, updateOrder);

module.exports = router;

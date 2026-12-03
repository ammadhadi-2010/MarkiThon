const express = require('express');
const { requireRole } = require('../../middleware/authGuard');
const { customers, createCustomer, updateCustomer } = require('../../controllers/admin/customers/customers');

const router = express.Router();
const adminOnly = requireRole('admin');

router.get('/customers', adminOnly, customers);
router.post('/customers', adminOnly, createCustomer);
router.post('/customers/:id', adminOnly, updateCustomer);

module.exports = router;

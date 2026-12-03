const express = require('express');
const { requireRole } = require('../../middleware/authGuard');
const {
    listProducts,
    setStatus,
    removeProduct,
    bulkProducts
} = require('../../controllers/admin/products/status');

const router = express.Router();
const adminOnly = requireRole('admin');

router.get('/products', adminOnly, listProducts);
router.post('/products/bulk', adminOnly, bulkProducts);
router.put('/products/:id/status', adminOnly, setStatus);
router.post('/products/:id/status', adminOnly, setStatus);
router.delete('/products/:id', adminOnly, removeProduct);
router.post('/products/:id/delete', adminOnly, removeProduct);

module.exports = router;

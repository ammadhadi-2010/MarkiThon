const express = require('express');
const { products, createProduct, updateProduct, bulkProducts } = require('../../controllers/admin/products/catalog');

const router = express.Router();
router.get('/products', products);
router.post('/products/bulk', bulkProducts);
router.post('/products', createProduct);
router.post('/products/:id', updateProduct);

module.exports = router;

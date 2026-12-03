const express = require('express');
const router = express.Router();
const {
    addProduct,
    getProducts,
    updateProduct,
    deleteProduct,
    recordBreakage
} = require('../../controllers/inventory/productController');
const { getPublicProduct } = require('../../controllers/publicProductController');
const { listProductReviews, addProductReview } = require('../../controllers/productReviewController');
const { requireVendorShop } = require('../../middleware/requireVendorShop');
const { requireActiveSubscription } = require('../../middleware/subscriptionGuard');

router.post('/add', requireVendorShop, requireActiveSubscription, addProduct);
router.get('/list', requireVendorShop, getProducts);
router.get('/:id/reviews', listProductReviews);
router.post('/:id/reviews', addProductReview);
router.get('/:id', getPublicProduct);
router.put('/:id', requireVendorShop, requireActiveSubscription, updateProduct);
router.post('/:id/breakage', requireVendorShop, requireActiveSubscription, recordBreakage);
router.delete('/:id', requireVendorShop, requireActiveSubscription, deleteProduct);

module.exports = router;

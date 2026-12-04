const express = require('express');
const { listByShopType, listSubcategories } = require('../controllers/publicCategoryController');
const { requireVendorShop } = require('../middleware/requireVendorShop');
const { requireOnboardingShop } = require('../middleware/requireOnboardingShop');

const router = express.Router();
router.get('/', requireOnboardingShop, listByShopType);
router.get('/subcategories', requireVendorShop, listSubcategories);

module.exports = router;

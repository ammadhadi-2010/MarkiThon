const express = require('express');
const {
    shops,
    shopOne,
    createShop,
    updateShop,
    liveProfile
} = require('../../controllers/admin/shops/shops');
const { vendors, updateVendor } = require('../../controllers/admin/shops/vendors');

const router = express.Router();
router.get('/vendors', vendors);
router.post('/vendors/:id', updateVendor);
router.get('/shops', shops);
router.get('/shop-profile', liveProfile);
router.get('/shops/:id', shopOne);
router.post('/shops', createShop);
router.post('/shops/:id', updateShop);

module.exports = router;

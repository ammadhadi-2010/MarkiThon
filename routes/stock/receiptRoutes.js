const express = require('express');
const router = express.Router();
const { listVouchers, getVoucher } = require('../../controllers/stock/voucherList');
const { requireVendorShop } = require('../../middleware/requireVendorShop');

router.use(requireVendorShop);
router.get('/', listVouchers);
router.get('/:id', getVoucher);

module.exports = router;

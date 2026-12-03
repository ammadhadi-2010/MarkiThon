const express = require('express');
const router = express.Router();
const { getProductStockHistory, getStockMovement } = require('../../controllers/stock/stockController');
const { receiveStock } = require('../../controllers/stock/receiveController');
const { receiveStockBatch } = require('../../controllers/stock/stockInController');
const { listVouchers, getVoucher } = require('../../controllers/stock/voucherList');
const { updateVoucher, deleteVoucher } = require('../../controllers/stock/voucherMutate');
const { requireVendorShop } = require('../../middleware/requireVendorShop');
const { subscriptionWriteGuard } = require('../../middleware/subscriptionGuard');

router.use(requireVendorShop);
router.use(subscriptionWriteGuard);
router.post('/receive', receiveStock);
router.post('/receipt', receiveStockBatch);
router.get('/vouchers', listVouchers);
router.get('/vouchers/:id', getVoucher);
router.put('/vouchers/:id', updateVoucher);
router.delete('/vouchers/:id', deleteVoucher);
router.get('/stock-movement', getStockMovement);
router.get('/:productId/stock-history', getProductStockHistory);

module.exports = router;

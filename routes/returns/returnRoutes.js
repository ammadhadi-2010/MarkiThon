const express = require('express');
const router = express.Router();
const { requireVendorShop } = require('../../middleware/requireVendorShop');
const { createReturn } = require('../../controllers/returns/createController');
const { listReturns, getReturn, searchReturnBills } = require('../../controllers/returns/listController');
const { getReturnSettings, saveReturnSettings } = require('../../controllers/returns/settings');

router.use(requireVendorShop);
router.get('/settings', getReturnSettings);
router.put('/settings', saveReturnSettings);
router.get('/bills', searchReturnBills);
router.get('/', listReturns);
router.post('/', createReturn);
router.get('/:id', getReturn);

module.exports = router;

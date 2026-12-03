const express = require('express');
const { requireRole } = require('../middleware/authGuard');
const {
    overview,
    createPackage,
    updatePackage,
    renewShop,
    history
} = require('../controllers/adminSubscriptionController');

const router = express.Router();
const adminOnly = requireRole('admin');

router.get('/overview', adminOnly, overview);
router.post('/packages', adminOnly, createPackage);
router.put('/packages/:id', adminOnly, updatePackage);
router.post('/shops/:shopId/renew', adminOnly, renewShop);
router.get('/history', adminOnly, history);

module.exports = router;

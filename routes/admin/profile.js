const express = require('express');
const { requireRole } = require('../../middleware/authGuard');
const {
    getProfile,
    updateProfile,
    updatePassword,
    uploadAvatar
} = require('../../controllers/admin/profile/profile');

const router = express.Router();
const adminOnly = requireRole('admin');

router.get('/profile', adminOnly, getProfile);
router.put('/profile', adminOnly, updateProfile);
router.post('/profile', adminOnly, updateProfile);
router.put('/profile/password', adminOnly, updatePassword);
router.post('/profile/password', adminOnly, updatePassword);
router.post('/profile/avatar', adminOnly, uploadAvatar);

module.exports = router;

const express = require('express');
const { requireOnboardingShop } = require('../middleware/requireOnboardingShop');
const { getProfile, saveProfile } = require('../controllers/vendorProfileController');
const { saveSecurity, changePassword, webauthnBegin, webauthnFinish } = require('../controllers/vendorSecurityController');

const router = express.Router();
const setupAuth = requireOnboardingShop;

router.get('/profile', setupAuth, getProfile);
router.put('/profile', setupAuth, saveProfile);
router.post('/profile', setupAuth, saveProfile);
router.put('/security', setupAuth, saveSecurity);
router.post('/security', setupAuth, saveSecurity);
router.put('/change-password', setupAuth, changePassword);
router.post('/change-password', setupAuth, changePassword);
router.post('/security/webauthn/begin', setupAuth, webauthnBegin);
router.post('/security/webauthn/finish', setupAuth, webauthnFinish);

module.exports = router;

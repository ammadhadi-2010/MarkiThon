const express = require('express');
const { requireRole } = require('../middleware/authGuard');
const { adminLogin, adminMe, adminUpdateProfile, adminUpdatePassword, logout } = require('../controllers/admin/auth/login');
const { vendorRegister, vendorLogin, vendorMe, vendorWebauthnBegin, vendorWebauthnFinish } = require('../controllers/authVendorController');
const {
    customerRegister,
    customerLogin,
    customerForgot,
    customerReset,
    customerMe
} = require('../controllers/authCustomerController');
const { googleConfig, googleSignIn } = require('../controllers/googleAuthController');
const { unifiedLogin } = require('../controllers/authUnifiedController');
const { authLimiter } = require('../middleware/rateLimits');

const router = express.Router();
const limitAuth = authLimiter();

router.post('/login', limitAuth, unifiedLogin);
router.post('/admin/login', limitAuth, adminLogin);
router.get('/admin/me', requireRole('admin'), adminMe);
router.put('/admin/profile', requireRole('admin'), adminUpdateProfile);
router.post('/admin/profile', requireRole('admin'), adminUpdateProfile);
router.post('/admin/password', limitAuth, requireRole('admin'), adminUpdatePassword);

router.post('/vendor/register', limitAuth, vendorRegister);
router.post('/vendor/login', limitAuth, vendorLogin);
router.post('/vendor/webauthn/begin', vendorWebauthnBegin);
router.post('/vendor/webauthn/finish', vendorWebauthnFinish);
router.get('/vendor/me', requireRole('vendor'), vendorMe);

router.post('/customer/register', limitAuth, customerRegister);
router.post('/customer/login', limitAuth, customerLogin);
router.post('/customer/forgot', limitAuth, customerForgot);
router.post('/customer/reset', limitAuth, customerReset);
router.get('/customer/me', requireRole('customer'), customerMe);

router.get('/google-config', googleConfig);
router.post('/google', limitAuth, googleSignIn);
router.post('/logout', logout);

module.exports = router;

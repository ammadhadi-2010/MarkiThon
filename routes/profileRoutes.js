const express = require('express');
const router = express.Router();
const { getProfile, saveProfile } = require('../controllers/profileController');
const { requireOnboardingShop } = require('../middleware/requireOnboardingShop');

router.use(requireOnboardingShop);
router.get('/', getProfile);
router.put('/', saveProfile);

module.exports = router;

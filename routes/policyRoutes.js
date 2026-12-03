const express = require('express');
const { getPublicPolicy, savePolicyConsent } = require('../controllers/policyController');

const router = express.Router();

router.get('/public/:slug', getPublicPolicy);
router.post('/consent', savePolicyConsent);

module.exports = router;

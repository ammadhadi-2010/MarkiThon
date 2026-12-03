const express = require('express');
const { requireRole } = require('../../middleware/authGuard');
const {
    listPolicies,
    updatePolicy,
    policyHistory,
    listConsents
} = require('../../controllers/admin/policies/policies');

const router = express.Router();
const adminOnly = requireRole('admin');

router.get('/policies', adminOnly, listPolicies);
router.get('/policies/consents', adminOnly, listConsents);
router.get('/policies/:slug/history', adminOnly, policyHistory);
router.put('/policies/:slug', adminOnly, updatePolicy);

module.exports = router;

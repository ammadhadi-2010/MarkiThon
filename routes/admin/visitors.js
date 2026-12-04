const express = require('express');
const { requireRole } = require('../../middleware/authGuard');
const { overview } = require('../../controllers/admin/visitors/visitors');

const router = express.Router();
const adminOnly = requireRole('admin');

router.get('/visitors', adminOnly, overview);

module.exports = router;

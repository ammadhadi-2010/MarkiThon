const express = require('express');
const { requireRole } = require('../../middleware/authGuard');

const router = express.Router();
router.use(requireRole('admin'));
router.use(require('./dashboard'));
router.use(require('./shops'));
router.use(require('./catalog'));

module.exports = router;

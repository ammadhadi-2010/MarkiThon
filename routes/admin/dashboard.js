const express = require('express');
const { overview, decide, reports } = require('../../controllers/admin/dashboard/overview');

const router = express.Router();
router.get('/overview', overview);
router.get('/reports', reports);
router.post('/applications/:id', decide);

module.exports = router;

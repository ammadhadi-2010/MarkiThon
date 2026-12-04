const express = require('express');
const { requireLoggedVisitor } = require('../middleware/requireLoggedVisitor');
const { startView, pingView } = require('../controllers/activity/pageViewController');

const router = express.Router();

router.post('/view', requireLoggedVisitor, startView);
router.post('/ping', requireLoggedVisitor, pingView);

module.exports = router;

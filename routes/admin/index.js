const express = require('express');
const router = express.Router();

router.use(require('./cms'));
router.use(require('./profile'));
router.use(require('./orders'));
router.use(require('./customers'));
router.use(require('./visitors'));
router.use(require('./categories'));
router.use(require('./tickets'));
router.use(require('./policies'));
router.use(require('./products'));
router.use('/broadcast', require('./broadcast'));

module.exports = router;

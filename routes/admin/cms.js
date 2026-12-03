const express = require('express');
const { requireRole } = require('../../middleware/authGuard');
const { cms, saveCms, bannerImage } = require('../../controllers/admin/cms/cms');
const { getFooter, saveFooter } = require('../../controllers/admin/cms/footer');
const { getPages, savePage } = require('../../controllers/admin/cms/pages');

const router = express.Router();
const adminOnly = requireRole('admin');

router.get('/cms/pages', getPages);
router.get('/cms/footer', getFooter);
router.get('/cms', cms);
router.post('/cms/pages', adminOnly, savePage);
router.put('/cms/pages', adminOnly, savePage);
router.put('/cms/footer', adminOnly, saveFooter);
router.post('/cms/image', adminOnly, bannerImage);
router.post('/cms', adminOnly, saveCms);

module.exports = router;

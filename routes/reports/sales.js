const express = require('express');
const router = express.Router();
const salesReport = require('../../controllers/reports/overview');
const dashboardHome = require('../../controllers/dashboard/home');
const report = require('../../controllers/reports');
const { requireVendorShop } = require('../../middleware/requireVendorShop');

router.use(requireVendorShop);
router.get('/', report.sales);
router.get('/home', dashboardHome.home);
router.get('/summary', salesReport.summary);
router.get('/by-category', salesReport.byCategory);
router.get('/top-selling', salesReport.topSelling);
router.get('/overview', salesReport.overview);
router.get('/recent-downloads', salesReport.recentDownloads);
router.post('/recent-downloads', salesReport.logDownload);

module.exports = router;

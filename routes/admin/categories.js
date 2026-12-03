const express = require('express');
const { requireRole } = require('../../middleware/authGuard');
const {
    categories,
    createCategory,
    createSubcategory,
    updateCategory,
    deleteCategory,
    seedCrockery
} = require('../../controllers/admin/categories/categories');

const router = express.Router();
const adminOnly = requireRole('admin');

router.get('/categories', adminOnly, categories);
router.post('/categories/seed-crockery', adminOnly, seedCrockery);
router.post('/categories', adminOnly, createCategory);
router.post('/categories/sub', adminOnly, createSubcategory);
router.post('/subcategories', adminOnly, createSubcategory);
router.put('/categories/:id', adminOnly, updateCategory);
router.post('/categories/:id', adminOnly, updateCategory);
router.delete('/categories/:id', adminOnly, deleteCategory);
router.post('/categories/:id/delete', adminOnly, deleteCategory);

module.exports = router;

const express = require('express');
const { requireRole } = require('../middleware/authGuard');
const {
    listPublic,
    listAdmin,
    listOptions,
    create,
    update,
    remove,
    upload
} = require('../controllers/exploreCategoryController');

const publicRouter = express.Router();
publicRouter.get('/', listPublic);

const adminRouter = express.Router();
const adminOnly = requireRole('admin');
adminRouter.get('/', adminOnly, listAdmin);
adminRouter.get('/options', adminOnly, listOptions);
adminRouter.post('/upload', adminOnly, upload);
adminRouter.post('/', adminOnly, create);
adminRouter.put('/:id', adminOnly, update);
adminRouter.delete('/:id', adminOnly, remove);

module.exports = { publicRouter, adminRouter };

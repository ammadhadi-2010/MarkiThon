const ExploreCategory = require('../models/ExploreCategory');
const { presentExploreCategory, writeExploreImage } = require('../utils/exploreCategoryImage');
const {
    listExploreOptions,
    flattenHierarchy,
    decoratePresent,
    buildExploreRecord
} = require('../utils/exploreCategoryLink');
const { listCategories } = require('../utils/admin/categories');

function orderBy() {
    return [['sortOrder', 'ASC'], ['id', 'ASC']];
}

function presentRow(row) {
    const item = presentExploreCategory(row);
    return presentExploreCategory(row, decoratePresent(item, flattenHierarchy(listCategories())));
}

exports.listPublic = async (req, res) => {
    try {
        const featuredOnly = String(req.query.featured || '') === 'true';
        const active = { isActive: true };
        let rows = await ExploreCategory.findAll({
            where: featuredOnly ? Object.assign({}, active, { isFeaturedOnHome: true }) : active,
            order: orderBy()
        });
        if (featuredOnly && !rows.length) {
            rows = await ExploreCategory.findAll({ where: active, order: orderBy() });
        }
        return res.status(200).json({ categories: rows.map(presentRow) });
    } catch (error) {
        return res.status(500).json({ message: 'Could not load explore categories.' });
    }
};

exports.listAdmin = async (req, res) => {
    try {
        const rows = await ExploreCategory.findAll({ order: orderBy() });
        return res.status(200).json({ categories: rows.map(presentRow) });
    } catch (error) {
        return res.status(500).json({ message: 'Could not load explore categories.' });
    }
};

exports.listOptions = async (req, res) => {
    try {
        return res.status(200).json({ options: await listExploreOptions() });
    } catch (error) {
        return res.status(500).json({ message: 'Could not load category options.' });
    }
};

exports.create = async (req, res) => {
    try {
        const built = await buildExploreRecord(req.body || {});
        if (built.error) return res.status(400).json({ message: built.error });
        if (built.data.imageurl === undefined) built.data.imageurl = '';
        const row = await ExploreCategory.create(built.data);
        return res.status(201).json({
            message: 'Category added to Explore.',
            category: presentRow(row)
        });
    } catch (error) {
        if (error.name === 'SequelizeUniqueConstraintError') {
            const field = Object.keys(error.fields || {})[0] || 'slug';
            return res.status(400).json({
                message: field === 'name'
                    ? 'That category name is already on Explore.'
                    : 'That explore slug already exists.'
            });
        }
        return res.status(500).json({ message: 'Could not create the category.' });
    }
};

exports.update = async (req, res) => {
    try {
        const row = await ExploreCategory.findByPk(req.params.id);
        if (!row) return res.status(404).json({ message: 'Category was not found.' });
        const body = Object.assign({
            name: row.name,
            slug: row.slug,
            imageurl: row.imageurl,
            sortOrder: row.sortOrder,
            isFeaturedOnHome: row.isFeaturedOnHome,
            isActive: row.isActive,
            sourceType: row.sourceType,
            categoryId: row.categoryId,
            subcategoryId: row.subcategoryId
        }, req.body || {});
        const built = await buildExploreRecord(body, row.id);
        if (built.error) return res.status(400).json({ message: built.error });
        if (built.data.imageurl === undefined) delete built.data.imageurl;
        await row.update(built.data);
        return res.status(200).json({
            message: 'Category updated.',
            category: presentRow(row)
        });
    } catch (error) {
        if (error.name === 'SequelizeUniqueConstraintError') {
            return res.status(400).json({ message: 'That explore slug already exists.' });
        }
        return res.status(500).json({ message: 'Could not update the category.' });
    }
};

exports.remove = async (req, res) => {
    try {
        const row = await ExploreCategory.findByPk(req.params.id);
        if (!row) return res.status(404).json({ message: 'Category was not found.' });
        await row.destroy();
        return res.status(200).json({ message: 'Category deleted.' });
    } catch (error) {
        return res.status(500).json({ message: 'Could not delete the category.' });
    }
};

exports.upload = async (req, res) => {
    try {
        const imageurl = writeExploreImage(req.body || {});
        if (!imageurl) {
            return res.status(400).json({ message: 'Choose a PNG, JPG, or WebP image under 2 MB.' });
        }
        return res.status(200).json({ message: 'Image uploaded.', imageurl });
    } catch (error) {
        return res.status(500).json({ message: 'Could not upload the category image.' });
    }
};

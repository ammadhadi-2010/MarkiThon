const { Op } = require('sequelize');
const ExploreCategory = require('../models/ExploreCategory');
const { listCategories } = require('./admin/categories');
const { slugFromName, parseFlags, cleanImageurl } = require('./exploreCategoryImage');

function flattenHierarchy(shopTypes) {
    const options = [];
    (shopTypes || []).forEach((group) => {
        (group.categories || []).forEach((cat) => {
            options.push({
                sourceType: 'category',
                categoryId: String(cat.id),
                subcategoryId: null,
                name: cat.name,
                shopType: group.shopType,
                parentPath: group.shopType + ' > ' + cat.name,
                groupLabel: group.shopType + ' > Category'
            });
            (cat.subcategories || []).forEach((sub) => {
                options.push({
                    sourceType: 'subcategory',
                    categoryId: String(cat.id),
                    subcategoryId: String(sub.id),
                    name: sub.name,
                    shopType: group.shopType,
                    parentPath: group.shopType + ' > ' + cat.name + ' > ' + sub.name,
                    groupLabel: group.shopType + ' > ' + cat.name + ' > Subcategory'
                });
            });
        });
    });
    return options;
}

function optionKey(row) {
    if (row.subcategoryId) return 'sub:' + row.subcategoryId;
    if (row.categoryId) return 'cat:' + row.categoryId;
    return '';
}

function findOption(options, body) {
    const subId = String((body && body.subcategoryId) || '').trim();
    const catId = String((body && body.categoryId) || '').trim();
    if (subId) return options.find((row) => String(row.subcategoryId) === subId) || null;
    if (catId && String((body && body.sourceType) || 'category') !== 'subcategory') {
        return options.find((row) => row.sourceType === 'category' && String(row.categoryId) === catId) || null;
    }
    if (catId) {
        return options.find((row) => String(row.categoryId) === catId && !row.subcategoryId) || null;
    }
    return null;
}

async function linkedKeys() {
    const rows = await ExploreCategory.findAll();
    const map = {};
    rows.forEach((row) => {
        const key = optionKey(row);
        if (key) map[key] = row.id;
    });
    return { rows, map };
}

async function listExploreOptions() {
    const options = flattenHierarchy(listCategories());
    const linked = await linkedKeys();
    return options.map((row) => Object.assign({}, row, {
        onExplore: Boolean(linked.map[optionKey(row)]),
        exploreId: linked.map[optionKey(row)] || null
    }));
}

async function uniqueSlug(base, ignoreId) {
    let slug = slugFromName(base);
    let n = 2;
    while (true) {
        const where = { slug };
        if (ignoreId) where.id = { [Op.ne]: ignoreId };
        const hit = await ExploreCategory.findOne({ where });
        if (!hit) return slug;
        slug = slugFromName(base) + '-' + n;
        n += 1;
    }
}

async function duplicateLink(opt, ignoreId) {
    if (!opt) return null;
    const where = opt.subcategoryId
        ? { sourceType: 'subcategory', subcategoryId: opt.subcategoryId }
        : {
            sourceType: 'category',
            categoryId: opt.categoryId,
            [Op.or]: [{ subcategoryId: null }, { subcategoryId: '' }]
        };
    if (ignoreId) where.id = { [Op.ne]: ignoreId };
    return ExploreCategory.findOne({ where });
}

async function buildExploreRecord(body, ignoreId) {
    const flags = parseFlags(body || {});
    const options = flattenHierarchy(listCategories());
    const sourceType = String((body && body.sourceType) || '').trim()
        || (body && body.subcategoryId ? 'subcategory' : (body && body.categoryId ? 'category' : 'custom'));
    const opt = sourceType === 'custom' ? null : findOption(options, body);
    if (sourceType !== 'custom' && (body.categoryId || body.subcategoryId) && !opt) {
        return { error: 'Choose a valid category or subcategory from the hierarchy.' };
    }
    if (opt) {
        const clash = await duplicateLink(opt, ignoreId);
        if (clash) return { error: 'That category is already on Explore.' };
    }
    const customName = String((body && body.name) || '').trim();
    const name = customName || (opt && opt.name) || '';
    if (!name) return { error: 'Enter a category name or pick a hierarchy item.' };
    const slugBase = String((body && body.slug) || '').trim()
        || (opt ? opt.parentPath : name)
        || name;
    return {
        data: {
            name,
            slug: await uniqueSlug(slugBase, ignoreId),
            imageurl: body.imageurl != null ? cleanImageurl(body.imageurl) : undefined,
            sortOrder: flags.sortOrder,
            isFeaturedOnHome: flags.isFeaturedOnHome,
            isActive: flags.isActive,
            sourceType: opt ? opt.sourceType : 'custom',
            categoryId: opt ? opt.categoryId : null,
            subcategoryId: opt ? opt.subcategoryId : null,
            parentPath: opt ? opt.parentPath : (String((body && body.parentPath) || '').trim() || name)
        }
    };
}

function decoratePresent(item, options) {
    const opt = findOption(options, item) || options.find((row) => optionKey(row) === optionKey(item));
    const categoryName = item.sourceType === 'subcategory'
        ? String((item.parentPath || '').split(' > ')[1] || '')
        : (opt && opt.sourceType === 'category' ? opt.name : item.name);
    const subcategoryName = item.sourceType === 'subcategory' ? item.name : '';
    return {
        sourceType: item.sourceType || 'custom',
        categoryId: item.categoryId || '',
        subcategoryId: item.subcategoryId || '',
        parentPath: (opt && opt.parentPath) || item.parentPath || '',
        categoryName: categoryName || item.name,
        subcategoryName,
        filter: {
            category: categoryName || item.name,
            subCategory: subcategoryName
        }
    };
}

module.exports = {
    flattenHierarchy,
    listExploreOptions,
    buildExploreRecord,
    decoratePresent,
    optionKey,
    uniqueSlug
};

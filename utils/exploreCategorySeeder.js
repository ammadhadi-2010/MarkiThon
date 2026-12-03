const ExploreCategory = require('../models/ExploreCategory');
const { slugFromName } = require('./exploreCategoryImage');

const STARTER = [
    ['Lawn', 'https://images.unsplash.com/photo-1612423284934-2850a4ea6b0f?auto=format&fit=crop&w=400&q=80'],
    ['Suits', 'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&w=400&q=80'],
    ['Fabrics', 'https://images.unsplash.com/photo-1558171813-4d70ee78b90f?auto=format&fit=crop&w=400&q=80'],
    ['Bedsheets', 'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?auto=format&fit=crop&w=400&q=80'],
    ['Blankets', 'https://images.unsplash.com/photo-1578683010236-d716f9a3f461?auto=format&fit=crop&w=400&q=80'],
    ['Garments', 'https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?auto=format&fit=crop&w=400&q=80'],
    ['Shoes', 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=400&q=80']
];

async function relaxExploreNameUnique() {
    const sequelize = ExploreCategory.sequelize;
    const drops = [
        'ALTER TABLE "ExploreCategories" DROP CONSTRAINT IF EXISTS "ExploreCategories_name_key"',
        'ALTER TABLE "ExploreCategories" DROP CONSTRAINT IF EXISTS "ExploreCategories_name_key1"',
        'DROP INDEX IF EXISTS "ExploreCategories_name_key"',
        'DROP INDEX IF EXISTS "ExploreCategories_name_key1"'
    ];
    for (const sql of drops) {
        try { await sequelize.query(sql); } catch (error) { /* already dropped */ }
    }
}

async function seedExploreCategories() {
    await relaxExploreNameUnique();
    const count = await ExploreCategory.count();
    if (count !== 0) return { seeded: false, count };
    await ExploreCategory.bulkCreate(STARTER.map((row, index) => ({
        name: row[0],
        slug: slugFromName(row[0]),
        imageurl: row[1],
        sortOrder: index + 1,
        isFeaturedOnHome: true,
        isActive: true
    })));
    console.log('[explore] Seeded starter marketplace categories (DB was empty).');
    return { seeded: true, count: STARTER.length };
}

module.exports = { seedExploreCategories, STARTER };

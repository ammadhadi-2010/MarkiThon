const ExploreCategory = require('../models/ExploreCategory');
const { slugFromName } = require('./exploreCategoryImage');
const { loadTree, saveTree, initCategoryStore } = require('./admin/categoryStore');
const { CROCKERY_SECTION } = require('./crockeryCatalog');

const STARTER = {
    Crockery: {
        icon: '🍽️',
        subs: ['Dinner Sets', 'Glassware', 'Serveware']
    },
    'Steel Bartan': {
        icon: '🥄',
        subs: ['Steelware', 'Pots & Pans', 'Tiffins']
    },
    'Kitchen Ware': {
        icon: '🍳',
        subs: ['Utensils', 'Storage', 'Cookware']
    }
};

const EXPLORE = [
    ['Crockery', 'https://images.unsplash.com/photo-1578500494198-246f612d3b3d?auto=format&fit=crop&w=400&q=80'],
    ['Steel Bartan', 'https://images.unsplash.com/photo-1556910103-1c02745aae4d?auto=format&fit=crop&w=400&q=80'],
    ['Kitchen Ware', 'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?auto=format&fit=crop&w=400&q=80']
];

function hasSub(subs, name) {
    return (subs || []).some((item) => String(item).trim().toLowerCase() === name.toLowerCase());
}

function mergeSection(tree) {
    let changed = false;
    if (!tree[CROCKERY_SECTION]) {
        tree[CROCKERY_SECTION] = {};
        changed = true;
    }
    Object.keys(STARTER).forEach((name) => {
        const meta = STARTER[name];
        const current = tree[CROCKERY_SECTION][name];
        if (!current) {
            tree[CROCKERY_SECTION][name] = {
                locked: true,
                isCustomized: false,
                subs: meta.subs.slice(),
                icon: meta.icon
            };
            changed = true;
            return;
        }
        const subs = Array.isArray(current.subs) ? current.subs.slice() : [];
        meta.subs.forEach((sub) => {
            if (!hasSub(subs, sub)) {
                subs.push(sub);
                changed = true;
            }
        });
        current.subs = subs;
        if (!current.icon || current.icon === '📁') {
            current.icon = meta.icon;
            changed = true;
        }
        tree[CROCKERY_SECTION][name] = current;
    });
    return changed;
}

async function seedExploreCrockery() {
    for (let index = 0; index < EXPLORE.length; index += 1) {
        const [name, imageurl] = EXPLORE[index];
        const existing = await ExploreCategory.findOne({ where: { name } });
        if (existing) {
            if (!existing.imageurl) await existing.update({ imageurl });
            continue;
        }
        await ExploreCategory.create({
            name,
            slug: slugFromName(name),
            imageurl,
            sortOrder: 80 + index,
            isFeaturedOnHome: false,
            isActive: true
        });
    }
}

async function seedCrockeryCatalog() {
    await initCategoryStore();
    const tree = loadTree();
    const changed = mergeSection(tree);
    if (changed) await saveTree(tree);
    await seedExploreCrockery();
    return { ok: true, changed };
}

module.exports = { seedCrockeryCatalog, STARTER };

const ShopProfile = require('../../models/ShopProfile');
const { resolveShopType } = require('../../utils/shopTypeCatalog');
const { mainNamesForType, listCategories } = require('../../utils/admin/categories');
const { CROCKERY_SECTION, CROCKERY_MAINS, sameName: crockerySame } = require('../../utils/crockeryCatalog');
const { packPalette } = require('../../utils/catalogPalette');

function clean(value) {
    return String(value || '').trim().slice(0, 80);
}

function sameName(left, right) {
    return clean(left).toLowerCase() === clean(right).toLowerCase();
}

async function loadShop() {
    const { activeShopId } = require('../../utils/shopScope');
    const shopId = await activeShopId();
    const profile = await ShopProfile.findOne({ where: { ShopId: shopId } });
    const shopType = resolveShopType((profile && profile.shopType) || 'Clothing & Fashion');
    return {
        shopId,
        shopType,
        productTypes: Array.isArray(profile && profile.productTypes) ? profile.productTypes : [],
        ownerName: (profile && profile.ownerName) || '',
        shopName: (profile && profile.shopName) || 'Ammad Hadi Stor'
    };
}

function mapSub(row, shop, source) {
    return {
        id: row.id,
        name: row.name,
        parentName: row.parentName || row.parent || '',
        source: source || 'custom',
        kind: 'subcategory',
        locked: source === 'standard',
        status: row.status || 'active',
        shopId: Number(row.shopId || shop.shopId),
        ownerName: row.ownerName || shop.ownerName,
        shopType: shop.shopType,
        shopName: shop.shopName
    };
}

function mainsForShop(shop) {
    const all = mainNamesForType(shop.shopType);
    const picked = (shop.productTypes || [])
        .map((name) => clean(name))
        .filter((name) => all.some((item) => sameName(item, name)));
    const names = picked.length ? picked : all;
    return names.map((name) => ({
        name,
        source: 'standard',
        kind: 'main',
        locked: true,
        shopId: shop.shopId,
        ownerName: shop.ownerName,
        shopType: shop.shopType,
        shopName: shop.shopName
    }));
}

function adminSubsForMains(shop, mains) {
    const allowed = mains.map((row) => row.name);
    const groups = listCategories().filter((row) =>
        row.shopType === shop.shopType || row.shopType === CROCKERY_SECTION);
    const out = [];
    groups.forEach((group) => {
        group.categories.forEach((cat) => {
            if (!allowed.some((name) => sameName(name, cat.name))) return;
            if (group.shopType === CROCKERY_SECTION
                && !CROCKERY_MAINS.some((name) => crockerySame(name, cat.name))) return;
            (cat.subcategories || []).forEach((sub) => {
                out.push(mapSub({
                    id: sub.id,
                    name: sub.name,
                    parentName: cat.name
                }, shop, 'standard'));
            });
        });
    });
    return out;
}

function packShop(shop, customs) {
    const typeKey = resolveShopType(shop.shopType);
    shop.shopType = typeKey;
    const mains = mainsForShop(shop);
    const mainNames = mains.map((row) => row.name);
    const own = customs.filter((row) => Number(row.shopId) === Number(shop.shopId));
    const shopSubs = own
        .filter((row) => row.kind === 'subcategory' || (row.kind === 'category' && row.parentName))
        .filter((row) => {
            const rowType = resolveShopType(row.shopType || typeKey);
            if (rowType !== typeKey) return false;
            return mainNames.some((name) => sameName(name, row.parentName));
        })
        .map((row) => mapSub(row, shop, 'custom'));
    const adminSubs = adminSubsForMains(shop, mains);
    const subs = adminSubs.concat(shopSubs.filter((sub) =>
        !adminSubs.some((row) => sameName(row.name, sub.name) && sameName(row.parentName, sub.parentName))));
    const brands = own.filter((row) => row.kind === 'brand').map((row) => ({
        name: row.name,
        source: 'custom',
        locked: false,
        shopId: Number(row.shopId),
        ownerName: row.ownerName || shop.ownerName,
        shopType: typeKey,
        shopName: shop.shopName
    }));
    return {
        shopId: shop.shopId,
        shopName: shop.shopName,
        ownerName: shop.ownerName,
        shopType: typeKey,
        mainCategories: mains,
        categories: mains.concat(subs),
        subcategories: subs,
        brands,
        colors: packPalette('color', shop, own),
        designs: packPalette('design', shop, own)
    };
}

function customGroups(customs, profiles) {
    const byId = new Map();
    customs.forEach((row) => {
        const id = Number(row.shopId);
        if (!byId.has(id)) byId.set(id, []);
        byId.get(id).push(row);
    });
    return [...byId.entries()].map(([shopId, rows]) => {
        const profile = profiles.find((item) => Number(item.ShopId) === shopId);
        const shop = {
            shopId,
            shopName: (profile && profile.shopName) || `Shop ${shopId}`,
            ownerName: (profile && profile.ownerName) || rows[0].ownerName || '',
            shopType: (profile && profile.shopType) || rows[0].shopType || ''
        };
        const packed = packShop(shop, rows);
        return {
            ...shop,
            categories: packed.categories,
            brands: packed.brands,
            colors: packed.colors,
            designs: packed.designs
        };
    });
}

module.exports = {
    clean,
    sameName,
    loadShop,
    packShop,
    customGroups
};

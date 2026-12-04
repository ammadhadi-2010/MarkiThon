const CROCKERY_SECTION = 'Crockery';
const CROCKERY_MAINS = ['Crockery', 'Steel Bartan', 'Kitchen Ware'];
const CROCKERY_SHOP_TYPES = ['Crockery'];

function isCrockeryShopType(shopType) {
    return sameName(shopType, CROCKERY_SECTION);
}
const PACK_TYPES = ['Set', 'Dozen', 'Piece', 'Carton'];
const MATERIALS = ['Bone China', 'Melamine', 'Stainless Steel', 'Glass', 'Ceramic'];
const KEYS = [
    'crockery', 'steel bartan', 'steelware', 'kitchen ware',
    'dinner sets', 'glassware', 'serveware'
];

function sameName(a, b) {
    return String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();
}

function token(value) {
    return String(value || '').trim().toLowerCase();
}

function isCrockeryFamily(category, subCategory) {
    const parts = [category, subCategory].map(token).filter(Boolean);
    return parts.some((part) => KEYS.some((key) => part === key || part.includes(key)));
}

function pickList(list, value, fallback) {
    const text = String(value || '').trim();
    const hit = list.find((item) => sameName(item, text));
    return hit || fallback;
}

function unitFromPack(packType) {
    if (packType === 'Set') return 'Set';
    if (packType === 'Dozen') return 'Dozen';
    if (packType === 'Carton') return 'Carton';
    return 'Piece';
}

function applyCrockeryFields(data, body) {
    const src = body || {};
    const category = data.category || src.category;
    const sub = data.subCategory || src.subCategory;
    if (!isCrockeryFamily(category, sub)) {
        return {
            ...data,
            packType: null,
            piecesPerSet: null,
            material: null
        };
    }
    const packType = pickList(PACK_TYPES, src.packType || data.packType, 'Piece');
    const pieces = Number(src.piecesPerSet != null ? src.piecesPerSet : data.piecesPerSet);
    const unit = unitFromPack(packType);
    return {
        ...data,
        packType,
        piecesPerSet: Number.isFinite(pieces) && pieces > 0 ? Math.round(pieces) : null,
        material: pickList(MATERIALS, src.material || data.material, 'Stainless Steel'),
        stockUnit: unit,
        sellUnit: unit,
        metersPerSellUnit: Number.isFinite(pieces) && pieces > 0 ? pieces : 1
    };
}

function crockerySpecLabel(product) {
    if (!product || !isCrockeryFamily(product.category, product.subCategory)) return '';
    return [product.packType, product.material, product.piecesPerSet ? (product.piecesPerSet + ' pcs/set') : '']
        .filter(Boolean).join(' · ');
}

function mergeCrockeryMains(shopType, names) {
    const out = Array.isArray(names) ? names.slice() : [];
    if (!isCrockeryShopType(shopType)) return out;
    CROCKERY_MAINS.forEach((name) => {
        if (!out.some((item) => sameName(item, name))) out.push(name);
    });
    return out;
}

function crockeryTreeBlock() {
    try {
        const { listCategories } = require('./admin/categories');
        const group = listCategories().find((row) => row.shopType === CROCKERY_SECTION);
        const categories = (group && group.categories) || [];
        return {
            lines: CROCKERY_MAINS.slice(),
            categories: categories.map((cat) => ({
                name: cat.name,
                icon: cat.icon || '🍽️',
                subs: (cat.subcategories || []).map((sub) => sub.name)
            }))
        };
    } catch (error) {
        return {
            lines: CROCKERY_MAINS.slice(),
            categories: CROCKERY_MAINS.map((name) => ({ name, icon: '🍽️', subs: [] }))
        };
    }
}

function crockeryProfileBlock(productTypes) {
    const selected = Array.isArray(productTypes) ? productTypes : [];
    const tree = crockeryTreeBlock();
    const picked = tree.lines.filter((name) => selected.some((item) => sameName(item, name)));
    const extra = selected.filter((item) =>
        tree.categories.some((cat) => cat.subs.some((sub) => sameName(sub, item))));
    return {
        lines: tree.lines,
        categories: tree.categories,
        selected: [...new Set(picked.concat(extra))]
    };
}

module.exports = {
    CROCKERY_SECTION,
    CROCKERY_MAINS,
    CROCKERY_SHOP_TYPES,
    isCrockeryShopType,
    PACK_TYPES,
    MATERIALS,
    isCrockeryFamily,
    applyCrockeryFields,
    crockerySpecLabel,
    mergeCrockeryMains,
    sameName,
    crockeryTreeBlock,
    crockeryProfileBlock
};

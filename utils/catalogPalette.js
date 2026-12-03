const STANDARD_COLORS = ['Black', 'White', 'Off-White', 'Navy Blue', 'Red', 'Green'];
const STANDARD_DESIGNS = [
    'Plain', 'Floral', 'Printed', 'Embroidered', 'Check', 'Stripe', 'Jacquard', 'Dyed'
];

function paletteList(kind) {
    return kind === 'design' ? STANDARD_DESIGNS : STANDARD_COLORS;
}

function isPaletteKind(kind) {
    return kind === 'color' || kind === 'design';
}

function termKind(raw) {
    const kind = String(raw || '').toLowerCase();
    if (kind === 'brand' || kind === 'subcategory' || isPaletteKind(kind)) return kind;
    return 'category';
}

function isStandardPalette(kind, name) {
    const value = String(name || '').trim().toLowerCase();
    if (!isPaletteKind(kind) || !value) return false;
    return paletteList(kind).some((item) => item.toLowerCase() === value);
}

function packPalette(kind, shop, customs) {
    const locked = paletteList(kind).map((name) => ({
        name,
        source: 'standard',
        locked: true,
        kind,
        shopId: shop.shopId,
        ownerName: shop.ownerName,
        shopType: shop.shopType,
        shopName: shop.shopName
    }));
    const extra = (customs || [])
        .filter((row) => row.kind === kind && Number(row.shopId) === Number(shop.shopId))
        .filter((row) => !isStandardPalette(kind, row.name))
        .map((row) => ({
            name: row.name,
            source: 'custom',
            locked: false,
            kind,
            shopId: Number(row.shopId),
            ownerName: row.ownerName || shop.ownerName,
            shopType: shop.shopType,
            shopName: shop.shopName
        }));
    return locked.concat(extra);
}

function termClashMessage(kind) {
    if (kind === 'brand') return 'That brand already exists.';
    if (kind === 'color') return 'That color already exists.';
    if (kind === 'design') return 'That design already exists.';
    return 'That subcategory already exists.';
}

function termSavedMessage(kind, updated) {
    if (updated) return 'Updated.';
    if (kind === 'brand') return 'Brand saved for this shop.';
    if (kind === 'color') return 'Color saved for this shop.';
    if (kind === 'design') return 'Design saved for this shop.';
    return 'Subcategory saved for this shop.';
}

module.exports = {
    STANDARD_COLORS,
    STANDARD_DESIGNS,
    isPaletteKind,
    termKind,
    isStandardPalette,
    packPalette,
    termClashMessage,
    termSavedMessage
};

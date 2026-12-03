const CatalogTerm = require('../models/CatalogTerm');
const ShopProfile = require('../models/ShopProfile');
const { isSystemName, platformStandardGroups } = require('../utils/shopTypeCatalog');
const { mainNamesForType } = require('../utils/admin/categories');
const {
    isPaletteKind, termKind, isStandardPalette, termClashMessage, termSavedMessage
} = require('../utils/catalogPalette');
const { clean, sameName, loadShop, packShop, customGroups } = require('./catalog/packTerms');

exports.list = async (req, res) => {
    try {
        const shop = await loadShop();
        const platform = req.query.scope === 'platform';
        const customs = await CatalogTerm.findAll({ order: [['name', 'ASC']] });
        const mine = packShop(shop, customs);
        if (!platform) return res.json({ viewer: 'shop', ...mine });
        const profiles = await ShopProfile.findAll({ order: [['ShopId', 'ASC']] });
        const groups = platformStandardGroups().concat(customGroups(customs, profiles));
        res.json({ viewer: 'platform', ...mine, groups });
    } catch (error) {
        res.status(500).json({ message: 'Could not load catalog terms.', error: error.message });
    }
};

function lockedStandard(kind, name, original) {
    if (kind === 'brand' && (isSystemName('brand', name) || (original && isSystemName('brand', original)))) {
        return 'System brands cannot be changed.';
    }
    if (isPaletteKind(kind) && (isStandardPalette(kind, name) || isStandardPalette(kind, original))) {
        return 'Standard names are locked.';
    }
    return '';
}

exports.save = async (req, res) => {
    try {
        const shop = await loadShop();
        const kind = termKind(req.body.kind);
        const name = clean(req.body.name);
        const original = clean(req.body.original);
        const parentName = clean(req.body.parentName || req.body.parent);
        if (!name) return res.status(400).json({ message: 'Name is required.' });
        const locked = lockedStandard(kind, name, original);
        if (locked) return res.status(403).json({ message: locked });
        if (kind === 'subcategory') {
            const mains = mainNamesForType(shop.shopType);
            if (!parentName || !mains.some((item) => sameName(item, parentName))) {
                return res.status(400).json({ message: 'Choose a valid main category.' });
            }
        }
        if (kind === 'category') {
            return res.status(403).json({
                message: 'Main categories are managed by Super Admin. Add a subcategory instead.'
            });
        }
        const rows = await CatalogTerm.findAll({ where: { kind, shopId: shop.shopId } });
        const current = original
            ? rows.find((row) => sameName(row.name, original)
                && sameName(row.parentName || '', parentName || row.parentName || ''))
            : null;
        if (original && !current) {
            return res.status(403).json({ message: 'You can only edit names created for this shop.' });
        }
        const clash = rows.find((row) => sameName(row.name, name)
            && sameName(row.parentName || '', parentName)
            && (!current || row.id !== current.id));
        if (clash) return res.status(400).json({ message: termClashMessage(kind) });
        const payload = {
            kind,
            name,
            parentName: kind === 'subcategory' ? parentName : '',
            status: 'active',
            shopId: shop.shopId,
            ownerName: shop.ownerName,
            shopType: shop.shopType
        };
        const saved = current ? await current.update(payload) : await CatalogTerm.create(payload);
        res.status(current ? 200 : 201).json({
            message: termSavedMessage(kind, Boolean(current)),
            term: saved
        });
    } catch (error) {
        res.status(500).json({ message: 'Could not save catalog term.', error: error.message });
    }
};

exports.remove = async (req, res) => {
    try {
        const shop = await loadShop();
        const kind = termKind(req.query.kind);
        const name = clean(req.query.name);
        const parentName = clean(req.query.parentName || '');
        if (kind === 'category' || (kind === 'brand' && isSystemName('brand', name))
            || isStandardPalette(kind, name)) {
            return res.status(403).json({ message: 'Standard names cannot be deleted.' });
        }
        const rows = await CatalogTerm.findAll({ where: { kind, shopId: shop.shopId } });
        const row = rows.find((item) => sameName(item.name, name)
            && (!parentName || sameName(item.parentName || '', parentName)));
        if (!row) {
            return res.status(403).json({ message: 'You can only delete names created for this shop.' });
        }
        await row.destroy();
        res.json({ message: 'Removed.' });
    } catch (error) {
        res.status(500).json({ message: 'Could not delete catalog term.', error: error.message });
    }
};

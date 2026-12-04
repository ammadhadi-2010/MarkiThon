const { Op } = require('sequelize');
const Product = require('../models/Product');
const ShopProfile = require('../models/ShopProfile');
const ShopDigitalSetup = require('../models/ShopDigitalSetup');
const { withProductMargins } = require('../utils/profit');
const { packBanner } = require('./storeBannerController');
const { packStoreTheme } = require('../utils/storeThemes');
const { navCategories } = require('../utils/shopCatalog');
const { activeShopId } = require('../utils/shopScope');
const { dedupeProducts } = require('../utils/productDedupe');
const { resolveStorePrice } = require('../utils/storePrice');
const { packHomeSections } = require('../utils/storeHomeSections');
const { shopkeeperPhotoUrl } = require('../utils/vendorProfile');

function shopSlug(name) {
    return String(name || 'Ammad Hadi Stor').toLowerCase().replace(/[^a-z0-9]+/g, '') || 'ammadhadistor';
}

function shopPayload(profile, digital) {
    const p = profile ? profile.toJSON() : {};
    const d = digital ? digital.toJSON() : {};
    const theme = packStoreTheme(digital);
    return {
        shopName: p.shopName || 'Ammad Hadi Stor',
        shopId: Number(p.ShopId) || 0,
        slug: shopSlug(p.shopName),
        imageUrl: p.imageUrl || theme.assets.logo || null,
        shopAddress: p.shopAddress || '',
        marketName: p.marketName || '',
        phoneNumber: p.phoneNumber || d.whatsappNumber || '',
        websiteUrl: d.websiteUrl || p.websiteUrl || null,
        whatsappNumber: d.whatsappNumber || p.whatsappNumber || p.phoneNumber || '',
        facebookPage: d.facebookPage || p.facebookPage || null,
        instagramHandle: d.instagramHandle || p.instagramHandle || null,
        youtubeChannel: d.youtubeChannel || p.youtubeChannel || null,
        storeLocation: d.storeLocation || p.storeLocation || null,
        latitude: d.latitude || p.latitude || null,
        longitude: d.longitude || p.longitude || null,
        banner: packBanner(digital),
        coverBanner: theme.assets.hero || String(d.coverBanner || ''),
        heroBanners: Array.isArray(d.heroBanners) ? d.heroBanners : [],
        shopDescription: String(d.shopDescription || ''),
        isApproved: Boolean(d.isApproved),
        themeId: theme.themeId,
        themeAssets: theme.assets,
        homeSections: packHomeSections(d.homeSections)
    };
}

exports.catalog = async (req, res) => {
    try {
        const products = await Product.findAll({
            where: { ShopId: await activeShopId() },
            order: [['title', 'ASC']]
        });
        res.status(200).json(products.map(withProductMargins));
    } catch (error) {
        res.status(500).json({ message: 'Error fetching store catalog', error: error.message });
    }
};

async function findProfileBySlug(asked) {
    const want = String(asked || '').toLowerCase();
    const profiles = await ShopProfile.findAll();
    const match = profiles.find((row) => shopSlug(row.shopName) === want);
    if (match) return match;
    if (want === 'ammadhadistor') {
        return profiles.find((row) => shopSlug(row.shopName) === 'ammadhadistor')
            || profiles[0]
            || null;
    }
    return null;
}

exports.publicShop = async (req, res) => {
    try {
        const profile = await findProfileBySlug(req.params.shopSlug);
        if (!profile) return res.status(404).json({ message: 'Shop not found.' });
        const digital = await ShopDigitalSetup.findOne({ where: { ShopId: profile.ShopId } });
        const products = await Product.findAll({
            where: {
                ShopId: profile.ShopId,
                storePublished: { [Op.not]: false }
            },
            order: [['storeSortOrder', 'ASC'], ['title', 'ASC']]
        });
        const listed = products.map((row) => {
                const p = row.toJSON();
                const price = resolveStorePrice(p);
                let gallery = [];
                try {
                    gallery = typeof p.storeImages === 'string'
                        ? JSON.parse(p.storeImages || '[]')
                        : (Array.isArray(p.storeImages) ? p.storeImages : []);
                } catch (error) {
                    gallery = [];
                }
                const imageUrl = gallery[0] || p.storeStickerImage || p.imageUrl || '';
                return {
                    id: p.id,
                    title: p.storeTitle || p.title,
                    imageUrl,
                    images: gallery.length ? gallery : (imageUrl ? [imageUrl] : []),
                    retailPrice: price.finalPrice,
                    wasPrice: price.hasDiscount ? price.onlineSellingPrice : 0,
                    onlineSellingPrice: price.onlineSellingPrice,
                    discountPrice: price.discountPrice,
                    discountPercent: price.discountPercent,
                    finalPrice: price.finalPrice,
                    wholesalePrice: Number(p.wholesalePrice) || 0,
                    minWholesaleQty: Math.max(1, Number(p.minWholesaleQty) || 10),
                    stockUnit: p.stockUnit,
                    category: p.category,
                    storeSale: Boolean(p.storeSale) || price.hasDiscount,
                    storeFeatured: Boolean(p.storeFeatured),
                    storeNewArrival: Boolean(p.storeNewArrival)
                };
            });
        const unique = dedupeProducts(listed);
        const shop = shopPayload(profile, digital);
        const photo = await shopkeeperPhotoUrl(profile.ShopId);
        if (photo) shop.imageUrl = photo;
        res.status(200).json({
            shop,
            products: unique,
            navCategories: navCategories(profile.shopType, profile.productTypes, unique)
        });
    } catch (error) {
        res.status(500).json({ message: 'Error loading public store', error: error.message });
    }
};

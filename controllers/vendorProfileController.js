const VendorAccount = require('../models/VendorAccount');
const ShopProfile = require('../models/ShopProfile');
const { cleanPhone, validPhone } = require('../utils/authCrypto');
const {
    publicVendor,
    safeImage,
    ensureDefaultVendor,
    syncShopkeeperPhoto,
    shopkeeperPhotoUrl
} = require('../utils/vendorProfile');
const { crockeryProfileBlock } = require('../utils/crockeryCatalog');

async function presentVendor(vendor) {
    const base = publicVendor(vendor);
    const shopId = Number(vendor.shopId) || 1;
    if (!base.imageUrl) base.imageUrl = await shopkeeperPhotoUrl(shopId);
    const shop = await ShopProfile.findOne({ where: { ShopId: shopId } });
    const productTypes = Array.isArray(shop && shop.productTypes) ? shop.productTypes : [];
    return {
        ...base,
        shopType: (shop && shop.shopType) || '',
        businessType: (shop && shop.businessType) || '',
        productTypes,
        crockery: crockeryProfileBlock(productTypes)
    };
}

async function loadVendor(req) {
    if (req.vendor) return req.vendor;
    await ensureDefaultVendor();
    return VendorAccount.findByPk(req.auth.sub);
}

async function getProfile(req, res) {
    try {
        const vendor = await loadVendor(req);
        if (!vendor) return res.status(401).json({ message: 'Sign in as a shopkeeper to continue.' });
        return res.status(200).json({ profile: await presentVendor(vendor) });
    } catch (error) {
        return res.status(500).json({ message: 'Could not load the shopkeeper profile.' });
    }
}

async function saveProfile(req, res) {
    try {
        const vendor = await loadVendor(req);
        if (!vendor) return res.status(401).json({ message: 'Sign in as a shopkeeper to continue.' });
        const ownerName = String(req.body.ownerName || vendor.ownerName || '').trim();
        const shopName = String(req.body.shopName || vendor.shopName || '').trim();
        const phone = cleanPhone(req.body.phone || vendor.phone);
        const address = String(req.body.address || vendor.address || '').trim();
        if (ownerName.length < 2) return res.status(400).json({ message: 'Enter your full name.' });
        if (shopName.length < 2) return res.status(400).json({ message: 'Enter the store name.' });
        if (!validPhone(phone)) return res.status(400).json({ message: 'Enter a valid phone number.' });
        if (address.length < 5) return res.status(400).json({ message: 'Enter the business address.' });
        vendor.ownerName = ownerName.slice(0, 80);
        vendor.shopName = shopName.slice(0, 80);
        vendor.phone = phone;
        vendor.address = address.slice(0, 240);
        if (req.body.imageUrl != null) {
            const image = safeImage(req.body.imageUrl);
            if (req.body.imageUrl && !image) {
                return res.status(400).json({ message: 'Choose a PNG, JPG, or WebP image under 2 MB.' });
            }
            if (image) vendor.imageUrl = image;
        }
        await vendor.save();
        await syncShopkeeperPhoto(vendor);
        return res.status(200).json({ message: 'Profile updated.', profile: await presentVendor(vendor) });
    } catch (error) {
        return res.status(500).json({ message: 'Could not save the shopkeeper profile.' });
    }
}

module.exports = { getProfile, saveProfile };

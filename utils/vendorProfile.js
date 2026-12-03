const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const VendorAccount = require('../models/VendorAccount');
const { hashPassword } = require('./authCrypto');

const challenges = new Map();

function publicVendor(row) {
    const vendor = row.toJSON ? row.toJSON() : row;
    return {
        id: vendor.id,
        role: 'vendor',
        shopkeeperId: vendor.shopkeeperId,
        shopId: Number(vendor.shopId) || 0,
        shopName: vendor.shopName,
        ownerName: vendor.ownerName,
        fullName: vendor.ownerName || '',
        name: vendor.shopName || vendor.ownerName || '',
        email: vendor.email,
        phone: vendor.phone,
        address: vendor.address,
        imageUrl: vendor.imageUrl || '',
        status: vendor.status,
        isApproved: vendor.status === 'Active',
        verified: vendor.status === 'Active',
        biometricEnabled: Boolean(vendor.biometricEnabled),
        hasWebAuthn: Boolean(vendor.webauthnCredId)
    };
}

async function nextShopkeeperId() {
    for (let attempt = 0; attempt < 12; attempt += 1) {
        const code = 'SK-' + String(Math.floor(1000 + Math.random() * 9000));
        const hit = await VendorAccount.findOne({ where: { shopkeeperId: code } });
        if (!hit) return code;
    }
    return 'SK-' + String(Date.now()).slice(-4);
}

function saveVendorImage(dataUrl) {
    const parsed = require('./safeUpload').parseDataImage(dataUrl);
    if (!parsed) return '';
    const { buffer, ext } = parsed;
    const dir = path.join(__dirname, '../public/uploads/vendors');
    const name = 'vendor-' + Date.now() + '.' + ext;
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, name), buffer);
    return '/uploads/vendors/' + name;
}

function safeImage(value) {
    const url = String(value || '').trim();
    if (/^https?:\/\//i.test(url)) return url.slice(0, 300);
    if (/^\/uploads\/vendors\/[a-z0-9._-]+$/i.test(url)) return url;
    if (url.startsWith('data:image/')) return saveVendorImage(url);
    return '';
}

async function shopkeeperPhotoUrl(shopId) {
    const id = Number(shopId) || 0;
    if (!id) return '';
    const rows = await VendorAccount.findAll({
        where: { shopId: id },
        attributes: ['imageUrl']
    });
    const hit = rows.find((row) => row.imageUrl);
    return String((hit && hit.imageUrl) || '').trim();
}

async function syncShopkeeperPhoto(vendor) {
    const url = String((vendor && vendor.imageUrl) || '').trim();
    const shopId = Number(vendor && vendor.shopId) || 0;
    if (!url || !shopId) return;
    const ShopProfile = require('../models/ShopProfile');
    const shop = await ShopProfile.findOne({ where: { ShopId: shopId } });
    if (!shop) return;
    shop.imageUrl = url;
    await shop.save();
}

function putChallenge(key, value) {
    challenges.set(key, { value, at: Date.now() });
}

function takeChallenge(key) {
    const row = challenges.get(key);
    challenges.delete(key);
    if (!row || Date.now() - row.at > 5 * 60 * 1000) return '';
    return row.value;
}

function randomChallenge() {
    return crypto.randomBytes(32).toString('base64url');
}

const OFFICIAL_SHOPKEEPER_EMAIL = 'markithon.official@gmail.com';

async function ensureOfficialShopkeeper() {
    const email = OFFICIAL_SHOPKEEPER_EMAIL;
    const password = await hashPassword('Markithon2010');
    let row = await VendorAccount.findOne({ where: { email } });
    if (row) {
        row.status = 'Active';
        row.password = password;
        if (!row.shopName) row.shopName = 'Ammad Hadi Stor';
        if (!row.ownerName) row.ownerName = 'Ammad Hadi';
        if (!row.shopId) row.shopId = 1;
        await row.save();
        return row;
    }
    return VendorAccount.create({
        shopkeeperId: await nextShopkeeperId(),
        shopName: 'Ammad Hadi Stor',
        ownerName: 'Ammad Hadi',
        email,
        phone: '03317012010',
        address: 'Local Market, Pakistan',
        password,
        status: 'Active',
        shopId: 1,
        biometricEnabled: false
    });
}

async function ensureDefaultVendor() {
    await ensureOfficialShopkeeper();
    const rows = await VendorAccount.findAll();
    for (const row of rows) {
        if (!row.shopkeeperId) {
            row.shopkeeperId = await nextShopkeeperId();
            await row.save();
        }
    }
    const email = 'shopkeeper@markithon.com';
    let row = await VendorAccount.findOne({ where: { email } });
    if (row) {
        if (row.status !== 'Active') {
            row.status = 'Active';
            await row.save();
        }
        return row;
    }
    return VendorAccount.create({
        shopkeeperId: 'SK-9042',
        shopName: 'Ammad Hadi Stor',
        ownerName: 'Ammad Hadi',
        email,
        phone: '03001234567',
        address: 'Local Market, Pakistan',
        password: await hashPassword('Shopkeeper@123'),
        status: 'Active',
        shopId: 1,
        biometricEnabled: false
    });
}

module.exports = {
    publicVendor,
    nextShopkeeperId,
    safeImage,
    shopkeeperPhotoUrl,
    syncShopkeeperPhoto,
    putChallenge,
    takeChallenge,
    randomChallenge,
    ensureDefaultVendor,
    ensureOfficialShopkeeper,
    OFFICIAL_SHOPKEEPER_EMAIL
};

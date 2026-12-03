const ShopProfile = require('../models/ShopProfile');
const VendorAccount = require('../models/VendorAccount');
const BroadcastGroup = require('../models/BroadcastGroup');
const BroadcastGroupMember = require('../models/BroadcastGroupMember');
const { waDigits } = require('./broadcastPhone');

function shopCard(profile, vendor, groups) {
    const shopId = Number(profile.ShopId || (vendor && vendor.shopId) || 0);
    const phone = (profile.whatsappNumber || profile.phoneNumber || (vendor && vendor.phone) || '').trim();
    return {
        shopId,
        shopName: profile.shopName || (vendor && vendor.shopName) || 'Shop',
        ownerName: profile.ownerName || (vendor && vendor.ownerName) || '',
        phone,
        whatsapp: waDigits(phone),
        email: profile.emailAddress || (vendor && vendor.email) || '',
        groups: groups || []
    };
}

async function listRecipientShops() {
    const [profiles, vendors, members, groups] = await Promise.all([
        ShopProfile.findAll({ order: [['ShopId', 'ASC']] }),
        VendorAccount.findAll(),
        BroadcastGroupMember.findAll(),
        BroadcastGroup.findAll()
    ]);
    const groupName = new Map(groups.map((row) => [row.id, row.name]));
    const groupsByShop = new Map();
    members.forEach((row) => {
        const list = groupsByShop.get(row.shopId) || [];
        const name = groupName.get(row.groupId);
        if (name && !list.includes(name)) list.push(name);
        groupsByShop.set(row.shopId, list);
    });
    const vendorByShop = new Map();
    vendors.forEach((row) => {
        if (row.shopId) vendorByShop.set(Number(row.shopId), row);
    });
    const seen = new Set();
    const shops = [];
    profiles.forEach((profile) => {
        const id = Number(profile.ShopId);
        if (!id || seen.has(id)) return;
        seen.add(id);
        shops.push(shopCard(profile, vendorByShop.get(id), groupsByShop.get(id) || []));
    });
    return shops;
}

async function shopsByIds(ids) {
    const all = await listRecipientShops();
    const set = new Set((ids || []).map(Number));
    return all.filter((row) => set.has(row.shopId));
}

async function snapshotShop(shopId) {
    const shops = await shopsByIds([shopId]);
    return shops[0] || null;
}

module.exports = { listRecipientShops, shopsByIds, snapshotShop };

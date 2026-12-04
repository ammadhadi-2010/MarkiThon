const { Op } = require('sequelize');
const VendorAccount = require('../../models/VendorAccount');
const ShopProfile = require('../../models/ShopProfile');
const { publicVendor } = require('../vendorProfile');
const { shopAccountKind, indexByShopId } = require('../shopDisplay');

async function listVendors() {
    const rows = await VendorAccount.findAll({ order: [['createdAt', 'DESC']] });
    const ids = rows.map((v) => Number(v.shopId) || 0).filter(Boolean);
    const profiles = ids.length
        ? await ShopProfile.findAll({ where: { ShopId: { [Op.in]: ids } } })
        : [];
    const byP = indexByShopId(profiles);
    return rows.map((row) => {
        const json = publicVendor(row);
        json.accountKind = shopAccountKind(row, byP[row.shopId]);
        json.isSetupCompleted = Boolean(byP[row.shopId] && byP[row.shopId].isSetupCompleted);
        return json;
    }).filter((row) => row.accountKind === 'shopkeeper');
}

async function updateVendorStatus(id, status) {
    const allowed = ['Active', 'Pending Admin Approval', 'Suspended'];
    if (!allowed.includes(status)) return null;
    const vendor = await VendorAccount.findByPk(id);
    if (!vendor) return { missing: true };
    vendor.status = status;
    await vendor.save();
    return publicVendor(vendor);
}

module.exports = { listVendors, updateVendorStatus };

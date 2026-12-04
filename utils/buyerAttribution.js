const VendorAccount = require('../models/VendorAccount');
const { findVendorByReferral } = require('./referralCode');

function shopIdFromValue(value) {
    const n = Number(value);
    return n > 0 ? n : 0;
}

function attributionFromReq(req) {
    const body = (req && req.body) || {};
    return {
        referralCode: String(body.referralCode || body.ref || '').trim(),
        sourceShopId: shopIdFromValue(body.sourceShopId || body.shopId)
    };
}

function normalizeAttr(attr) {
    if (!attr) return {};
    if (typeof attr === 'string') return { referralCode: attr };
    if (attr.body || attr.headers) return attributionFromReq(attr);
    return {
        referralCode: String(attr.referralCode || attr.ref || '').trim(),
        sourceShopId: shopIdFromValue(attr.sourceShopId || attr.shopId)
    };
}

async function vendorForShopId(shopId) {
    const id = shopIdFromValue(shopId);
    if (!id) return null;
    return VendorAccount.findOne({ where: { shopId: id } });
}

async function applyBuyerAttribution(buyer, attr) {
    if (!buyer) return buyer;
    const bits = normalizeAttr(attr);
    const patch = {};
    if (!buyer.referredByVendorId && bits.referralCode) {
        const vendor = await findVendorByReferral(bits.referralCode);
        if (vendor) {
            patch.referredByVendorId = vendor.id;
            patch.referredByCode = vendor.referralCode || bits.referralCode;
            if (!buyer.sourceShopId && vendor.shopId) patch.sourceShopId = vendor.shopId;
        }
    }
    const haveShop = Number(buyer.sourceShopId || patch.sourceShopId) || 0;
    if (!haveShop && bits.sourceShopId) {
        patch.sourceShopId = bits.sourceShopId;
        if (!(buyer.referredByVendorId || patch.referredByVendorId)) {
            const vendor = await vendorForShopId(bits.sourceShopId);
            if (vendor) {
                patch.referredByVendorId = vendor.id;
                patch.referredByCode = vendor.referralCode || vendor.shopkeeperId || '';
            }
        }
    }
    if (!Object.keys(patch).length) return buyer;
    Object.assign(buyer, patch);
    await buyer.save();
    return buyer;
}

module.exports = {
    shopIdFromValue,
    attributionFromReq,
    normalizeAttr,
    vendorForShopId,
    applyBuyerAttribution
};

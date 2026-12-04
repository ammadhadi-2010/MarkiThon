const ShopProfile = require('../models/ShopProfile');

const LOCK_MESSAGE = 'You remain a visitor until you submit your shopkeeper profile and an admin approves it. Only Profile Settings is available. Inventory stays locked.';

function vendorIsApproved(vendor) {
    return Boolean(vendor && vendor.status === 'Active');
}

function profileIsSubmitted(profile) {
    return Boolean(profile && profile.isSetupCompleted === true);
}

async function loadShopProfile(shopId) {
    const id = Number(shopId) || 0;
    if (!id) return null;
    return ShopProfile.findOne({ where: { ShopId: id } });
}

async function healLegacySetup(vendor, profile) {
    if (!vendorIsApproved(vendor) || !profile || profile.isSetupCompleted) return profile;
    if (String(profile.shopName || '').trim().length < 2) return profile;
    await profile.update({ isSetupCompleted: true });
    return profile;
}

async function shopOpsFlags(vendor) {
    const approved = vendorIsApproved(vendor);
    let profile = await loadShopProfile(vendor && vendor.shopId);
    profile = await healLegacySetup(vendor, profile);
    const submitted = profileIsSubmitted(profile);
    const unlocked = approved && submitted;
    return {
        approved,
        submitted,
        opsUnlocked: unlocked,
        isSetupCompleted: submitted,
        isApproved: approved,
        accountKind: unlocked ? 'shopkeeper' : 'visitor'
    };
}

function withOpsFlags(user, flags) {
    const row = user || {};
    return Object.assign({}, row, {
        isApproved: Boolean(flags && flags.approved),
        isSetupCompleted: Boolean(flags && flags.submitted),
        opsUnlocked: Boolean(flags && flags.opsUnlocked),
        accountKind: (flags && flags.accountKind) || 'visitor'
    });
}

module.exports = {
    LOCK_MESSAGE,
    vendorIsApproved,
    profileIsSubmitted,
    shopOpsFlags,
    withOpsFlags
};

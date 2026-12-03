const ShopProfile = require('../../models/ShopProfile');
const ShopDigitalSetup = require('../../models/ShopDigitalSetup');
const ShopSubscription = require('../../models/ShopSubscription');
const VendorAccount = require('../../models/VendorAccount');
const Staff = require('../../models/Staff');
const { findPlan, limitsForShop } = require('../subscriptionPlans');
const { applyTerm } = require('../subscriptionExpiry');
const { presentShop } = require('./shopPresent');

async function resolveVendor(profile, vendorId) {
    if (vendorId) {
        const byId = await VendorAccount.findByPk(vendorId);
        if (byId) return byId;
    }
    if (profile && profile.shopName) {
        const byName = await VendorAccount.findOne({ where: { shopName: profile.shopName } });
        if (byName) return byName;
    }
    if (profile && profile.ShopId) {
        const byShop = await VendorAccount.findOne({ where: { shopId: profile.ShopId } });
        if (byShop) return byShop;
    }
    return null;
}

async function emptyParts(vendor, shopId) {
    return { profile: null, digital: null, subscription: null, vendor, staff: [], shopId: shopId || 0 };
}

async function partsForShopId(shopId, vendor) {
    const [profile, digital, subscription, staff] = await Promise.all([
        ShopProfile.findOne({ where: { ShopId: shopId } }),
        ShopDigitalSetup.findOne({ where: { ShopId: shopId } }),
        ShopSubscription.findOne({ where: { ShopId: shopId } }),
        Staff.findAll({ where: { ShopId: shopId }, order: [['fullName', 'ASC']] })
    ]);
    return { profile, digital, subscription, vendor, staff, shopId };
}

async function loadLiveParts(vendorId) {
    if (vendorId) {
        const vendor = await VendorAccount.findByPk(vendorId);
        if (!vendor) return emptyParts(null, 0);
        if (vendor.shopId) return partsForShopId(Number(vendor.shopId), vendor);
        const named = await ShopProfile.findOne({ where: { shopName: vendor.shopName } });
        if (named && named.ShopId) {
            const parts = await partsForShopId(Number(named.ShopId), vendor);
            return { ...parts, profile: parts.profile || named };
        }
        return emptyParts(vendor, 0);
    }
    const profile = await ShopProfile.findOne({ where: { ShopId: 1 } });
    const vendor = await resolveVendor(profile, vendorId);
    return partsForShopId(1, vendor);
}

function presentLiveShop(parts) {
    return presentShop(parts);
}

async function buildLiveShop(vendorId) {
    return presentLiveShop(await loadLiveParts(vendorId));
}

async function updateLiveShop(body, vendorId) {
    const parts = await loadLiveParts(vendorId);
    if (!parts.profile) return null;
    const shopId = parts.shopId || 1;
    const status = String(body.status || '').trim();
    if (['Active', 'Pending', 'Suspended'].includes(status)) {
        let digital = parts.digital;
        if (!digital) digital = await ShopDigitalSetup.create({ ShopId: shopId, isApproved: false });
        const approved = status === 'Active';
        await digital.update({ isApproved: approved });
        await parts.profile.update({ isSetupCompleted: approved });
        if (parts.vendor) {
            await parts.vendor.update({
                status: status === 'Suspended'
                    ? 'Suspended'
                    : (approved ? 'Active' : 'Pending Admin Approval')
            });
        }
    }
    if (body.package || body.selectedPackage || body.billingCycle) {
        let sub = parts.subscription;
        if (!sub) sub = await ShopSubscription.create({ ShopId: shopId });
        const planId = body.selectedPackage || body.package || sub.selectedPackage;
        const plan = findPlan(planId);
        const billingCycle = body.billingCycle === 'yearly' ? 'yearly' : 'monthly';
        const limits = limitsForShop(plan, sub);
        await sub.update({
            selectedPackage: plan?.id || planId,
            subscriptionPlan: plan?.id || planId,
            monthlyPrice: plan?.monthlyPrice || 0,
            yearlyPrice: plan?.yearlyPrice || 0,
            billingCycle,
            productLimit: limits.productLimit,
            orderLimit: limits.orderLimit,
            paymentStatus: (plan?.monthlyPrice || 0) === 0 ? 'free' : (sub.paymentStatus || 'active')
        });
        await applyTerm(sub, { resetCycle: true, billingCycle, selectedPackage: plan?.id || planId });
    }
    if (body.subscriptionEndDate || body.extendDays) {
        let sub = parts.subscription;
        if (!sub) sub = await ShopSubscription.create({ ShopId: shopId });
        await applyTerm(sub, {
            subscriptionEndDate: body.subscriptionEndDate,
            extendDays: body.extendDays
        });
    }
    return presentLiveShop(await loadLiveParts(parts.vendor && parts.vendor.id));
}

module.exports = { buildLiveShop, updateLiveShop, presentLiveShop, loadLiveParts };

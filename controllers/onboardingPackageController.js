const ShopSubscription = require('../models/ShopSubscription');
const { activeShopId } = require('../utils/shopScope');
const { findPlan, limitsForShop } = require('../utils/subscriptionPlans');
const { rejectPackageSwitch, presentPackageLock } = require('../utils/packageLock');
const { applyTerm } = require('../utils/subscriptionExpiry');

async function getOrCreateSub() {
    const shopId = await activeShopId();
    let row = await ShopSubscription.findOne({ where: { ShopId: shopId } });
    if (!row) {
        row = await ShopSubscription.create({
            selectedPackage: '',
            monthlyPrice: 0,
            yearlyPrice: 0,
            billingCycle: 'monthly',
            productLimit: 0,
            orderLimit: 0,
            paymentStatus: 'none',
            ShopId: shopId
        });
    }
    return row;
}

exports.saveStep5 = async (req, res) => {
    try {
        const plan = findPlan(req.body.selectedPackage);
        const row = await getOrCreateSub();
        const billingCycle = req.body.billingCycle === 'yearly' ? 'yearly' : 'monthly';
        const planId = plan?.id || 'Basic';
        const gate = rejectPackageSwitch(row, planId, billingCycle);
        if (gate && gate.blocked) return res.status(gate.status).json(gate.body);
        if (gate && gate.skip) {
            return res.status(200).json({
                message: 'Active plan is locked until expiry.',
                profile: row,
                packageLock: gate.lock
            });
        }
        const limits = limitsForShop(plan, row);
        await row.update({
            selectedPackage: planId,
            subscriptionPlan: planId,
            packageName: plan?.label || planId,
            monthlyPrice: plan?.monthlyPrice || 0,
            yearlyPrice: plan?.yearlyPrice || 0,
            billingCycle,
            productLimit: limits.productLimit,
            orderLimit: limits.orderLimit
        });
        await applyTerm(row, { resetCycle: true, billingCycle, selectedPackage: planId });
        await row.reload();
        res.status(200).json({
            message: 'Package plan saved.',
            profile: row,
            packageLock: presentPackageLock(row)
        });
    } catch (error) {
        res.status(500).json({ message: 'Error saving package', error: error.message });
    }
};

const {
    loadPlans,
    writePlans,
    findPlan,
    priceForPlan,
    limitsForShop,
    cleanPlan
} = require('../utils/subscriptionPlans');
const { activeShopId } = require('../utils/shopScope');
const { loadAndSync, applyTerm, snapshot } = require('../utils/subscriptionExpiry');
const { rejectPackageSwitch, presentPackageLock, withPeriodFields } = require('../utils/packageLock');

async function getOrCreateSub() {
    return loadAndSync(await activeShopId());
}

exports.getPlans = async (req, res) => {
    try {
        const store = await loadPlans();
        res.status(200).json(store);
    } catch (error) {
        res.status(500).json({ message: 'Could not load subscription plans.' });
    }
};

exports.savePlans = async (req, res) => {
    try {
        const incoming = Array.isArray(req.body.plans) ? req.body.plans : [];
        const saved = await writePlans({ plans: incoming.map(cleanPlan) });
        res.status(200).json({ message: 'Subscription plans saved to the database.', ...saved });
    } catch (error) {
        res.status(500).json({ message: error.message || 'Could not save subscription plans.' });
    }
};

exports.getShopSubscription = async (req, res) => {
    try {
        const row = await getOrCreateSub();
        res.status(200).json({
            subscription: row,
            plans: (await loadPlans()).plans,
            term: snapshot(row, Date.now()),
            serverNow: Date.now()
        });
    } catch (error) {
        res.status(500).json({ message: 'Could not load shop subscription.' });
    }
};

exports.subscribeStep4 = async (req, res) => {
    try {
        const plan = findPlan(req.body.selectedPackage);
        if (!plan) return res.status(400).json({ message: 'Select a valid subscription plan.' });
        const billingCycle = String(plan.id).toLowerCase() === 'basic'
            ? 'monthly'
            : (req.body.billingCycle === 'yearly' ? 'yearly' : 'monthly');
        const amount = priceForPlan(plan, billingCycle);
        const method = String(req.body.paymentMethod || '').trim();
        const trx = String(req.body.transactionReference || '').trim().slice(0, 80);
        let paymentStatus = 'free';
        if (amount > 0) {
            if (!method) return res.status(400).json({ message: 'Select a payment method.' });
            if (method !== 'Card' && !trx) {
                return res.status(400).json({ message: 'Enter the transaction reference (TRX ID).' });
            }
            paymentStatus = method === 'Card' ? 'active' : 'pending';
        }
        const row = await getOrCreateSub();
        const gate = rejectPackageSwitch(row, plan.id, billingCycle);
        if (gate && gate.blocked) return res.status(gate.status).json(gate.body);
        if (gate && gate.skip) {
            return res.status(200).json({
                message: 'Active plan is locked until expiry. Other profile details can still be updated.',
                profile: row,
                packageLock: gate.lock
            });
        }
        const limits = limitsForShop(plan, row);
        await row.update(withPeriodFields({
            selectedPackage: plan.id,
            subscriptionPlan: plan.id,
            packageName: plan.label || plan.id,
            monthlyPrice: plan.monthlyPrice,
            yearlyPrice: plan.yearlyPrice,
            billingCycle,
            productLimit: limits.productLimit,
            orderLimit: limits.orderLimit,
            paymentMethod: amount > 0 ? method : 'Free',
            transactionReference: trx || null,
            paymentStatus
        }, row));
        await applyTerm(row, { resetCycle: true, billingCycle, selectedPackage: plan.id });
        await row.reload();
        res.status(200).json({
            message: paymentStatus === 'pending'
                ? 'Payment submitted for admin approval.'
                : 'Subscription plan activated.',
            profile: row,
            packageLock: presentPackageLock(row)
        });
    } catch (error) {
        res.status(500).json({ message: 'Could not save the subscription plan.' });
    }
};

exports.overrideShopLimits = async (req, res) => {
    try {
        const shopId = Number((req.body && req.body.shopId) || req.query.shopId);
        if (!(shopId > 0)) return res.status(400).json({ message: 'A valid shop id is required.' });
        const row = await loadAndSync(shopId);
        const products = req.body.limitOverrideProducts;
        const orders = req.body.limitOverrideOrders;
        const note = String(req.body.extensionNote || '').trim().slice(0, 500) || null;
        const patch = { extensionNote: note };
        if (products !== undefined && products !== '') {
            patch.limitOverrideProducts = Math.max(0, Number(products) || 0);
        }
        if (orders !== undefined && orders !== '') {
            patch.limitOverrideOrders = Math.max(0, Number(orders) || 0);
        }
        await row.update(patch);
        await row.reload();
        const plan = findPlan(row.selectedPackage);
        const limits = limitsForShop(plan, row);
        await row.update({
            productLimit: limits.productLimit,
            orderLimit: limits.orderLimit
        });
        await row.reload();
        res.status(200).json({ message: 'Shop limits updated.', subscription: row });
    } catch (error) {
        res.status(500).json({ message: 'Could not update shop limits.' });
    }
};

exports.approvePayment = async (req, res) => {
    try {
        const row = await getOrCreateSub();
        await row.update({ paymentStatus: 'active' });
        await applyTerm(row, { resetCycle: true, billingCycle: row.billingCycle, selectedPackage: row.selectedPackage });
        res.status(200).json({ message: 'Payment approved and plan activated.', subscription: row });
    } catch (error) {
        res.status(500).json({ message: 'Could not approve payment.' });
    }
};

exports.listPendingPayments = async (req, res) => {
    try {
        const row = await getOrCreateSub();
        const pending = row.paymentStatus === 'pending' ? [row] : [];
        res.status(200).json({ rows: pending });
    } catch (error) {
        res.status(500).json({ message: 'Could not load pending payments.' });
    }
};

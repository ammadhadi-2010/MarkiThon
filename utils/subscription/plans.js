const fs = require('fs');
const path = require('path');
const SubscriptionPlan = require('../../models/subscription/SubscriptionPlan');

const jsonFile = path.join(__dirname, '../../data/subscription-plans.json');
let cache = { updatedAt: '', plans: [] };

function defaultPlans() {
    return {
        updatedAt: '',
        plans: [
            {
                id: 'Basic', label: 'Basic Free Plan', icon: '🥇',
                monthlyPrice: 0, yearlyPrice: 0, productLimit: 50, orderLimit: 100,
                popular: false,
                features: ['Inventory Management', 'Billing / POS', 'Customer Ledger', 'Basic Reports']
            },
            {
                id: 'Business', label: 'Business', icon: '👑',
                monthlyPrice: 2499, yearlyPrice: 28998, productLimit: 500, orderLimit: 2000,
                popular: true,
                features: ['All Basic Features', 'Wholesale Orders', 'Supplier Ledger', 'Multi-User (3)', 'Advanced Reports']
            },
            {
                id: 'Premium', label: 'Premium', icon: '💎',
                monthlyPrice: 4999, yearlyPrice: 57999, productLimit: 5000, orderLimit: 20000,
                popular: false,
                features: ['All Business Features', 'Online Store', 'Multi-Branch (Up to 5)', 'API Access', 'Priority Support']
            }
        ]
    };
}

function cleanPlan(row, index) {
    const id = String((row && row.id) || '').trim();
    const basic = id.toLowerCase() === 'basic' || Number(index) === 0;
    return {
        id,
        label: String((row && (row.label || row.id)) || '').trim(),
        icon: String((row && row.icon) || '📦').trim(),
        monthlyPrice: Math.max(0, Number(row && row.monthlyPrice) || 0),
        yearlyPrice: basic ? 0 : Math.max(0, Number(row && row.yearlyPrice) || 0),
        productLimit: Math.max(0, Number(row && row.productLimit) || 0),
        orderLimit: Math.max(0, Number(row && row.orderLimit) || 0),
        popular: Boolean(row && row.popular),
        features: Array.isArray(row && row.features)
            ? row.features.map((item) => String(item).trim()).filter(Boolean).slice(0, 12)
            : [],
        sortOrder: Number(row && row.sortOrder) || index || 0
    };
}

function present(row) {
    const item = row.toJSON ? row.toJSON() : row;
    return cleanPlan({
        id: item.planKey || item.id,
        label: item.label,
        icon: item.icon,
        monthlyPrice: item.monthlyPrice,
        yearlyPrice: item.yearlyPrice,
        productLimit: item.productLimit,
        orderLimit: item.orderLimit,
        popular: item.popular,
        features: item.features,
        sortOrder: item.sortOrder
    }, item.sortOrder);
}

function toRow(plan, index) {
    return {
        planKey: plan.id,
        label: plan.label,
        icon: plan.icon,
        monthlyPrice: plan.monthlyPrice,
        yearlyPrice: plan.yearlyPrice,
        productLimit: plan.productLimit,
        orderLimit: plan.orderLimit,
        popular: plan.popular,
        features: plan.features,
        sortOrder: index
    };
}

function readJsonFallback() {
    try {
        const raw = JSON.parse(fs.readFileSync(jsonFile, 'utf8'));
        const plans = (raw.plans || []).map(cleanPlan).filter((item) => item.id);
        if (plans.length) return { updatedAt: raw.updatedAt || '', plans };
    } catch (error) {
        /* use defaults */
    }
    return defaultPlans();
}

async function refreshCache() {
    const rows = await SubscriptionPlan.findAll({ order: [['sortOrder', 'ASC'], ['id', 'ASC']] });
    cache = {
        updatedAt: new Date().toISOString(),
        plans: rows.map(present)
    };
    return cache;
}

function readPlans() {
    if (cache.plans.length) return cache;
    return defaultPlans();
}

async function loadPlans() {
    if (!cache.plans.length) await seedPlans();
    else await refreshCache();
    return cache;
}

async function writePlans(store) {
    const plans = (store.plans || []).map(cleanPlan).filter((item) => item.id);
    if (!plans.length) throw new Error('Enter at least one plan.');
    const keys = plans.map((item) => item.id);
    const existing = await SubscriptionPlan.findAll();
    for (let index = 0; index < plans.length; index += 1) {
        const plan = plans[index];
        const found = existing.find((row) => row.planKey === plan.id);
        if (found) await found.update(toRow(plan, index));
        else await SubscriptionPlan.create(toRow(plan, index));
    }
    for (const row of existing) {
        if (!keys.includes(row.planKey)) await row.destroy();
    }
    return refreshCache();
}

async function seedPlans() {
    const count = await SubscriptionPlan.count();
    if (count === 0) {
        const source = readJsonFallback();
        await SubscriptionPlan.bulkCreate(source.plans.map((plan, index) => toRow(cleanPlan(plan, index), index)));
    }
    return refreshCache();
}

function findPlan(planId) {
    const plans = readPlans().plans;
    return plans.find((item) => item.id === planId) || plans[0] || null;
}

function priceForPlan(plan, billingCycle) {
    if (!plan) return 0;
    return billingCycle === 'yearly' ? Number(plan.yearlyPrice) || 0 : Number(plan.monthlyPrice) || 0;
}

function limitsForShop(plan, overrides) {
    const extraProducts = Number(overrides && overrides.limitOverrideProducts) || 0;
    const extraOrders = Number(overrides && overrides.limitOverrideOrders) || 0;
    return {
        productLimit: (Number(plan && plan.productLimit) || 0) + extraProducts,
        orderLimit: (Number(plan && plan.orderLimit) || 0) + extraOrders
    };
}

module.exports = {
    defaultPlans,
    cleanPlan,
    readPlans,
    loadPlans,
    writePlans,
    seedPlans,
    findPlan,
    priceForPlan,
    limitsForShop
};

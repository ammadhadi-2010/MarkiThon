const ShopSubscription = require('../models/ShopSubscription');
const Shop = require('../models/Shop');
const { findPlan } = require('./subscriptionPlans');
const { withPeriodFields, presentPackageLock, packageLabel } = require('./packageLock');

const DAY_MS = 24 * 60 * 60 * 1000;
const GRACE_MS = 3 * DAY_MS;

function cycleDays(cycle) {
    return cycle === 'yearly' ? 365 : 30;
}

function endMs(row) {
    const stamp = Date.parse(row && (row.packageExpiresAt || row.subscriptionEndDate));
    return Number.isFinite(stamp) ? stamp : 0;
}

function remainingDays(row, now) {
    const end = endMs(row);
    if (!end) return 0;
    return Math.max(0, Math.ceil((end - now) / DAY_MS));
}

function computeStatus(row, now) {
    const end = endMs(row);
    if (!end) return 'active';
    if (now > end) return 'expired';
    if (end - now <= GRACE_MS) return 'grace';
    return 'active';
}

function snapshot(row, now) {
    const status = computeStatus(row, now);
    const lock = presentPackageLock(row, now);
    return {
        subscriptionPlan: lock.packageName || 'Basic',
        subscriptionStartDate: lock.packageStartedAt,
        subscriptionEndDate: lock.packageExpiresAt,
        subscriptionStatus: status,
        remainingDays: remainingDays(row, now),
        billingCycle: lock.billingCycle,
        serverNow: now,
        expired: status === 'expired',
        packageLock: lock
    };
}

function termPatch(row, cycle, fromNow) {
    const now = Date.now();
    const start = fromNow || !row.subscriptionStartDate ? new Date(now) : new Date(row.subscriptionStartDate);
    const base = fromNow ? now : Math.max(now, endMs(row) || 0);
    const end = new Date(base + cycleDays(cycle) * DAY_MS);
    const next = {
        subscriptionPlan: row.selectedPackage || row.subscriptionPlan || 'Basic',
        subscriptionStartDate: start,
        subscriptionEndDate: end
    };
    next.subscriptionStatus = computeStatus(next, now);
    return next;
}

function extendPatch(row, days) {
    const now = Date.now();
    const add = Math.max(1, Number(days) || 30);
    const base = Math.max(now, endMs(row) || 0);
    const start = row.subscriptionStartDate ? new Date(row.subscriptionStartDate) : new Date(now);
    const next = {
        subscriptionStartDate: start,
        subscriptionEndDate: new Date(base + add * DAY_MS),
        subscriptionPlan: row.selectedPackage || row.subscriptionPlan || 'Basic'
    };
    next.subscriptionStatus = computeStatus(next, now);
    return next;
}

async function mirrorShopRow(shopId, patch) {
    try {
        const shop = await Shop.findByPk(shopId);
        if (shop) await shop.update(patch);
    } catch (error) {
        /* Integer ShopId tenants do not always have a UUID Shop row. */
    }
}

async function loadAndSync(shopId) {
    const id = Number(shopId) || 1;
    let row = await ShopSubscription.findOne({ where: { ShopId: id } });
    if (!row) {
        const basic = findPlan('Basic');
        row = await ShopSubscription.create({
            selectedPackage: basic?.id || 'Basic',
            subscriptionPlan: basic?.id || 'Basic',
            monthlyPrice: basic?.monthlyPrice || 0,
            yearlyPrice: basic?.yearlyPrice || 0,
            billingCycle: 'monthly',
            productLimit: basic?.productLimit || 50,
            orderLimit: basic?.orderLimit || 100,
            paymentStatus: 'free',
            ShopId: id
        });
    }
    if (!row.subscriptionEndDate && !row.packageExpiresAt && packageLabel(row)) {
        const seeded = withPeriodFields(termPatch(row, row.billingCycle || 'monthly', true), row);
        await row.update(seeded);
        await mirrorShopRow(id, seeded);
        await row.reload();
    } else if (row.subscriptionEndDate && !row.packageExpiresAt) {
        const synced = withPeriodFields({}, row);
        await row.update(synced);
        await row.reload();
    }
    const status = computeStatus(row, Date.now());
    if (row.subscriptionStatus !== status || !row.subscriptionPlan) {
        await row.update({
            subscriptionStatus: status,
            subscriptionPlan: row.subscriptionPlan || row.selectedPackage || 'Basic'
        });
        await row.reload();
    }
    return row;
}

async function snapshotForShop(shopId) {
    const row = await loadAndSync(shopId);
    return snapshot(row, Date.now());
}

async function applyTerm(row, body) {
    const shopId = row.ShopId;
    let patch = {};
    if (body.subscriptionEndDate) {
        const end = new Date(body.subscriptionEndDate);
        if (Number.isNaN(end.getTime())) return { error: 'Enter a valid subscription end date.' };
        const start = row.subscriptionStartDate ? new Date(row.subscriptionStartDate) : new Date();
        patch = {
            subscriptionStartDate: start,
            subscriptionEndDate: end,
            subscriptionPlan: row.selectedPackage || row.subscriptionPlan || 'Basic'
        };
        patch.subscriptionStatus = computeStatus(patch, Date.now());
    } else if (body.extendDays) {
        patch = extendPatch(row, body.extendDays);
    } else if (body.resetCycle || body.billingCycle || body.selectedPackage) {
        patch = termPatch(Object.assign({}, row.toJSON ? row.toJSON() : row, {
            selectedPackage: body.selectedPackage || row.selectedPackage
        }), body.billingCycle || row.billingCycle || 'monthly', true);
    }
    if (!Object.keys(patch).length) return { row };
    patch = withPeriodFields(patch, row);
    await row.update(patch);
    await mirrorShopRow(shopId, patch);
    await row.reload();
    return { row };
}

module.exports = {
    DAY_MS,
    remainingDays,
    computeStatus,
    snapshot,
    snapshotForShop,
    loadAndSync,
    applyTerm,
    termPatch,
    extendPatch,
    mirrorShopRow
};

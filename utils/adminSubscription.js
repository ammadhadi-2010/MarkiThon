const { Op } = require('sequelize');
const ShopSubscription = require('../models/ShopSubscription');
const VendorAccount = require('../models/VendorAccount');
const ShopProfile = require('../models/ShopProfile');
const SubscriptionPackage = require('../models/SubscriptionPackage');
const { computeStatus, remainingDays, loadAndSync } = require('./subscriptionExpiry');

const DAY_MS = 24 * 60 * 60 * 1000;
const EXPIRING_DAYS = 5;

function bucketOf(row, now) {
    const remain = remainingDays(row, now);
    const status = computeStatus(row, now);
    if (status === 'expired' || remain <= 0 && Date.parse(row.subscriptionEndDate) < now) {
        return 'expired';
    }
    if (remain > 0 && remain <= EXPIRING_DAYS) return 'expiring';
    return 'active';
}

function renewalOf(row, bucket) {
    if (row.paymentStatus === 'pending') return 'pending';
    if (row.paymentStatus === 'free' || Number(row.monthlyPrice) === 0) {
        return bucket === 'expired' ? 'overdue' : 'free';
    }
    const raw = String(row.renewalStatus || 'none');
    if (['pending', 'paid', 'overdue'].includes(raw)) {
        if (bucket === 'expired' && raw !== 'paid') return 'overdue';
        return raw;
    }
    if (bucket === 'expired') return 'overdue';
    if (row.paymentStatus === 'active' || row.paymentStatus === 'paid') return 'paid';
    return 'none';
}

function presentShopSub(row, vendor, profile, pack, now) {
    const json = row.toJSON ? row.toJSON() : row;
    const bucket = bucketOf(json, now);
    return {
        shopId: Number(json.ShopId) || 0,
        shopName: (vendor && vendor.shopName) || (profile && profile.shopName) || json.subscriptionPlan || 'Shop',
        ownerName: (vendor && vendor.ownerName) || (profile && profile.ownerName) || '',
        packageId: json.packageId || null,
        packageName: (pack && pack.name) || json.subscriptionPlan || json.selectedPackage || '—',
        subscriptionStartDate: json.subscriptionStartDate || null,
        subscriptionEndDate: json.subscriptionEndDate || null,
        subscriptionStatus: computeStatus(json, now),
        bucket,
        daysRemaining: remainingDays(json, now),
        renewalStatus: renewalOf(json, bucket),
        paymentStatus: json.paymentStatus || '',
        monthlyPrice: Number(json.monthlyPrice) || 0
    };
}

function isApprovedShopkeeper(vendor, profile) {
    return Boolean(vendor && vendor.status === 'Active'
        && profile && profile.isSetupCompleted === true);
}

async function listManagedShops(query) {
    const now = Date.now();
    const search = String((query && query.search) || '').trim().toLowerCase();
    const status = String((query && query.status) || 'all').toLowerCase();
    const [subs, vendors, profiles, packages] = await Promise.all([
        ShopSubscription.findAll({ order: [['ShopId', 'ASC']] }),
        VendorAccount.findAll(),
        ShopProfile.findAll(),
        SubscriptionPackage.findAll()
    ]);
    const packMap = new Map(packages.map((row) => [row.id, row]));
    const vendorMap = new Map();
    vendors.forEach((row) => {
        if (row.shopId) vendorMap.set(Number(row.shopId), row);
    });
    const profileMap = new Map();
    profiles.forEach((row) => profileMap.set(Number(row.ShopId), row));
    const ids = new Set(subs.map((row) => Number(row.ShopId)).filter(Boolean));
    vendors.forEach((row) => {
        if (row.shopId) ids.add(Number(row.shopId));
    });
    if (!ids.size) ids.add(1);
    let shops = [];
    for (const shopId of [...ids].sort((a, b) => a - b)) {
        const synced = await loadAndSync(shopId);
        const vendor = vendorMap.get(shopId);
        const profile = profileMap.get(shopId);
        if (!isApprovedShopkeeper(vendor, profile)) continue;
        shops.push(presentShopSub(
            synced,
            vendor,
            profile,
            packMap.get(synced.packageId),
            now
        ));
    }
    const counts = { active: 0, expiring: 0, expired: 0, pending: 0 };
    shops.forEach((row) => {
        if (row.bucket === 'active') counts.active += 1;
        if (row.bucket === 'expiring') counts.expiring += 1;
        if (row.bucket === 'expired') counts.expired += 1;
        if (row.renewalStatus === 'pending') counts.pending += 1;
    });
    if (search) {
        shops = shops.filter((row) => (row.shopName + ' ' + row.ownerName + ' ' + row.packageName)
            .toLowerCase().includes(search));
    }
    if (status === 'active' || status === 'expiring' || status === 'expired') {
        shops = shops.filter((row) => row.bucket === status);
    }
    return { now, shops, counts };
}

function nextEndDate(row, body, pack) {
    const now = Date.now();
    const currentEnd = Date.parse(row.subscriptionEndDate);
    const active = Number.isFinite(currentEnd) && currentEnd > now;
    if (body.customEndDate) {
        const custom = new Date(body.customEndDate);
        if (Number.isNaN(custom.getTime())) return { error: 'Enter a valid custom end date.' };
        return { end: custom, action: active ? 'extended' : 'renewed' };
    }
    const days = Number(body.daysToAdd) || (pack && pack.durationDays) || 30;
    const base = active ? currentEnd : now;
    const action = active
        ? (body.packageId && Number(body.packageId) !== Number(row.packageId) ? 'changed' : 'extended')
        : (row.subscriptionEndDate ? 'renewed' : 'assigned');
    return { end: new Date(base + days * DAY_MS), action, days };
}

async function seedPackages() {
    const count = await SubscriptionPackage.count();
    if (count !== 0) return { seeded: false, count };
    await SubscriptionPackage.bulkCreate([
        { name: '1-Month Plan', durationDays: 30, price: 0, description: 'Monthly access to inventory and billing.', isActive: true },
        { name: 'Business Monthly', durationDays: 30, price: 2499, description: 'Business plan billed every 30 days.', isActive: true },
        { name: 'Premium Yearly', durationDays: 365, price: 57999, description: 'Annual premium access.', isActive: true }
    ]);
    return { seeded: true, count: 3 };
}

module.exports = {
    EXPIRING_DAYS,
    listManagedShops,
    nextEndDate,
    seedPackages,
    bucketOf,
    presentShopSub
};

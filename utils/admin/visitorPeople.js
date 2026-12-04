const { fn, col } = require('sequelize');
const BuyerAccount = require('../../models/BuyerAccount');
const VendorAccount = require('../../models/VendorAccount');
const ShopProfile = require('../../models/ShopProfile');
const PageView = require('../../models/PageView');
const { shopOpsOpen, indexByShopId } = require('../shopDisplay');

function norm(value) {
    return String(value || '').trim().toLowerCase();
}

function later(a, b) {
    const left = a ? new Date(a).getTime() : 0;
    const right = b ? new Date(b).getTime() : 0;
    if (!left && !right) return '';
    return new Date(Math.max(left, right)).toISOString();
}

async function lastViewMap() {
    const rows = await PageView.findAll({
        attributes: ['accountKind', 'accountId', [fn('MAX', col('lastPingAt')), 'lastAt']],
        group: ['accountKind', 'accountId'],
        raw: true
    });
    const map = {};
    rows.forEach((row) => {
        map[row.accountKind + ':' + row.accountId] = row.lastAt;
    });
    return map;
}

function viewStamp(map, kind, id) {
    return map[kind + ':' + id] || '';
}

function referrerName(vendorId, vendors) {
    const vendor = vendors[vendorId];
    if (!vendor) return '';
    return vendor.shopName || vendor.ownerName || vendor.referralCode || '';
}

async function listVisitorPeople() {
    const [buyers, vendors, profiles, views] = await Promise.all([
        BuyerAccount.findAll({ order: [['updatedAt', 'DESC']], raw: true }),
        VendorAccount.findAll({ order: [['updatedAt', 'DESC']], raw: true }),
        ShopProfile.findAll({ attributes: ['ShopId', 'shopName', 'isSetupCompleted'], raw: true }),
        lastViewMap()
    ]);
    const byProfile = indexByShopId(profiles);
    const vendorById = {};
    vendors.forEach((row) => { vendorById[row.id] = row; });
    const taken = new Set();
    const rows = [];

    vendors.forEach((vendor) => {
        const profile = byProfile[vendor.shopId];
        if (shopOpsOpen(vendor, profile)) {
            taken.add(norm(vendor.email));
            return;
        }
        const lastActive = later(vendor.lastLoginAt, viewStamp(views, 'visitor', vendor.id)
            || viewStamp(views, 'shopkeeper', vendor.id));
        if (!lastActive && !Number(vendor.loginCount)) return;
        taken.add(norm(vendor.email));
        rows.push({
            id: 'ven-' + vendor.id,
            accountId: String(vendor.id),
            accountKind: 'visitor',
            name: vendor.shopName || vendor.ownerName || 'Visitor',
            email: vendor.email || '',
            status: 'Pending Setup',
            loginCount: Number(vendor.loginCount) || 0,
            lastActive,
            referredBy: '',
            referredByCode: vendor.referralCode || ''
        });
    });

    buyers.forEach((buyer) => {
        if (taken.has(norm(buyer.email))) return;
        const lastActive = later(buyer.lastLoginAt, viewStamp(views, 'customer', buyer.id));
        if (!lastActive && !Number(buyer.loginCount)) return;
        rows.push({
            id: 'buy-' + buyer.id,
            accountId: String(buyer.id),
            accountKind: 'customer',
            name: buyer.name || 'Customer',
            email: buyer.email || '',
            status: 'Customer',
            loginCount: Number(buyer.loginCount) || 0,
            lastActive,
            referredBy: referrerName(buyer.referredByVendorId, vendorById),
            referredByCode: buyer.referredByCode || ''
        });
    });

    rows.sort((a, b) => String(b.lastActive || '').localeCompare(String(a.lastActive || '')));
    return rows;
}

function sinceDays(days) {
    const at = new Date();
    at.setDate(at.getDate() - days);
    return at;
}

function recentVisitorCount(people, days) {
    const start = sinceDays(days).getTime();
    return people.filter((row) => {
        const at = row.lastActive ? new Date(row.lastActive).getTime() : 0;
        return at >= start;
    }).length;
}

module.exports = { listVisitorPeople, recentVisitorCount, sinceDays };

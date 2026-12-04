const { Op, fn, col } = require('sequelize');
const BuyerAccount = require('../../models/BuyerAccount');
const VendorAccount = require('../../models/VendorAccount');
const LoginEvent = require('../../models/LoginEvent');
const { ensureVendorReferral } = require('../referralCode');
const { listVisitorPeople, recentVisitorCount } = require('./visitorPeople');

function sinceDays(days) {
    const at = new Date();
    at.setDate(at.getDate() - days);
    return at;
}

async function topReferrers() {
    const grouped = await BuyerAccount.findAll({
        attributes: ['referredByVendorId', [fn('COUNT', col('id')), 'visitors']],
        where: { referredByVendorId: { [Op.ne]: null } },
        group: ['referredByVendorId'],
        raw: true
    });
    const ranked = grouped
        .map((row) => ({
            vendorId: row.referredByVendorId,
            visitors: Number(row.visitors) || 0
        }))
        .filter((row) => row.vendorId && row.visitors > 0)
        .sort((a, b) => b.visitors - a.visitors)
        .slice(0, 8);
    const vendors = await VendorAccount.findAll({
        where: { id: { [Op.in]: ranked.map((row) => row.vendorId) } }
    });
    const byId = {};
    vendors.forEach((row) => { byId[row.id] = row; });
    return Promise.all(ranked.map(async (row) => {
        const vendor = byId[row.vendorId];
        const code = vendor ? await ensureVendorReferral(vendor) : '';
        return {
            vendorId: row.vendorId,
            shopName: vendor ? vendor.shopName : 'Shopkeeper',
            ownerName: vendor ? vendor.ownerName : '',
            referralCode: code,
            visitors: row.visitors,
            status: vendor ? vendor.status : '',
            accountKind: 'shopkeeper'
        };
    }));
}

async function customerFilter() {
    const vendors = await VendorAccount.findAll({ attributes: ['email'], raw: true });
    const emails = vendors.map((row) => String(row.email || '').trim().toLowerCase()).filter(Boolean);
    if (!emails.length) return {};
    return {
        [Op.or]: [
            { email: { [Op.is]: null } },
            { email: '' },
            { email: { [Op.notIn]: emails } }
        ]
    };
}

async function visitorSnapshot() {
    const week = sinceDays(7);
    const month = sinceDays(30);
    const notVendor = await customerFilter();
    const [
        customers,
        shopkeepers,
        customerLogins,
        shopkeeperLogins,
        recentCustomers,
        recentShopkeepers,
        loginsWeek,
        loginsMonth,
        referredCustomers,
        referrers,
        people
    ] = await Promise.all([
        BuyerAccount.count({ where: notVendor }),
        VendorAccount.count(),
        LoginEvent.count({ where: { accountKind: 'customer' } }),
        LoginEvent.count({ where: { accountKind: 'shopkeeper' } }),
        BuyerAccount.count({ where: Object.assign({ lastLoginAt: { [Op.gte]: week } }, notVendor) }),
        VendorAccount.count({ where: { lastLoginAt: { [Op.gte]: week } } }),
        LoginEvent.count({ where: { createdAt: { [Op.gte]: week } } }),
        LoginEvent.count({ where: { createdAt: { [Op.gte]: month } } }),
        BuyerAccount.count({
            where: Object.assign({ referredByVendorId: { [Op.ne]: null } }, notVendor)
        }),
        topReferrers(),
        listVisitorPeople()
    ]);
    return {
        customers,
        shopkeepers,
        customerLogins,
        shopkeeperLogins,
        totalLogins: customerLogins + shopkeeperLogins,
        recentCustomers,
        recentShopkeepers,
        recentVisitors: recentVisitorCount(people, 7),
        loggedInVisitors: people.length,
        loginsWeek,
        loginsMonth,
        referredCustomers,
        referrers,
        people
    };
}

module.exports = { visitorSnapshot };

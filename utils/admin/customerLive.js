const BuyerAccount = require('../../models/BuyerAccount');
const VendorAccount = require('../../models/VendorAccount');
const StoreOrder = require('../../models/StoreOrder');
const ShopProfile = require('../../models/ShopProfile');
const { realPhone } = require('../shopDisplay');

function digits(value) {
    return String(value || '').replace(/\D/g, '');
}

function norm(value) {
    return String(value || '').trim().toLowerCase();
}

function fresh(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return false;
    const now = new Date();
    return date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth();
}

function bucket() {
    return { orders: 0, spent: 0, history: [], name: '', phone: '', createdAt: null, shopId: 0, city: '' };
}

function orderCity(row) {
    const details = row.details && typeof row.details === 'object' ? row.details : {};
    return String(details.city || '').trim();
}

function take(map, key) {
    if (!key) return null;
    map[key] = map[key] || bucket();
    return map[key];
}

function addOrder(slot, row) {
    if (!slot) return;
    slot.orders += 1;
    slot.spent += Number(row.total) || 0;
    if (!slot.name) slot.name = row.customerName || '';
    if (!slot.phone) slot.phone = row.customerPhone || '';
    if (!slot.shopId && Number(row.ShopId)) slot.shopId = Number(row.ShopId);
    if (!slot.city) slot.city = orderCity(row);
    if (!slot.createdAt || new Date(row.createdAt) < new Date(slot.createdAt)) slot.createdAt = row.createdAt;
    if (slot.history.length < 8) {
        slot.history.push({
            number: row.orderNumber,
            total: Number(row.total) || 0,
            createdAt: row.createdAt
        });
    }
}

function indexOrders(orders) {
    const byPhone = {};
    const byName = {};
    const byBuyer = {};
    orders.forEach((row) => {
        addOrder(take(byBuyer, row.buyerId), row);
        const phone = digits(row.customerPhone);
        if (phone) addOrder(take(byPhone, phone), row);
        else addOrder(take(byName, norm(row.customerName)), row);
    });
    return { byPhone, byName, byBuyer };
}

function spendFor(buyerId, phone, name, stats) {
    if (buyerId && stats.byBuyer[buyerId]) return stats.byBuyer[buyerId];
    if (phone && stats.byPhone[phone]) return stats.byPhone[phone];
    if (name && stats.byName[name]) return stats.byName[name];
    return bucket();
}

function shopLabel(shopId, names) {
    return names[shopId] || '';
}

function shape(row, hit, names, vendor) {
    const shopId = Number(row.sourceShopId || hit.shopId) || 0;
    return {
        id: row.id,
        name: row.name,
        phone: realPhone(row.phone || hit.phone),
        address: row.address || '',
        city: row.city || hit.city || '',
        status: row.status || 'Active',
        orders: hit.orders,
        spent: hit.spent,
        history: hit.history,
        createdAt: row.createdAt || hit.createdAt,
        fresh: fresh(row.createdAt || hit.createdAt),
        locked: true,
        source: row.source || 'marketplace',
        sourceShop: shopLabel(shopId, names) || row.sourceShop || '',
        sourceShopId: shopId || null,
        referredBy: vendor ? (vendor.shopName || vendor.ownerName) : (row.referredByCode || ''),
        referredByCode: (vendor && (vendor.referralCode || vendor.shopkeeperId)) || row.referredByCode || '',
        accountKind: 'Customer'
    };
}

function isVendorPerson(row, vendorEmails, vendorNames) {
    const email = norm(row.email);
    if (email && vendorEmails.has(email)) return true;
    const name = norm(row.name);
    return Boolean(name && vendorNames.has(name) && !Number(row.loginCount) && !row.lastLoginAt);
}

async function liveCustomers() {
    const [buyers, orders, vendors, profiles] = await Promise.all([
        BuyerAccount.findAll({ order: [['createdAt', 'DESC']], raw: true }),
        StoreOrder.findAll({
            attributes: ['orderNumber', 'customerName', 'customerPhone', 'total', 'createdAt', 'ShopId', 'buyerId', 'details'],
            order: [['createdAt', 'DESC']],
            raw: true
        }),
        VendorAccount.findAll({
            attributes: ['id', 'email', 'shopId', 'shopName', 'ownerName', 'referralCode', 'shopkeeperId'],
            raw: true
        }),
        ShopProfile.findAll({ attributes: ['ShopId', 'shopName'], raw: true })
    ]);
    const vendorEmails = new Set(vendors.map((v) => norm(v.email)).filter(Boolean));
    const vendorNames = new Set(vendors.flatMap((v) => [norm(v.shopName), norm(v.ownerName)]).filter(Boolean));
    const names = {};
    profiles.forEach((p) => { names[p.ShopId] = p.shopName; });
    vendors.forEach((v) => {
        if (v.shopId) names[v.shopId] = names[v.shopId] || v.shopName;
    });
    const vendorById = {};
    vendors.forEach((v) => { vendorById[v.id] = v; });
    const stats = indexOrders(orders);
    const seenPhone = new Set();
    const seenName = new Set();
    const rows = [];

    buyers.forEach((row) => {
        if (isVendorPerson(row, vendorEmails, vendorNames)) return;
        const phone = digits(row.phone);
        const name = norm(row.name);
        const hit = spendFor(row.id, phone, name, stats);
        const shopId = Number(row.sourceShopId || hit.shopId) || 0;
        const isBuyer = hit.orders > 0 || Number(row.loginCount) > 0 || row.lastLoginAt
            || shopId || row.referredByVendorId;
        if (!isBuyer) return;
        if (phone) seenPhone.add(phone);
        if (name) seenName.add(name);
        const prefs = row.preferences && typeof row.preferences === 'object' ? row.preferences : {};
        rows.push(shape({
            id: 'buy-' + row.id,
            name: row.name,
            phone: row.phone || hit.phone || '',
            address: row.email || '',
            city: prefs.city || hit.city || '',
            status: 'Active',
            createdAt: row.createdAt,
            source: shopId ? 'shop' : (hit.orders ? 'order' : 'login'),
            sourceShopId: shopId,
            referredByCode: row.referredByCode || ''
        }, hit, names, vendorById[row.referredByVendorId]));
    });

    Object.values(stats.byPhone).concat(Object.values(stats.byName)).forEach((hit) => {
        const phone = digits(hit.phone);
        const name = norm(hit.name);
        if (phone && seenPhone.has(phone)) return;
        if (!phone && name && seenName.has(name)) return;
        if (vendorNames.has(name) && !phone) return;
        if (phone) seenPhone.add(phone);
        if (name) seenName.add(name);
        rows.push(shape({
            id: 'ord-' + (phone || name || hit.name),
            name: hit.name || 'Customer',
            phone: hit.phone || '',
            address: '',
            city: hit.city || '',
            status: 'Active',
            createdAt: hit.createdAt,
            source: 'order',
            sourceShopId: hit.shopId
        }, hit, names, null));
    });

    rows.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
    return rows;
}

module.exports = { liveCustomers, shape, bucket, fresh };

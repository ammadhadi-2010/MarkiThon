const VendorAccount = require('../models/VendorAccount');
const Product = require('../models/Product');
const StoreOrder = require('../models/StoreOrder');
const RetailBill = require('../models/RetailBill');
const WholesaleOrder = require('../models/WholesaleOrder');
const Staff = require('../models/Staff');
const { buildLiveShop, updateLiveShop } = require('./admin/shopProfile');
const { hashPassword } = require('./authCrypto');
const { nextShopkeeperId } = require('./vendorProfile');
const ShopProfile = require('../models/ShopProfile');
const ShopSubscription = require('../models/ShopSubscription');
const { Op } = require('sequelize');
const { realPhone, assignedPackage, shopAccountKind, shopOpsOpen, indexByShopId } = require('./shopDisplay');

function mapStatus(vendorStatus) {
    if (vendorStatus === 'Active') return 'Active';
    if (vendorStatus === 'Suspended') return 'Suspended';
    return 'Pending';
}

function vendorStatusFromShop(status) {
    if (status === 'Active') return 'Active';
    if (status === 'Suspended') return 'Suspended';
    return 'Pending Admin Approval';
}

function vendorProfile(row) {
    return {
        storeName: row.shopName,
        ownerName: row.ownerName,
        cnic: '',
        shopSku: '',
        phone: realPhone(row.phone),
        whatsapp: realPhone(row.phone),
        email: row.email || '',
        address: row.address || '',
        marketName: '',
        shopNumber: '',
        location: '',
        landmark: '',
        map: '',
        shopType: '',
        businessType: '',
        latitude: null,
        longitude: null,
        website: '',
        imageUrl: row.imageUrl || '',
        coverBanner: '',
        setup: 'Incomplete',
        approved: row.status === 'Active',
        shopkeeperId: row.shopkeeperId || '',
        vendorStatus: row.status || '',
        productTypes: [],
        subscription: null
    };
}

function vendorToShop(vendor, profile, subscription) {
    const row = vendor.toJSON ? vendor.toJSON() : vendor;
    const pack = assignedPackage(subscription, row, profile);
    const kind = shopAccountKind(row, profile);
    return {
        id: row.id,
        shopId: row.shopId || 0,
        name: row.shopName,
        owner: row.ownerName,
        phone: realPhone((profile && profile.phoneNumber) || row.phone),
        package: pack.package,
        months: pack.months,
        status: mapStatus(row.status),
        email: row.email || '',
        shopkeeperId: row.shopkeeperId || '',
        imageUrl: row.imageUrl || '',
        accountKind: kind,
        isSetupCompleted: Boolean(profile && profile.isSetupCompleted),
        opsUnlocked: shopOpsOpen(row, profile),
        profile: vendorProfile(row)
    };
}

function cleanShop(body) {
    const name = String((body && body.name) || '').trim();
    const owner = String((body && body.owner) || '').trim();
    const phone = String((body && body.phone) || '').trim();
    const pack = ['Basic', 'Business', 'Premium', 'Standard'].includes(body && body.package)
        ? (body.package === 'Standard' ? 'Basic' : body.package) : 'Basic';
    const months = Math.min(24, Math.max(1, Number(body && body.months) || 3));
    const status = ['Active', 'Pending', 'Suspended'].includes(body && body.status)
        ? body.status : 'Active';
    if (name.length < 2 || owner.length < 2 || phone.length < 7) return null;
    return { name, owner, phone, package: pack, months, status };
}

async function listManagedShops() {
    const [vendors, live] = await Promise.all([
        VendorAccount.findAll({ order: [['createdAt', 'DESC']] }),
        buildLiveShop()
    ]);
    const ids = vendors.map((v) => Number(v.shopId) || 0).filter(Boolean);
    const extras = ids.length ? await Promise.all([
        ShopProfile.findAll({ where: { ShopId: { [Op.in]: ids } } }),
        ShopSubscription.findAll({ where: { ShopId: { [Op.in]: ids } } })
    ]) : [[], []];
    const byP = indexByShopId(extras[0]);
    const byS = indexByShopId(extras[1]);
    const rows = vendors
        .map((v) => vendorToShop(v, byP[v.shopId], byS[v.shopId]))
        .filter((row) => row.opsUnlocked);
    if (!live || !live.opsUnlocked) return rows;
    const match = rows.find((row) => row.id === live.id || (live.shopId && row.shopId === live.shopId)
        || row.name === live.name);
    if (!match) return [{ ...live, id: live.id || 'live-shop' }, ...rows];
    return rows.map((row) => (row.id === match.id
        ? { ...live, id: row.id, email: row.email || live.email, shopkeeperId: row.shopkeeperId || live.shopkeeperId, imageUrl: live.imageUrl || row.imageUrl }
        : row));
}

async function createManagedShop(body) {
    const next = cleanShop(body);
    if (!next) return null;
    const email = String((body && body.email) || '').trim().toLowerCase()
        || ('shop' + Date.now() + '@markithon.local');
    const existing = await VendorAccount.findOne({ where: { email } });
    if (existing) return null;
    const vendor = await VendorAccount.create({
        shopkeeperId: await nextShopkeeperId(),
        shopName: next.name,
        ownerName: next.owner,
        email,
        phone: next.phone,
        address: String((body && body.address) || 'Address pending').trim() || 'Address pending',
        password: await hashPassword(String((body && body.password) || 'ChangeMe@123')),
        status: vendorStatusFromShop(next.status)
    });
    return vendorToShop(vendor);
}

async function updateManagedShop(id, body) {
    const patch = body || {};
    if (id === 'live-shop') return updateLiveShop(patch);
    const vendor = await VendorAccount.findByPk(id);
    if (!vendor) return null;

    if (['Active', 'Pending', 'Suspended'].includes(patch.status)) {
        await vendor.update({ status: vendorStatusFromShop(patch.status) });
    }
    if (patch.name || patch.owner || patch.phone) {
        const next = cleanShop({
            name: patch.name || vendor.shopName,
            owner: patch.owner || vendor.ownerName,
            phone: patch.phone || vendor.phone,
            package: patch.package || 'Basic',
            months: patch.months || 3,
            status: mapStatus(vendor.status)
        });
        if (next) {
            await vendor.update({
                shopName: next.name,
                ownerName: next.owner,
                phone: next.phone
            });
        }
    }

    const live = await buildLiveShop(vendor.id);
    const isLive = live && (live.name === vendor.shopName || live.id === vendor.id);
    if (isLive && (patch.status || patch.package || patch.selectedPackage || patch.billingCycle)) {
        await updateLiveShop(patch, vendor.id);
    }

    const found = await findManagedShop(vendor.id);
    return found ? found.shop : vendorToShop(await vendor.reload());
}

async function findManagedShop(id) {
    if (id === 'live-shop') {
        const live = await buildLiveShop();
        if (!live) return null;
        return { shop: live, metrics: await shopMetrics(live.shopId) };
    }
    const vendor = await VendorAccount.findByPk(id);
    if (!vendor) return null;
    const shop = await buildLiveShop(vendor.id);
    if (!shop) {
        const sid = Number(vendor.shopId) || 0;
        const extra = sid ? await Promise.all([
            ShopProfile.findOne({ where: { ShopId: sid } }),
            ShopSubscription.findOne({ where: { ShopId: sid } })
        ]) : [null, null];
        return { shop: vendorToShop(vendor, extra[0], extra[1]), metrics: await shopMetrics(vendor.shopId) };
    }
    return { shop, metrics: await shopMetrics(shop.shopId || vendor.shopId) };
}

async function shopMetrics(shopId) {
    const metrics = {
        tracked: false,
        products: 0,
        orders: 0,
        sales: 0,
        retailBills: 0,
        wholesaleOrders: 0,
        staff: 0,
        lowStock: 0
    };
    const id = Number(shopId);
    if (!id) return metrics;
    const where = { ShopId: id };
    const [products, storeOrders, storeSales, retail, wholesale, retailSales, wholesaleSales, staff, catalog] = await Promise.all([
        Product.count({ where }),
        StoreOrder.count({ where }),
        StoreOrder.sum('total', { where }),
        RetailBill.count({ where }),
        WholesaleOrder.count({ where }),
        RetailBill.sum('grandTotal', { where }),
        WholesaleOrder.sum('grandTotal', { where }),
        Staff.count({ where }),
        Product.findAll({ where, attributes: ['stockMeters', 'minWholesaleQty'], raw: true })
    ]);
    metrics.tracked = true;
    metrics.products = products;
    metrics.orders = storeOrders;
    metrics.retailBills = retail;
    metrics.wholesaleOrders = wholesale;
    metrics.staff = staff;
    metrics.sales = Number(storeSales || 0) + Number(retailSales || 0) + Number(wholesaleSales || 0);
    metrics.lowStock = catalog.filter((row) => Number(row.stockMeters || 0) <= Math.max(Number(row.minWholesaleQty || 0), 1)).length;
    return metrics;
}

module.exports = { listManagedShops, createManagedShop, updateManagedShop, findManagedShop };

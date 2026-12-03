const { Op } = require('sequelize');
const Setting = require('../../models/Setting');
const Product = require('../../models/Product');
const StoreOrder = require('../../models/StoreOrder');
const RetailBill = require('../../models/RetailBill');
const RetailBillItem = require('../../models/RetailBillItem');
const WholesaleOrder = require('../../models/WholesaleOrder');
const ShopDigitalSetup = require('../../models/ShopDigitalSetup');
const { toNum } = require('../../utils/profit');
const { activeShopId } = require('../../utils/shopScope');
const { packOrder } = require('../../utils/storeOrderDetails');
const { loadSoldLines } = require('../../utils/salesLines');
const { grainRange, weekdayLabel, startOfDay, endOfDay, shopSlug, localIso, fillLocalDays } = require('./range');

function growth(current, previous) {
    if (!previous) return current ? 100 : 0;
    return Number((((current - previous) / Math.abs(previous)) * 100).toFixed(1));
}

async function shopTotals(shopId, from, to) {
    const where = { ShopId: shopId, createdAt: { [Op.between]: [from, to] } };
    const [ws, rt, st, wsC, rtC, stC] = await Promise.all([
        WholesaleOrder.sum('grandTotal', { where }),
        RetailBill.sum('grandTotal', { where }),
        StoreOrder.sum('total', { where }),
        WholesaleOrder.count({ where }),
        RetailBill.count({ where }),
        StoreOrder.count({ where })
    ]);
    return {
        sales: toNum(ws) + toNum(rt) + toNum(st),
        orders: wsC + rtC + stC
    };
}

function mapStoreOrder(row) {
    const packed = packOrder(row, StoreOrder.STATUSES, StoreOrder.PAYMENTS);
    const first = packed.items[0] || {};
    return {
        id: packed.id,
        kind: 'store',
        title: first.title || packed.customerName || 'Order',
        orderNumber: packed.orderNumber,
        createdAt: packed.createdAt,
        status: packed.status,
        imageurl: first.image || ''
    };
}

async function recentOrders(shopId) {
    const store = await StoreOrder.findAll({
        where: { ShopId: shopId },
        order: [['createdAt', 'DESC']],
        limit: 3
    });
    if (store.length) return store.map(mapStoreOrder);
    const bills = await RetailBill.findAll({
        where: { ShopId: shopId },
        include: [{ model: RetailBillItem, as: 'items', include: [Product] }],
        order: [['createdAt', 'DESC']],
        limit: 3
    });
    return bills.map((bill) => {
        const item = (bill.items || [])[0] || {};
        const product = item.Product || {};
        return {
            id: bill.id,
            kind: 'retail',
            title: product.title || bill.customerName || 'Retail bill',
            orderNumber: bill.billNumber,
            createdAt: bill.createdAt,
            status: 'Confirmed',
            imageurl: product.imageUrl || ''
        };
    });
}

function labeledPoints(from, to, lines, grain) {
    const totals = {};
    (lines || []).forEach((line) => {
        const key = localIso(line.date);
        totals[key] = (totals[key] || 0) + (Number(line.total) || 0);
    });
    const useDay = grain === 'month';
    return fillLocalDays(from, to, totals).map((p) => {
        const date = new Date(p.label + 'T00:00:00');
        return {
            label: useDay ? String(date.getDate()) : weekdayLabel(date),
            date: p.label,
            total: p.total
        };
    });
}

exports.home = async (req, res) => {
    try {
        const shopId = await activeShopId();
        const grain = ['today', 'week', 'month'].includes(req.query.grain) ? req.query.grain : 'today';
        const range = grainRange(grain);
        const todayFrom = startOfDay(new Date());
        const todayTo = endOfDay(new Date());
        const yFrom = startOfDay(new Date(todayFrom.getTime() - 86400000));
        const yTo = endOfDay(yFrom);
        const [setting, products, today, yesterday, allOrders, digital, lines] = await Promise.all([
            Setting.findOne({ where: { ShopId: shopId } }),
            Product.findAll({ where: { ShopId: shopId } }),
            shopTotals(shopId, todayFrom, todayTo),
            shopTotals(shopId, yFrom, yTo),
            shopTotals(shopId, new Date(0), todayTo),
            ShopDigitalSetup.findOne({ where: { ShopId: shopId } }),
            loadSoldLines(range.from, range.to, shopId)
        ]);
        const shopName = (setting && setting.shopName) || 'Ammad Hadi Stor';
        const lowStock = products.filter((p) => toNum(p.stockMeters) <= Math.max(toNum(p.minWholesaleQty), 1)).length;
        const top = {};
        lines.forEach((line) => {
            const id = line.productId || line.title;
            if (!top[id]) top[id] = { title: line.title, imageurl: line.imageUrl || '', qty: 0 };
            top[id].qty += line.qty;
            if (!top[id].imageurl && line.imageUrl) top[id].imageurl = line.imageUrl;
        });
        const topSelling = Object.values(top).sort((a, b) => b.qty - a.qty).slice(0, 3);
        const points = labeledPoints(range.from, range.to, lines, grain);
        const todayKey = localIso(todayFrom);
        res.status(200).json({
            shopName,
            storeUrl: '/' + shopSlug(shopName),
            storeOnline: Boolean(digital && digital.isApproved),
            todaySales: today.sales,
            salesGrowth: growth(today.sales, yesterday.sales),
            totalOrders: allOrders.orders,
            ordersGrowth: growth(today.orders, yesterday.orders),
            totalProducts: products.length,
            lowStock,
            grain,
            highlightDate: todayKey,
            points,
            recentOrders: await recentOrders(shopId),
            topSelling
        });
    } catch (error) {
        res.status(500).json({ message: 'Error fetching dashboard.', error: error.message });
    }
};

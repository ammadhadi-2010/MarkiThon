const { platformSnapshot } = require('../../../utils/platformRead');
const { visitorSnapshot } = require('../../../utils/admin/visitorStats');
const { listApplications, decideApplication } = require('../../../utils/platformQueue');
const { listVendors } = require('../../../utils/admin/vendors');
const { buildLiveShop } = require('../../../utils/admin/shopProfile');
const { readPlans } = require('../../../utils/subscriptionPlans');

exports.overview = async (req, res) => {
    try {
        const stats = await platformSnapshot();
        const visitors = await visitorSnapshot().catch(() => null);
        const applications = await listApplications();
        const pending = applications.filter((row) => row.status === 'pending');
        const activity = stats.orderRows.slice(0, 4).map((row) => ({
            title: 'Order placed',
            text: row.number + ' Â· ' + row.customer,
            time: row.date
        }));
        res.status(200).json({
            readOnly: false,
            stats: {
                shops: stats.shops,
                freshShops: stats.freshShops,
                active: stats.active,
                pending: stats.pending,
                products: stats.products,
                orders: stats.orders,
                customers: stats.customers,
                todaySales: stats.todaySales,
                freshProducts: stats.freshProducts,
                ordersToday: stats.ordersToday,
                ordersYesterday: stats.ordersYesterday,
                freshCustomers: stats.freshCustomers,
                yesterdaySales: stats.series.length > 1 ? stats.series[stats.series.length - 2].current : 0
            },
            series: stats.series,
            categories: stats.categories,
            shops: stats.shopRows,
            orders: stats.orderRows,
            products: stats.productRows,
            customers: stats.customerRows,
            visitors: visitors || {
                customers: stats.customers,
                shopkeepers: stats.shops,
                customerLogins: 0,
                shopkeeperLogins: 0,
                totalLogins: 0,
                recentCustomers: 0,
                recentShopkeepers: 0,
                recentVisitors: 0,
                loginsWeek: 0,
                loginsMonth: 0,
                referredCustomers: 0,
                referrers: []
            },
            applications: pending,
            activity,
            health: [
                { name: 'Server Status', state: 'Online' },
                { name: 'Database', state: 'Connected' },
                { name: 'Website', state: 'Online' }
            ]
        });
    } catch (error) {
        console.error('[platform] overview failed:', error.message);
        res.status(200).json({
            readOnly: true,
            stats: {
                shops: 0, freshShops: 0, active: 0, pending: 0, products: 0,
                orders: 0, customers: 0, todaySales: 0, freshProducts: 0,
                ordersToday: 0, ordersYesterday: 0, freshCustomers: 0, yesterdaySales: 0
            },
            series: [],
            categories: [],
            shops: [],
            orders: [],
            products: [],
            customers: [],
            visitors: {
                customers: 0, shopkeepers: 0, customerLogins: 0, shopkeeperLogins: 0,
                totalLogins: 0, recentCustomers: 0, recentShopkeepers: 0, recentVisitors: 0,
                loginsWeek: 0, loginsMonth: 0, referredCustomers: 0, referrers: []
            },
            applications: [],
            activity: [],
            health: [
                { name: 'Server Status', state: 'Online' },
                { name: 'Database', state: 'Offline' },
                { name: 'Website', state: 'Online' }
            ],
            message: 'PostgreSQL is not connected. Dashboard counts will fill when the database is available.'
        });
    }
};

exports.reports = async (req, res) => {
    try {
        const stats = await platformSnapshot();
        const live = await buildLiveShop();
        const plans = readPlans().plans;
        res.status(200).json({
            series: stats.series,
            categories: stats.categories,
            totals: {
                shops: stats.shops,
                products: stats.products,
                orders: stats.orders,
                customers: stats.customers,
                todaySales: stats.todaySales
            },
            liveShop: live ? {
                name: live.name,
                package: live.package,
                status: live.status,
                cnic: live.profile.cnic,
                shopSku: live.profile.shopSku
            } : null,
            plans: plans.map((p) => ({ id: p.id, monthlyPrice: p.monthlyPrice, yearlyPrice: p.yearlyPrice })),
            vendors: (await listVendors()).length
        });
    } catch (error) {
        res.status(500).json({ message: 'Could not load admin reports.' });
    }
};

exports.decide = async (req, res) => {
    try {
        const status = String((req.body && req.body.status) || '');
        if (status !== 'approved' && status !== 'rejected') {
            return res.status(400).json({ message: 'Choose approve or reject.' });
        }
        const row = await decideApplication(req.params.id, status);
        if (!row) return res.status(404).json({ message: 'Application not found.' });
        res.status(200).json({ message: 'Application updated.', application: row });
    } catch (error) {
        res.status(500).json({ message: 'Could not update the application.' });
    }
};

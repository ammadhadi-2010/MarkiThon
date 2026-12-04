const path = require('path');
const express = require('express');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const sequelize = require('./config/database');
require('./models/Product');
require('./models/Sale');
require('./models/Supplier');
require('./models/SupplierLedger');
require('./models/StockHistory');
require('./models/StockVoucher');
require('./models/ReturnVoucher');
require('./models/ReturnVoucherItem');
require('./models/ReturnSetting');
require('./models/WholesaleOrder');
require('./models/WholesaleOrderItem');
require('./models/Wholesaler');
require('./models/WholesalerLedger');
require('./models/RetailCustomer');
require('./models/RetailBill');
require('./models/RetailBillItem');
require('./models/ReportDownload');
require('./models/Ledger');
require('./models/Setting');
require('./models/Expense');
require('./models/ShopProfile');
require('./models/ShopExpense');
require('./models/Staff');
require('./models/ShopSubscription');
require('./models/ShopDigitalSetup');
require('./models/StoreOrder');
require('./models/ProductReview');
require('./models/CatalogTerm');
require('./models/BuyerAccount');
require('./models/VendorAccount');
require('./models/LoginEvent');
require('./models/PlatformCategoryStore');
require('./models/PlatformPolicy');
require('./models/PolicyVersionHistory');
require('./models/PolicyConsentLog');
require('./models/SupportTicket');
require('./models/BroadcastGroup');
require('./models/BroadcastGroupMember');
require('./models/BroadcastLog');
require('./models/broadcastRelations');
require('./models/ExploreCategory');
require('./models/SubscriptionPackage');
require('./models/SubscriptionHistory');
require('./models/subscriptionRelations');
require('./models/subscription/SubscriptionPlan');

const productRoutes = require('./routes/inventory/productRoutes');
const saleRoutes = require('./routes/billing/saleRoutes');
const ledgerRoutes = require('./routes/ledgerRoutes');
const supplierRoutes = require('./routes/supplierRoutes');
const wholesaleRoutes = require('./routes/wholesale/wholesaleRoutes');
const wholesalerRoutes = require('./routes/wholesalerRoutes');
const retailRoutes = require('./routes/billing/retailRoutes');
const stockRoutes = require('./routes/stock/stockRoutes');
const returnRoutes = require('./routes/returns/returnRoutes');
const reportRoutes = require('./routes/reports');
const salesReportRoutes = require('./routes/reports/sales');
const settingRoutes = require('./routes/settingRoutes');
const expenseRoutes = require('./routes/expenseRoutes');
const storeRoutes = require('./routes/storeRoutes');
const onlineStoreApiRoutes = require('./routes/onlineStoreApiRoutes');
const billRoutes = require('./routes/billing/billRoutes');
const onboardingRoutes = require('./routes/onboardingRoutes');
const profileRoutes = require('./routes/profileRoutes');
const catalogRoutes = require('./routes/catalogRoutes');
const publicStoreRoutes = require('./routes/publicStoreRoutes');
const buyerRoutes = require('./routes/buyerRoutes');
const roleAuthRoutes = require('./routes/roleAuthRoutes');
const vendorRoutes = require('./routes/vendorRoutes');
const platformRoutes = require('./routes/admin/platform');
const adminRoutes = require('./routes/admin');
const policyRoutes = require('./routes/policyRoutes');
const subscriptionRoutes = require('./routes/subscriptionRoutes');
const adminSubscriptionRoutes = require('./routes/adminSubscriptionRoutes');
const supportRoutes = require('./routes/supportRoutes');
const { listVouchers, getVoucher } = require('./controllers/stock/voucherList');
const { markDbReady, markDbDown } = require('./config/dbState');
const { publicRouter: explorePublicRoutes, adminRouter: exploreAdminRoutes } = require('./routes/exploreCategoryRoutes');
const { FRONTEND_URL, API_URL } = require('./config/cloudEnv');
const { applySecurity } = require('./middleware/securityMiddleware');
const { mailHealth, logMailConfig, verifyTransport } = require('./services/emailService');
const app = express();
const PORT = Number(process.env.PORT) || 5000;

applySecurity(app);
app.get('/api/health', (req, res) => {
    const mail = mailHealth();
    res.status(200).json({
        ok: true,
        engine: 'postgres',
        db: require('./config/dbState').isDbReady(),
        frontend: FRONTEND_URL,
        api: API_URL,
        mail: {
            configured: mail.configured,
            service: mail.service,
            host: mail.host,
            port: mail.port,
            secure: mail.secure,
            fromSet: mail.fromSet,
            publicUrl: mail.publicUrl,
            reason: mail.configured ? 'ready' : mail.reason
        }
    });
});
app.use(express.static('public', { index: false }));
app.use('/api/products', stockRoutes);
app.use('/api/stock', stockRoutes);
app.use('/api/products', productRoutes);
app.get('/api/stock-receipts', listVouchers);
app.get('/api/stock-receipts/:id', getVoucher);
app.use('/api/sales', saleRoutes);
app.use('/api/ledger', ledgerRoutes);
app.use('/api/suppliers', supplierRoutes);
app.use('/api/wholesale', wholesaleRoutes);
app.use('/api/wholesalers', wholesalerRoutes);
app.use('/api/retail', retailRoutes);
app.use('/api/returns', returnRoutes);
app.use('/api/reports/sales', salesReportRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/settings', settingRoutes);
app.use('/api/expenses', expenseRoutes);
app.use('/api/store', storeRoutes);
app.use('/api/online-store', onlineStoreApiRoutes);
app.use('/api/bills', billRoutes);
app.use('/api/onboarding', onboardingRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/catalog', catalogRoutes);
app.use('/api/categories', require('./routes/categoryRoutes'));
app.use('/api/subcategories', require('./routes/subcategoryRoutes'));
app.use('/api/buyers', buyerRoutes);
app.use('/api/auth', roleAuthRoutes);
app.use('/api/vendor', vendorRoutes);
app.use('/api/platform', platformRoutes);
app.use('/api/explore-categories', explorePublicRoutes);
app.use('/api/admin/explore-categories', exploreAdminRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/policies', policyRoutes);
app.use('/api/subscription', subscriptionRoutes);
app.use('/api/admin/subscriptions', adminSubscriptionRoutes);
app.use('/api/support', supportRoutes);
app.use('/api/activity', require('./routes/activityRoutes'));
app.use(publicStoreRoutes);

async function connectDatabase() {
    let attempt = 0;
    while (true) {
        try {
            await sequelize.authenticate();
            require('./models/PageView');
            try {
                const { ensureReturnHistoryType } = require('./utils/ensureReturnHistoryType');
                await ensureReturnHistoryType(sequelize);
                const { ensureBreakageHistoryType } = require('./utils/ensureBreakageHistoryType');
                await ensureBreakageHistoryType(sequelize);
            } catch (enumError) {
                console.warn('[db] Stock history type skipped:', enumError.message);
            }
            await sequelize.sync({ alter: true });
            try {
                const { purgeDemoMarketplace } = require('./utils/purgeDemoMarketplace');
                const purged = await purgeDemoMarketplace();
                if (purged.ordersRemoved || purged.customersRemoved) {
                    console.log('[db] Removed demo marketplace rows:', purged);
                }
            } catch (purgeError) {
                console.warn('[db] Demo marketplace cleanup skipped:', purgeError.message);
            }
            try {
                const { initCategoryStore } = require('./utils/admin/categoryStore');
                await initCategoryStore();
                const { seedCrockeryCatalog } = require('./utils/crockerySeeder');
                await seedCrockeryCatalog();
            } catch (catError) {
                console.warn('[categories] Store init skipped:', catError.message);
            }
            try {
                const { seedPlatformPolicies } = require('./utils/policySeeder');
                await seedPlatformPolicies();
            } catch (policyError) {
                console.warn('[policies] Seed skipped:', policyError.message);
            }
            try {
                const { seedSupportTickets } = require('./utils/ticketSeeder');
                await seedSupportTickets();
            } catch (ticketError) {
                console.warn('[tickets] Seed skipped:', ticketError.message);
            }
            try {
                const { seedExploreCategories } = require('./utils/exploreCategorySeeder');
                await seedExploreCategories();
            } catch (exploreError) {
                console.warn('[explore] Seed skipped:', exploreError.message);
            }
            try {
                const { seedPackages } = require('./utils/adminSubscription');
                await seedPackages();
                const { seedPlans } = require('./utils/subscriptionPlans');
                await seedPlans();
            } catch (packError) {
                console.warn('[subscriptions] Seed skipped:', packError.message);
            }
            markDbReady();
            console.log('PostgreSQL connection and models synced');
            console.log('[db] Ready:', {
                host: process.env.DB_HOST || process.env.PGHOST,
                port: process.env.DB_PORT || process.env.PGPORT || 5432,
                database: process.env.DB_NAME || process.env.PGDATABASE,
                user: process.env.DB_USER || process.env.PGUSER
            });
            return;
        } catch (error) {
            markDbDown();
            attempt += 1;
            console.error('Database connection error:', error.message);
            const wait = Math.min(1000 * attempt, 8000);
            await new Promise((resolve) => setTimeout(resolve, wait));
        }
    }
}

function startServer() {
    return new Promise((resolve, reject) => {
        const server = app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
            console.log('Frontend URL:', FRONTEND_URL);
            console.log('API URL:', API_URL);
            logMailConfig();
            verifyTransport().catch((error) => {
                console.error('[email] SMTP verify error:', error && error.message);
            });
            connectDatabase()
                .then(() => resolve(PORT))
                .catch(reject);
        });
        server.on('error', reject);
    });
}

if (require.main === module) {
    startServer().catch((error) => {
        console.error('Server startup error:', error);
    });
}
module.exports = { app, startServer, connectDatabase };

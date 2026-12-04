const VendorAccount = require('../models/VendorAccount');
const BuyerAccount = require('../models/BuyerAccount');
const { matchPassword, cleanEmail, validEmail } = require('../utils/authCrypto');
const { signAuth, setAuthCookie } = require('../utils/authToken');
const { publicAdmin, verifyAdmin, findAdminByEmail, ensureOfficialAdmin } = require('../utils/admin/authStore');
const { publicVendor, ensureOfficialShopkeeper } = require('../utils/vendorProfile');
const { isPlatformAdminEmail } = require('../utils/platformEmails');
const { ensureVendorShopBound } = require('../utils/vendorShopBind');
const { isDbReady, isConnectionError } = require('../config/dbState');

function publicCustomer(row) {
    const buyer = row.toJSON ? row.toJSON() : row;
    return {
        id: buyer.id,
        role: 'customer',
        name: buyer.name,
        email: buyer.email || '',
        phone: buyer.phone || ''
    };
}

async function unifiedLogin(req, res) {
    try {
        await ensureOfficialAdmin();
        if (isDbReady()) {
            try {
                await ensureOfficialShopkeeper();
            } catch (error) {
                console.warn('[auth] shopkeeper bind skipped:', error.message);
            }
        }
        const email = cleanEmail(req.body.email);
        const password = String(req.body.password || '');
        if (!validEmail(email) || !password) {
            return res.status(400).json({ message: 'Enter email and password.' });
        }

        const adminAccount = await findAdminByEmail(email);
        if (adminAccount || isPlatformAdminEmail(email)) {
            const admin = await verifyAdmin(email, password);
            if (!admin) return res.status(401).json({ message: 'Invalid email or password.' });
            const token = signAuth({ sub: admin.id, role: 'admin', email: admin.email }, '30d');
            setAuthCookie(res, token);
            return res.status(200).json({
                token,
                role: 'admin',
                redirect: '/admin',
                user: publicAdmin(admin),
                message: 'Signed in as Super Admin.'
            });
        }

        if (isDbReady()) {
            const vendor = await VendorAccount.findOne({ where: { email } });
            if (vendor) {
                const ok = await matchPassword(password, vendor.password);
                if (!ok) return res.status(401).json({ message: 'Invalid email or password.' });
                if (vendor.status !== 'Active') {
                    return res.status(403).json({
                        message: 'Your account is Pending Admin Approval. You can sign in after an admin approves it.',
                        user: publicVendor(vendor),
                        role: 'shopkeeper'
                    });
                }
                const shopId = await ensureVendorShopBound(vendor);
                const token = signAuth({
                    sub: vendor.id,
                    role: 'vendor',
                    status: vendor.status,
                    shopId
                }, '30d');
                setAuthCookie(res, token);
                return res.status(200).json({
                    token,
                    role: 'shopkeeper',
                    redirect: '/dashboard',
                    user: publicVendor(vendor),
                    shopId,
                    message: 'Signed in as shopkeeper.'
                });
            }
        }

        if (!isDbReady()) {
            return res.status(503).json({
                message: 'Database is unavailable. Super Admin can still sign in with an admin account.'
            });
        }

        const buyer = await BuyerAccount.findOne({ where: { email } });
        if (buyer && buyer.role === 'buyer' && buyer.password) {
            if (buyer.authProvider === 'google') {
                return res.status(400).json({ message: 'Use Continue with Google for this account.' });
            }
            const ok = await matchPassword(password, buyer.password);
            if (!ok) return res.status(401).json({ message: 'Invalid email or password.' });
            const token = signAuth({ sub: buyer.id, role: 'customer', provider: buyer.authProvider }, '30d');
            setAuthCookie(res, token);
            return res.status(200).json({
                token,
                role: 'customer',
                redirect: '/',
                user: publicCustomer(buyer),
                message: 'Signed in as customer.'
            });
        }

        return res.status(401).json({ message: 'Invalid email or password.' });
    } catch (error) {
        console.error('[auth] unified login failed:', error.message);
        if (isConnectionError(error) || !isDbReady()) {
            return res.status(503).json({
                message: 'Database is unavailable. Super Admin can still sign in with an admin account.'
            });
        }
        return res.status(500).json({ message: 'Could not sign in.' });
    }
}

module.exports = { unifiedLogin };

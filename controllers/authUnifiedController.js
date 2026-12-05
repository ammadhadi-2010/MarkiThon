const VendorAccount = require('../models/VendorAccount');
const BuyerAccount = require('../models/BuyerAccount');
const { cleanEmail, validEmail } = require('../utils/authCrypto');
const { signAuth, setAuthCookie } = require('../utils/authToken');
const { publicAdmin, verifyAdmin, findAdminByEmail, ensureOfficialAdmin } = require('../utils/admin/authStore');
const { ensureOfficialShopkeeper } = require('../utils/vendorProfile');
const { issueVendorSession } = require('../utils/vendorSession');
const { recordAccountLogin } = require('../utils/recordLogin');
const { isPlatformAdminEmail } = require('../utils/platformEmails');
const { isDbReady, isConnectionError } = require('../config/dbState');
const { emailPasswordResult, GOOGLE_ONLY_MESSAGE } = require('../utils/emailPasswordGate');

function publicCustomer(row) {
    const buyer = row.toJSON ? row.toJSON() : row;
    return {
        id: buyer.id,
        role: 'customer',
        accountKind: 'customer',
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

        if (!isDbReady()) {
            return res.status(503).json({
                message: 'Database is unavailable. Super Admin can still sign in with an admin account.'
            });
        }

        const vendor = await VendorAccount.findOne({ where: { email } });
        const vendorResult = await emailPasswordResult(vendor, password);
        if (vendorResult === 'ok') {
            return issueVendorSession(res, vendor, { source: 'email' });
        }
        if (vendorResult === 'bad') {
            return res.status(401).json({ message: 'Invalid email or password.' });
        }

        const buyer = await BuyerAccount.findOne({ where: { email } });
        if (buyer && buyer.role === 'buyer') {
            const buyerResult = await emailPasswordResult(buyer, password);
            if (buyerResult === 'ok') {
                await recordAccountLogin(buyer, 'customer', 'email', req);
                const token = signAuth({
                    sub: buyer.id,
                    role: 'customer',
                    provider: buyer.authProvider
                }, '30d');
                setAuthCookie(res, token);
                return res.status(200).json({
                    token,
                    role: 'customer',
                    accountKind: 'customer',
                    redirect: '/',
                    user: publicCustomer(buyer),
                    message: 'Signed in as customer.'
                });
            }
            if (buyerResult === 'google-only' || vendorResult === 'google-only') {
                return res.status(400).json({ message: GOOGLE_ONLY_MESSAGE });
            }
            if (buyerResult === 'bad') {
                return res.status(401).json({ message: 'Invalid email or password.' });
            }
        }

        if (vendorResult === 'google-only') {
            return res.status(400).json({ message: GOOGLE_ONLY_MESSAGE });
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

const bcrypt = require('bcryptjs');
const BuyerAccount = require('../models/BuyerAccount');
const { signBuyer, publicBuyer } = require('../utils/buyerToken');
const { signAuth, setAuthCookie } = require('../utils/authToken');
const { verifyAdmin, findAdminByEmail, publicAdmin, ensureOfficialAdmin } = require('../utils/admin/authStore');
const { isDbReady, isConnectionError } = require('../config/dbState');
const { resolveAccountName } = require('../utils/authName');
const { recordAccountLogin } = require('../utils/recordLogin');

function cleanEmail(value) {
    return String(value || '').trim().toLowerCase();
}

function cleanPhone(value) {
    return String(value || '').replace(/[^\d+]/g, '');
}

function validEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function validPhone(phone) {
    return /^\+?\d{10,15}$/.test(phone);
}

async function sendBuyer(res, buyer, status, req) {
    await recordAccountLogin(buyer, 'customer', 'email', req);
    res.status(status || 200).json({
        token: signBuyer(buyer),
        role: 'customer',
        accountKind: 'customer',
        buyer: publicBuyer(buyer)
    });
}

async function register(req, res) {
    try {
        const channel = req.body.channel === 'phone' ? 'phone' : 'email';
        const password = String(req.body.password || '');
        const email = cleanEmail(req.body.email);
        const phone = cleanPhone(req.body.phone);
        const name = resolveAccountName(req.body.name, email || phone);
        if (password.length < 6) return res.status(400).json({ message: 'Use a password of at least 6 characters.' });
        if (channel === 'email' && !validEmail(email)) {
            return res.status(400).json({ message: 'Enter a valid email address.' });
        }
        if (channel === 'phone' && !validPhone(phone)) {
            return res.status(400).json({ message: 'Enter a valid phone number.' });
        }
        const existing = channel === 'email'
            ? await BuyerAccount.findOne({ where: { email } })
            : await BuyerAccount.findOne({ where: { phone } });
        if (existing) return res.status(409).json({ message: 'An account already exists for these details.' });
        const buyer = await BuyerAccount.create({
            name,
            email: channel === 'email' ? email : null,
            phone: channel === 'phone' ? phone : null,
            password: await bcrypt.hash(password, 10),
            authProvider: channel,
            role: 'buyer',
            preferences: { notifyOrders: true, wishlist: [], deliveryNote: '' }
        });
        return sendBuyer(res, buyer, 201, req);
    } catch (error) {
        return res.status(500).json({ message: 'Could not create the customer account.' });
    }
}

async function login(req, res) {
    try {
        const channel = req.body.channel === 'phone' ? 'phone' : 'email';
        const password = String(req.body.password || '');
        const email = cleanEmail(req.body.email);
        const phone = cleanPhone(req.body.phone);
        if (channel !== 'phone') {
            await ensureOfficialAdmin();
            if (await findAdminByEmail(email)) {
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
        }
        if (!isDbReady()) {
            return res.status(503).json({
                message: 'Database is unavailable. Super Admin can still sign in with an admin account.'
            });
        }
        const buyer = channel === 'email'
            ? await BuyerAccount.findOne({ where: { email } })
            : await BuyerAccount.findOne({ where: { phone } });
        if (!buyer || buyer.role !== 'buyer') {
            return res.status(404).json({ message: 'No customer account matches these details.' });
        }
        const { emailPasswordResult, GOOGLE_ONLY_MESSAGE } = require('../utils/emailPasswordGate');
        const result = await emailPasswordResult(buyer, password);
        if (result === 'google-only') {
            return res.status(400).json({ message: GOOGLE_ONLY_MESSAGE });
        }
        if (result !== 'ok') return res.status(400).json({ message: 'Incorrect password.' });
        return sendBuyer(res, buyer, 200, req);
    } catch (error) {
        console.error('[auth] buyer login failed:', error.message);
        if (isConnectionError(error) || !isDbReady()) {
            return res.status(503).json({
                message: 'Database is unavailable. Super Admin can still sign in with an admin account.'
            });
        }
        return res.status(500).json({ message: 'Could not sign in.' });
    }
}

async function google(req, res) {
    if (req.body && (req.body.credential || req.body.idToken)) {
        return require('./googleAuthController').googleSignIn(req, res);
    }
    try {
        const email = cleanEmail(req.body.email);
        const name = String(req.body.name || '').trim() || email.split('@')[0];
        if (!validEmail(email)) return res.status(400).json({ message: 'Enter the Google account email.' });
        let buyer = await BuyerAccount.findOne({ where: { email } });
        if (buyer && buyer.authProvider !== 'google') {
            return res.status(409).json({ message: 'This email already uses password sign-in.' });
        }
        if (!buyer) {
            buyer = await BuyerAccount.create({
                name,
                email,
                authProvider: 'google',
                googleSub: email,
                role: 'buyer',
                preferences: { notifyOrders: true, wishlist: [], deliveryNote: '', verified: true }
            });
            return sendBuyer(res, buyer, 201, req);
        }
        if (name && buyer.name !== name) {
            buyer.name = name;
            await buyer.save();
        }
        return sendBuyer(res, buyer, 200, req);
    } catch (error) {
        return res.status(500).json({ message: 'Could not continue with Google.' });
    }
}

module.exports = { register, login, google };

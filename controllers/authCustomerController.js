const crypto = require('crypto');
const BuyerAccount = require('../models/BuyerAccount');
const { hashPassword, cleanEmail, validEmail } = require('../utils/authCrypto');
const { resolveAccountName } = require('../utils/authName');
const { signAuth, setAuthCookie } = require('../utils/authToken');
const { findByEmail } = require('../utils/findByEmail');
const { sendPasswordResetEmail } = require('../services/emailService');
const { logForgotPwd } = require('../utils/forgotPwdLog');
const { recordAccountLogin } = require('../utils/recordLogin');

function publicCustomer(row) {
    const buyer = row.toJSON ? row.toJSON() : row;
    return {
        id: buyer.id,
        role: 'customer',
        accountKind: 'customer',
        name: buyer.name,
        email: buyer.email || '',
        phone: buyer.phone || '',
        authProvider: buyer.authProvider
    };
}

async function sendCustomer(res, buyer, status, req) {
    await recordAccountLogin(buyer, 'customer', 'email', req);
    const token = signAuth({ sub: buyer.id, role: 'customer', provider: buyer.authProvider }, '30d');
    setAuthCookie(res, token);
    res.status(status || 200).json({
        token,
        role: 'customer',
        accountKind: 'customer',
        redirect: '/',
        user: publicCustomer(buyer)
    });
}

async function customerRegister(req, res) {
    try {
        const email = cleanEmail(req.body.email);
        const password = String(req.body.password || '');
        if (!validEmail(email)) return res.status(400).json({ message: 'Enter a valid email address.' });
        const name = resolveAccountName(req.body.name, email);
        if (password.length < 6) return res.status(400).json({ message: 'Use a password of at least 6 characters.' });
        const existing = await findByEmail(BuyerAccount, email);
        if (existing) return res.status(409).json({ message: 'An account already exists for this email.' });
        const buyer = await BuyerAccount.create({
            name,
            email,
            password: await hashPassword(password),
            authProvider: 'email',
            role: 'buyer',
            preferences: { notifyOrders: true, wishlist: [], deliveryNote: '' }
        });
        return sendCustomer(res, buyer, 201, req);
    } catch (error) {
        return res.status(500).json({ message: 'Could not create the customer account.' });
    }
}

async function customerLogin(req, res) {
    try {
        const email = cleanEmail(req.body.email);
        const password = String(req.body.password || '');
        const buyer = await findByEmail(BuyerAccount, email);
        if (!buyer || buyer.role !== 'buyer') {
            return res.status(401).json({ message: 'Invalid email or password.' });
        }
        const { emailPasswordResult, GOOGLE_ONLY_MESSAGE } = require('../utils/emailPasswordGate');
        const result = await emailPasswordResult(buyer, password);
        if (result === 'google-only') {
            return res.status(400).json({ message: GOOGLE_ONLY_MESSAGE });
        }
        if (result !== 'ok') return res.status(401).json({ message: 'Invalid email or password.' });
        return sendCustomer(res, buyer, 200, req);
    } catch (error) {
        return res.status(500).json({ message: 'Could not sign in.' });
    }
}

async function customerForgot(req, res) {
    const generic = { message: 'If an account exists, a reset email has been sent.' };
    try {
        const email = cleanEmail(req.body.email);
        if (!validEmail(email)) {
            logForgotPwd({ email, matched: false, mail: 'n/a', code: 'invalid_email' });
            return res.status(400).json({ message: 'Enter a valid email address.' });
        }
        const buyer = await findByEmail(BuyerAccount, email);
        if (!buyer || !buyer.password) {
            logForgotPwd({ email, matched: false, mail: 'n/a' });
            return res.status(200).json(generic);
        }
        const resetToken = crypto.randomBytes(16).toString('hex');
        const preferences = Object.assign({}, buyer.preferences || {}, {
            resetToken,
            resetExpires: Date.now() + (60 * 60 * 1000)
        });
        buyer.set('preferences', preferences);
        buyer.changed('preferences', true);
        await buyer.save();
        const sent = await sendPasswordResetEmail(buyer.email || email, resetToken);
        if (sent && sent.ok === true) {
            logForgotPwd({ email, matched: true, mail: 'sent' });
        } else {
            logForgotPwd({
                email,
                matched: true,
                mail: 'failed',
                code: (sent && (sent.code || sent.reason)) || 'smtp_failed',
                message: (sent && sent.message) || 'reset email was not delivered'
            });
        }
        return res.status(200).json({
            message: generic.message,
            resetToken: process.env.NODE_ENV === 'development' ? resetToken : undefined
        });
    } catch (error) {
        logForgotPwd({
            email: req.body && req.body.email,
            matched: false,
            mail: 'error',
            code: error && error.code,
            message: error && error.message
        });
        return res.status(200).json(generic);
    }
}

async function customerReset(req, res) {
    try {
        const email = cleanEmail(req.body.email);
        const resetToken = String(req.body.resetToken || '').trim();
        const password = String(req.body.password || '');
        if (!validEmail(email)) return res.status(400).json({ message: 'Enter a valid email address.' });
        if (password.length < 6) return res.status(400).json({ message: 'Use a password of at least 6 characters.' });
        const buyer = await findByEmail(BuyerAccount, email);
        const prefs = (buyer && buyer.preferences) || {};
        if (!buyer || prefs.resetToken !== resetToken || Number(prefs.resetExpires || 0) < Date.now()) {
            return res.status(400).json({ message: 'This reset code is invalid or expired.' });
        }
        buyer.password = await hashPassword(password);
        buyer.hasLocalPassword = true;
        buyer.set('preferences', Object.assign({}, prefs, { resetToken: '', resetExpires: 0 }));
        buyer.changed('preferences', true);
        await buyer.save();
        return sendCustomer(res, buyer, 200, req);
    } catch (error) {
        return res.status(500).json({ message: 'Could not reset the password.' });
    }
}

async function customerMe(req, res) {
    try {
        if (!req.auth || req.auth.role !== 'customer') {
            return res.status(401).json({ message: 'Sign in as a customer to continue.' });
        }
        const buyer = await BuyerAccount.findByPk(req.auth.sub);
        if (!buyer || buyer.role !== 'buyer') {
            return res.status(401).json({ message: 'Sign in as a customer to continue.' });
        }
        return res.status(200).json({ user: publicCustomer(buyer) });
    } catch (error) {
        return res.status(401).json({ message: 'Sign in as a customer to continue.' });
    }
}

module.exports = {
    customerRegister,
    customerLogin,
    customerForgot,
    customerReset,
    customerMe
};

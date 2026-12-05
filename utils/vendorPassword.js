const VendorAccount = require('../models/VendorAccount');
const BuyerAccount = require('../models/BuyerAccount');
const { hashPassword, matchPassword, cleanEmail } = require('./authCrypto');

function trimPass(value) {
    return String(value || '').trim();
}

function isBcryptHash(value) {
    return /^\$2[aby]\$/.test(String(value || ''));
}

async function linkedBuyer(vendor) {
    const email = cleanEmail(vendor && vendor.email);
    if (!email) return null;
    return BuyerAccount.findOne({ where: { email } });
}

async function hasLocalPassword(vendor, buyer) {
    if (vendor && vendor.hasLocalPassword === true) return true;
    if (vendor && vendor.hasLocalPassword === false) return false;
    if (vendor && vendor.authProvider === 'google') return false;
    const row = buyer === undefined ? await linkedBuyer(vendor) : buyer;
    if (row && (row.authProvider === 'google' || !row.password)) return false;
    return Boolean(vendor && vendor.password);
}

async function verifyCurrentPassword(vendor, current, buyer) {
    const entered = trimPass(current);
    if (!entered) return false;
    if (vendor && vendor.password && await matchPassword(entered, vendor.password)) return true;
    const row = buyer || await linkedBuyer(vendor);
    if (row && row.password && await matchPassword(entered, row.password)) return true;
    return false;
}

async function canSetPassword(vendor, current) {
    const buyer = await linkedBuyer(vendor);
    const local = await hasLocalPassword(vendor, buyer);
    if (!local) return { ok: true, setOnly: true, buyer, local: false };
    if (await verifyCurrentPassword(vendor, current, buyer)) {
        return { ok: true, setOnly: false, buyer, local: true };
    }
    return { ok: false, setOnly: false, buyer, local: true };
}

async function applyNewPassword(vendor, nextPassword, buyer) {
    const hashed = await hashPassword(trimPass(nextPassword));
    vendor.password = hashed;
    vendor.hasLocalPassword = true;
    if (!vendor.authProvider || vendor.authProvider === 'google') {
        vendor.authProvider = vendor.authProvider || 'google';
    }
    await vendor.save();
    const row = buyer || await linkedBuyer(vendor);
    if (row) {
        row.password = hashed;
        row.hasLocalPassword = true;
        await row.save();
    }
    return hashed;
}

function validateNewPasswords(nextPassword, confirmPassword) {
    const next = trimPass(nextPassword);
    const confirm = trimPass(confirmPassword);
    if (next.length < 6) {
        return { error: 'Use a new password of at least 6 characters.', next, confirm };
    }
    if (next !== confirm) {
        return { error: 'New password and confirmation do not match.', next, confirm };
    }
    return { next, confirm };
}

async function passwordFlags(vendor) {
    if (!vendor) {
        return { hasLocalPassword: false, authProvider: 'email' };
    }
    const buyer = await linkedBuyer(vendor);
    const local = await hasLocalPassword(vendor, buyer);
    return {
        hasLocalPassword: local,
        authProvider: vendor.authProvider || (buyer && buyer.authProvider) || 'email'
    };
}

async function resolveVendorRecord(req) {
    if (req && req.vendor) return req.vendor;
    const auth = req && req.auth;
    if (auth && auth.sub) {
        const byId = await VendorAccount.findByPk(auth.sub);
        if (byId) return byId;
    }
    const email = cleanEmail(auth && auth.email);
    if (email) return VendorAccount.findOne({ where: { email } });
    return null;
}

module.exports = {
    trimPass,
    isBcryptHash,
    linkedBuyer,
    hasLocalPassword,
    verifyCurrentPassword,
    canSetPassword,
    applyNewPassword,
    validateNewPasswords,
    passwordFlags,
    resolveVendorRecord
};

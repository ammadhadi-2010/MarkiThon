const jwt = require('jsonwebtoken');
const { jwtSecret } = require('./jwtSecret');

function signBuyer(buyer) {
    return jwt.sign(
        { sub: buyer.id, role: 'customer', provider: buyer.authProvider },
        jwtSecret(),
        { expiresIn: '30d' }
    );
}

function readBuyerToken(header) {
    const raw = String(header || '');
    const token = raw.startsWith('Bearer ') ? raw.slice(7) : '';
    if (!token) return null;
    const payload = jwt.verify(token, jwtSecret());
    if (!payload || !payload.sub) return null;
    if (payload.role !== 'buyer' && payload.role !== 'customer') return null;
    return payload;
}

function publicBuyer(row) {
    const buyer = row.toJSON ? row.toJSON() : row;
    const prefs = buyer.preferences || {};
    const name = String(buyer.name || '').trim();
    return {
        id: buyer.id,
        role: 'customer',
        accountKind: 'customer',
        isVendor: false,
        hasShop: false,
        name,
        fullName: name,
        shopName: '',
        email: buyer.email || '',
        phone: buyer.phone || '',
        authProvider: buyer.authProvider,
        imageUrl: prefs.avatar || '',
        verified: Boolean(prefs.verified) || buyer.authProvider === 'google',
        subtitle: 'Customer',
        referredByCode: buyer.referredByCode || '',
        preferences: prefs
    };
}

module.exports = { signBuyer, readBuyerToken, publicBuyer };

const rateLimit = require('express-rate-limit');
const { isProd } = require('../config/cloudEnv');

function authLimiter() {
    return rateLimit({
        windowMs: 15 * 60 * 1000,
        max: isProd ? 30 : 120,
        standardHeaders: true,
        legacyHeaders: false,
        message: { message: 'Too many sign-in attempts. Try again in a few minutes.' }
    });
}

function apiLimiter() {
    return rateLimit({
        windowMs: 15 * 60 * 1000,
        max: isProd ? 800 : 3000,
        standardHeaders: true,
        legacyHeaders: false,
        skip: (req) => req.method === 'GET'
            && String(req.originalUrl || req.url || '').split('?')[0] === '/api/health',
        message: { message: 'Too many requests. Please wait and try again.' }
    });
}

module.exports = { authLimiter, apiLimiter };

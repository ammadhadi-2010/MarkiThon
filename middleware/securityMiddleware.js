const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const { corsOptions } = require('../config/corsApp');
const { isProd } = require('../config/cloudEnv');
const { assertJwtSecret } = require('../utils/jwtSecret');
const { authLimiter, apiLimiter } = require('./rateLimits');

const UPLOAD_JSON = [
    '/api/vendor',
    '/api/onboarding',
    '/api/online-store',
    '/api/products',
    '/api/profile',
    '/api/settings',
    '/api/admin/explore-categories'
];

function jsonParser(limit) {
    return express.json({ limit, strict: true });
}

function hideSensitiveJson(req, res, next) {
    if (!isProd) return next();
    const send = res.json.bind(res);
    res.json = function safeJson(body) {
        if (body && typeof body === 'object' && !Array.isArray(body)) {
            const copy = Object.assign({}, body);
            delete copy.error;
            delete copy.stack;
            delete copy.sql;
            return send(copy);
        }
        return send(body);
    };
    return next();
}

function applySecurity(app) {
    assertJwtSecret();
    if (isProd) app.set('trust proxy', 1);
    app.use(helmet({
        contentSecurityPolicy: false,
        crossOriginEmbedderPolicy: false,
        crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
        referrerPolicy: { policy: 'strict-origin-when-cross-origin' }
    }));
    app.use(cors(corsOptions()));
    app.use(hideSensitiveJson);
    UPLOAD_JSON.forEach((path) => app.use(path, jsonParser('4mb')));
    app.use(jsonParser('2mb'));
    app.use(express.urlencoded({ extended: true, limit: '2mb' }));
    app.use('/api', apiLimiter());
}

module.exports = { applySecurity, authLimiter, apiLimiter, jsonParser };

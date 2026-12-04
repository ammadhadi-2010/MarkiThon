const { isProd } = require('../config/cloudEnv');

const WEAK = new Set(['', 'markithon_secret', 'secret', 'changeme', 'jwt_secret']);

function tokenVersion() {
    return String(process.env.TOKEN_VERSION || '1').trim() || '1';
}

function jwtSecret() {
    const value = String(process.env.JWT_SECRET || '').trim();
    let base = value;
    if (!value || WEAK.has(value.toLowerCase()) || value.length < 16) {
        if (isProd) {
            throw new Error('JWT_SECRET must be a strong environment variable in production.');
        }
        base = value || 'markithon_dev_only_not_for_production';
    }
    return base + ':tv:' + tokenVersion();
}

function assertJwtSecret() {
    jwtSecret();
}

module.exports = { jwtSecret, assertJwtSecret, tokenVersion };

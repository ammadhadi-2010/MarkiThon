const { isProd } = require('../config/cloudEnv');

const WEAK = new Set(['', 'markithon_secret', 'secret', 'changeme', 'jwt_secret']);

function jwtSecret() {
    const value = String(process.env.JWT_SECRET || '').trim();
    if (value && !WEAK.has(value.toLowerCase()) && value.length >= 16) return value;
    if (isProd) {
        throw new Error('JWT_SECRET must be a strong environment variable in production.');
    }
    return value || 'markithon_dev_only_not_for_production';
}

function assertJwtSecret() {
    jwtSecret();
}

module.exports = { jwtSecret, assertJwtSecret };

const { verifyAuth, readAuthToken } = require('../utils/authToken');

function requireAuth(req, res, next) {
    const payload = verifyAuth(readAuthToken(req));
    if (!payload || !payload.sub || !payload.role) {
        return res.status(401).json({ message: 'Sign in to continue.' });
    }
    req.auth = payload;
    return next();
}

function expandRoles(roles) {
    const allowed = new Set(Array.isArray(roles) ? roles : [roles]);
    if (allowed.has('vendor')) allowed.add('shopkeeper');
    if (allowed.has('shopkeeper')) allowed.add('vendor');
    return allowed;
}

function requireRole(roles) {
    const allowed = expandRoles(roles);
    return (req, res, next) => {
        requireAuth(req, res, () => {
            if (!allowed.has(req.auth.role)) {
                const shopArea = allowed.has('vendor') || allowed.has('shopkeeper');
                return res.status(403).json({
                    message: shopArea
                        ? 'Sign in as a shopkeeper to continue.'
                        : 'You do not have access to this area.'
                });
            }
            return next();
        });
    };
}

const authenticateToken = requireAuth;
const requireAdmin = requireRole('admin');

module.exports = { requireAuth, requireRole, authenticateToken, requireAdmin };

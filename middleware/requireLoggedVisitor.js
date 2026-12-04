const { requireAuth } = require('./authGuard');

const ALLOWED = new Set(['customer', 'buyer', 'vendor', 'shopkeeper']);

function requireLoggedVisitor(req, res, next) {
    requireAuth(req, res, () => {
        if (req.auth.role === 'admin') {
            return res.status(403).json({ message: 'Admin browsing is not tracked.' });
        }
        if (!ALLOWED.has(req.auth.role)) {
            return res.status(403).json({ message: 'Sign in to continue.' });
        }
        return next();
    });
}

module.exports = { requireLoggedVisitor };

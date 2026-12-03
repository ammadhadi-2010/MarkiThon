function scrubClientShopId(req) {
    if (req.body && typeof req.body === 'object' && !Array.isArray(req.body)) {
        delete req.body.shopId;
        delete req.body.ShopId;
    }
    if (req.query && typeof req.query === 'object') {
        delete req.query.shopId;
        delete req.query.ShopId;
    }
}

function sessionShopId(req) {
    const fromAuth = req.auth && Number(req.auth.shopId);
    const fromReq = Number(req.shopId);
    if (fromAuth > 0) return fromAuth;
    if (fromReq > 0) return fromReq;
    return 0;
}

module.exports = { scrubClientShopId, sessionShopId };

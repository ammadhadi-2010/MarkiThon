const { loadAndSync, applyTerm, snapshot } = require('../utils/subscriptionExpiry');

exports.getTenantSubscription = async (req, res) => {
    try {
        const shopId = Number(req.params.shopId);
        if (!(shopId > 0)) return res.status(400).json({ message: 'A valid shop id is required.' });
        const row = await loadAndSync(shopId);
        return res.status(200).json({
            subscription: row,
            term: snapshot(row, Date.now())
        });
    } catch (error) {
        return res.status(500).json({ message: 'Could not load the shop subscription term.' });
    }
};

exports.putTenantTerm = async (req, res) => {
    try {
        const shopId = Number(req.params.shopId);
        if (!(shopId > 0)) return res.status(400).json({ message: 'A valid shop id is required.' });
        const row = await loadAndSync(shopId);
        const result = await applyTerm(row, req.body || {});
        if (result.error) return res.status(400).json({ message: result.error });
        return res.status(200).json({
            message: 'Subscription term updated. Inventory data was not changed.',
            subscription: result.row,
            term: snapshot(result.row, Date.now())
        });
    } catch (error) {
        return res.status(500).json({ message: 'Could not update the subscription term.' });
    }
};

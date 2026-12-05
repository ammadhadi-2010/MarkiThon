const SubscriptionPackage = require('../models/SubscriptionPackage');
const SubscriptionHistory = require('../models/SubscriptionHistory');
const { loadAndSync, computeStatus, mirrorShopRow } = require('../utils/subscriptionExpiry');
const { withPeriodFields } = require('../utils/packageLock');
const { listManagedShops, nextEndDate, seedPackages } = require('../utils/adminSubscription');

function presentPackage(row) {
    const item = row.toJSON ? row.toJSON() : row;
    return {
        id: item.id,
        name: item.name,
        durationDays: Number(item.durationDays) || 30,
        price: Number(item.price) || 0,
        description: item.description || '',
        isActive: item.isActive !== false
    };
}

function actor(req) {
    return (req.auth && (req.auth.email || req.auth.sub)) || 'admin';
}

exports.overview = async (req, res) => {
    try {
        await seedPackages();
        const data = await listManagedShops(req.query || {});
        const packages = await SubscriptionPackage.findAll({ order: [['id', 'ASC']] });
        return res.status(200).json({
            counts: {
                active: data.counts.active,
                expiringSoon: data.counts.expiring,
                expired: data.counts.expired,
                pendingRenewals: data.counts.pending
            },
            packages: packages.map(presentPackage),
            shops: data.shops,
            serverNow: data.now
        });
    } catch (error) {
        console.error('[subscriptions] overview', error);
        return res.status(500).json({ message: 'Could not load subscription overview.' });
    }
};

exports.createPackage = async (req, res) => {
    try {
        const name = String((req.body && req.body.name) || '').trim();
        if (name.length < 2) return res.status(400).json({ message: 'Enter a package name.' });
        const row = await SubscriptionPackage.create({
            name,
            durationDays: Math.max(1, Number(req.body.durationDays) || 30),
            price: Math.max(0, Number(req.body.price) || 0),
            description: String((req.body && req.body.description) || '').trim(),
            isActive: req.body.isActive === false ? false : true
        });
        return res.status(201).json({ message: 'Package created.', package: presentPackage(row) });
    } catch (error) {
        return res.status(500).json({ message: 'Could not create the package.' });
    }
};

exports.updatePackage = async (req, res) => {
    try {
        const row = await SubscriptionPackage.findByPk(req.params.id);
        if (!row) return res.status(404).json({ message: 'Package was not found.' });
        const body = req.body || {};
        await row.update({
            name: body.name != null ? String(body.name).trim() : row.name,
            durationDays: body.durationDays != null ? Math.max(1, Number(body.durationDays) || 30) : row.durationDays,
            price: body.price != null ? Math.max(0, Number(body.price) || 0) : row.price,
            description: body.description != null ? String(body.description).trim() : row.description,
            isActive: body.isActive === false ? false : (body.isActive == null ? row.isActive : true)
        });
        return res.status(200).json({ message: 'Package updated.', package: presentPackage(row) });
    } catch (error) {
        return res.status(500).json({ message: 'Could not update the package.' });
    }
};

exports.renewShop = async (req, res) => {
    try {
        const shopId = Number(req.params.shopId);
        if (!shopId) return res.status(400).json({ message: 'Choose a shop.' });
        const body = req.body || {};
        const row = await loadAndSync(shopId);
        const pack = body.packageId ? await SubscriptionPackage.findByPk(body.packageId) : null;
        if (body.packageId && !pack) return res.status(404).json({ message: 'Package was not found.' });
        const next = nextEndDate(row, body, pack);
        if (next.error) return res.status(400).json({ message: next.error });
        const previousEndDate = row.subscriptionEndDate;
        const paymentStatus = String(body.paymentStatus || 'paid').trim() || 'paid';
        const renewalStatus = paymentStatus === 'pending' ? 'pending'
            : (paymentStatus === 'overdue' ? 'overdue' : 'paid');
        const patch = {
            packageId: pack ? pack.id : row.packageId,
            selectedPackage: pack ? pack.name : row.selectedPackage,
            subscriptionPlan: pack ? pack.name : row.subscriptionPlan,
            subscriptionEndDate: next.end,
            subscriptionStartDate: row.subscriptionStartDate || new Date(),
            paymentStatus,
            renewalStatus,
            extensionNote: String(body.notes || row.extensionNote || '').trim() || null
        };
        patch.subscriptionStatus = computeStatus(patch, Date.now());
        if (pack) patch.packageName = pack.name;
        await row.update(withPeriodFields(patch, row));
        await mirrorShopRow(shopId, patch);
        await SubscriptionHistory.create({
            shopId,
            packageId: pack ? pack.id : row.packageId,
            packageName: pack ? pack.name : row.subscriptionPlan,
            actionType: next.action,
            previousEndDate,
            newEndDate: next.end,
            amountPaid: Number(body.amountPaid) || (pack ? Number(pack.price) : 0),
            paymentStatus,
            notes: String(body.notes || '').trim() || null,
            performedBy: actor(req)
        });
        await row.reload();
        return res.status(200).json({
            message: 'Subscription renewed. Inventory lock is cleared if the new date is in the future.',
            subscription: row
        });
    } catch (error) {
        return res.status(500).json({ message: 'Could not renew this shop.' });
    }
};

exports.history = async (req, res) => {
    try {
        const where = {};
        if (req.query.shopId) where.shopId = Number(req.query.shopId);
        const rows = await SubscriptionHistory.findAll({
            where,
            order: [['createdAt', 'DESC']],
            limit: 200
        });
        return res.status(200).json({ history: rows });
    } catch (error) {
        return res.status(500).json({ message: 'Could not load subscription history.' });
    }
};

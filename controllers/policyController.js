const PlatformPolicy = require('../models/PlatformPolicy');
const PolicyConsentLog = require('../models/PolicyConsentLog');
const { isPolicySlug } = require('../utils/policyCatalog');
const { clientIp, publicPolicy, displayRole } = require('../utils/policySerialize');
const { verifyAuth, readAuthToken } = require('../utils/authToken');

function attachAuth(req) {
    if (req.auth) return req.auth;
    const payload = verifyAuth(readAuthToken(req));
    if (payload) req.auth = payload;
    return req.auth || null;
}

function requestedSlugs(body) {
    const raw = body.slugs || body.policySlug || body.slug;
    const list = Array.isArray(raw) ? raw : [raw];
    return [...new Set(list.map((item) => String(item || '').trim()).filter(isPolicySlug))];
}

exports.getPublicPolicy = async (req, res) => {
    try {
        const slug = String(req.params.slug || '').trim();
        if (!isPolicySlug(slug)) {
            return res.status(404).json({ message: 'Policy not found.' });
        }
        const row = await PlatformPolicy.findOne({
            where: { slug, status: 'published' }
        });
        if (!row) return res.status(404).json({ message: 'Policy not found.' });
        return res.status(200).json(publicPolicy(row));
    } catch (error) {
        return res.status(500).json({ message: 'Could not load policy.' });
    }
};

function consentUserId(auth) {
    if (!auth || auth.sub == null || auth.sub === '') return null;
    return String(auth.sub).slice(0, 80);
}

function consentShopId(auth) {
    const value = Number(auth && auth.shopId);
    return Number.isInteger(value) && value > 0 ? value : null;
}

async function logOneConsent(req, slug, version) {
    const auth = attachAuth(req);
    return PolicyConsentLog.create({
        userId: consentUserId(auth),
        shopId: consentShopId(auth),
        userRole: displayRole((auth && auth.role) || (req.body && req.body.userRole)),
        policySlug: slug,
        policyVersion: version,
        ipAddress: clientIp(req).slice(0, 80),
        acceptedAt: new Date()
    });
}

exports.savePolicyConsent = async (req, res) => {
    try {
        const slugs = requestedSlugs(req.body || {});
        if (!slugs.length) {
            return res.status(400).json({ message: 'Choose a published policy to accept.' });
        }
        const rows = await PlatformPolicy.findAll({
            where: { slug: slugs, status: 'published' }
        });
        if (!rows.length) {
            return res.status(404).json({ message: 'No published policy matched the request.' });
        }
        const accepted = [];
        for (const policy of rows) {
            const log = await logOneConsent(req, policy.slug, policy.version);
            accepted.push({
                slug: policy.slug,
                version: policy.version,
                acceptedAt: log.acceptedAt
            });
        }
        return res.status(200).json({
            message: 'Agreement recorded.',
            accepted
        });
    } catch (error) {
        console.error('[policies] consent failed:', error.message);
        return res.status(500).json({ message: 'Could not record agreement.' });
    }
};

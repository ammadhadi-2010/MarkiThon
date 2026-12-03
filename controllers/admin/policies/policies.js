const { Op } = require('sequelize');
const PlatformPolicy = require('../../../models/PlatformPolicy');
const PolicyVersionHistory = require('../../../models/PolicyVersionHistory');
const PolicyConsentLog = require('../../../models/PolicyConsentLog');
const {
    isPolicySlug,
    AUDIENCES,
    STATUSES,
    bumpPolicyVersion
} = require('../../../utils/policyCatalog');
const { publicPolicy, historyRow, consentRow } = require('../../../utils/policySerialize');

function clean(value, max) {
    return String(value || '').trim().slice(0, max || 200);
}

exports.listPolicies = async (req, res) => {
    try {
        const rows = await PlatformPolicy.findAll({ order: [['title', 'ASC']] });
        return res.status(200).json({ policies: rows.map(publicPolicy) });
    } catch (error) {
        return res.status(500).json({ message: 'Could not load policies.' });
    }
};

exports.updatePolicy = async (req, res) => {
    try {
        const slug = String(req.params.slug || '').trim();
        if (!isPolicySlug(slug)) {
            return res.status(404).json({ message: 'Policy not found.' });
        }
        const row = await PlatformPolicy.findOne({ where: { slug } });
        if (!row) return res.status(404).json({ message: 'Policy not found.' });
        const audience = AUDIENCES.includes(req.body.audience) ? req.body.audience : row.audience;
        const status = STATUSES.includes(req.body.status) ? req.body.status : row.status;
        const content = String(req.body.content || '');
        if (!content.trim()) {
            return res.status(400).json({ message: 'Policy content is required.' });
        }
        await PolicyVersionHistory.create({
            policyId: row.id,
            slug: row.slug,
            title: row.title,
            content: row.content,
            version: row.version,
            changeNote: clean(req.body.changeNote, 180) || 'Updated by admin',
            updatedBy: (req.auth && (req.auth.email || String(req.auth.sub))) || 'admin'
        });
        const version = clean(req.body.version, 20) || bumpPolicyVersion(row.version);
        const effectiveDate = req.body.effectiveDate
            ? new Date(req.body.effectiveDate)
            : row.effectiveDate;
        await row.update({
            title: clean(req.body.title, 160) || row.title,
            audience,
            content,
            version,
            status,
            effectiveDate,
            forceReacceptance: Boolean(req.body.forceReacceptance)
        });
        return res.status(200).json({
            message: 'Policy saved.',
            policy: publicPolicy(row)
        });
    } catch (error) {
        return res.status(500).json({ message: 'Could not save policy.' });
    }
};

exports.policyHistory = async (req, res) => {
    try {
        const slug = String(req.params.slug || '').trim();
        if (!isPolicySlug(slug)) {
            return res.status(404).json({ message: 'Policy not found.' });
        }
        const rows = await PolicyVersionHistory.findAll({
            where: { slug },
            order: [['createdAt', 'DESC']],
            limit: 50
        });
        return res.status(200).json({ history: rows.map(historyRow) });
    } catch (error) {
        return res.status(500).json({ message: 'Could not load version history.' });
    }
};

exports.listConsents = async (req, res) => {
    try {
        const q = clean(req.query.q, 80).toLowerCase();
        const role = clean(req.query.role, 32);
        const slug = clean(req.query.slug, 64);
        const where = {};
        if (isPolicySlug(slug)) where.policySlug = slug;
        if (role) where.userRole = role;
        if (q) {
            where[Op.or] = [
                { policySlug: { [Op.iLike]: '%' + q + '%' } },
                { policyVersion: { [Op.iLike]: '%' + q + '%' } },
                { ipAddress: { [Op.iLike]: '%' + q + '%' } },
                { userRole: { [Op.iLike]: '%' + q + '%' } }
            ];
        }
        const rows = await PolicyConsentLog.findAll({
            where,
            order: [['acceptedAt', 'DESC']],
            limit: 200
        });
        return res.status(200).json({ consents: rows.map(consentRow) });
    } catch (error) {
        return res.status(500).json({ message: 'Could not load consent log.' });
    }
};

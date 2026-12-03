const BroadcastGroup = require('../../../models/BroadcastGroup');
const BroadcastGroupMember = require('../../../models/BroadcastGroupMember');
const BroadcastLog = require('../../../models/BroadcastLog');
const { listRecipientShops, shopsByIds } = require('../../../utils/broadcastRecipients');
const { sendMail, smtpReady } = require('../../../services/emailService');
const {
    waMeLink,
    whatsappApiReady,
    fromWhatsapp,
    sendWhatsAppApi
} = require('../../../utils/broadcastPhone');

async function resolveTargets(body) {
    if (body.all) return listRecipientShops();
    if (body.groupId) {
        const members = await BroadcastGroupMember.findAll({
            where: { groupId: Number(body.groupId) }
        });
        return shopsByIds(members.map((row) => row.shopId));
    }
    const ids = Array.isArray(body.shopIds) ? body.shopIds : [];
    return shopsByIds(ids);
}

function sendStatus(sent, failed, queued) {
    if (sent && !failed && !queued) return 'sent';
    if (queued && !failed) return 'queued';
    if (sent || queued) return 'partial';
    return 'failed';
}

async function sendEmailBatch(shops, subject, message) {
    let sent = 0;
    let failed = 0;
    for (const shop of shops) {
        const result = await sendMail({
            to: shop.email,
            subject,
            text: message,
            html: '<p style="font-family:Arial,sans-serif;white-space:pre-wrap">'
                + String(message || '').replace(/</g, '&lt;') + '</p>'
        });
        if (result && result.ok) sent += 1;
        else failed += 1;
    }
    return { sent, failed, queued: 0, links: [] };
}

async function sendWhatsAppBatch(shops, message, sender) {
    let sent = 0;
    let failed = 0;
    let queued = 0;
    const links = [];
    const apiOn = whatsappApiReady();
    for (const shop of shops) {
        if (apiOn) {
            const result = await sendWhatsAppApi(shop.phone, message, sender);
            if (result && result.ok) sent += 1;
            else failed += 1;
            continue;
        }
        const url = waMeLink(shop.phone, message);
        if (!url) {
            failed += 1;
            continue;
        }
        queued += 1;
        links.push({ shopId: shop.shopId, shopName: shop.shopName, phone: shop.phone, url });
    }
    return { sent, failed, queued, links };
}

exports.sendBroadcast = async (req, res) => {
    try {
        const channel = req.body.channel === 'whatsapp' ? 'whatsapp' : 'email';
        const message = String(req.body.message || '').trim();
        if (message.length < 2) return res.status(400).json({ message: 'Enter a message.' });
        const subject = String(req.body.subject || 'MarkiThon notice').trim().slice(0, 160);
        const shops = await resolveTargets(req.body || {});
        if (!shops.length) return res.status(400).json({ message: 'Choose at least one shopkeeper.' });
        if (channel === 'email' && !smtpReady()) {
            return res.status(400).json({ message: 'MarkiThon email SMTP is not configured.' });
        }
        const sender = String(req.body.senderIdentifier || '').trim()
            || (channel === 'email' ? (process.env.EMAIL_FROM || process.env.EMAIL_USER || '') : fromWhatsapp());
        const result = channel === 'email'
            ? await sendEmailBatch(shops, subject, message)
            : await sendWhatsAppBatch(shops, message, sender);
        const status = sendStatus(result.sent, result.failed, result.queued);
        const log = await BroadcastLog.create({
            channel,
            senderIdentifier: sender,
            groupId: req.body.groupId ? Number(req.body.groupId) : null,
            recipientCount: shops.length,
            subject: channel === 'email' ? subject : '',
            message,
            status,
            sentBy: (req.auth && (req.auth.email || String(req.auth.sub))) || 'admin',
            meta: { sent: result.sent, failed: result.failed, queued: result.queued, links: result.links }
        });
        return res.status(200).json({
            message: status === 'queued'
                ? 'WhatsApp links ready. Direct API is not configured.'
                : 'Broadcast saved.',
            log,
            links: result.links,
            sent: result.sent,
            failed: result.failed,
            queued: result.queued
        });
    } catch (error) {
        console.error('[broadcast]', error.message);
        return res.status(500).json({ message: 'Could not send broadcast.' });
    }
};

exports.listLogs = async (req, res) => {
    try {
        const where = {};
        if (req.query.channel === 'email' || req.query.channel === 'whatsapp') {
            where.channel = req.query.channel;
        }
        const rows = await BroadcastLog.findAll({
            where,
            order: [['createdAt', 'DESC']],
            limit: 100,
            include: [{ model: BroadcastGroup, as: 'group', attributes: ['id', 'name'], required: false }]
        });
        return res.status(200).json({
            logs: rows.map((row) => {
                const data = row.toJSON();
                return {
                    id: data.id,
                    channel: data.channel,
                    senderIdentifier: data.senderIdentifier,
                    groupId: data.groupId,
                    groupName: data.group && data.group.name,
                    recipientCount: data.recipientCount,
                    subject: data.subject,
                    message: data.message,
                    status: data.status,
                    sentBy: data.sentBy,
                    createdAt: data.createdAt,
                    meta: data.meta
                };
            })
        });
    } catch (error) {
        return res.status(500).json({ message: 'Could not load broadcast history.' });
    }
};

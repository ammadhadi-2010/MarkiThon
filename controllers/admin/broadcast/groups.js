const BroadcastGroup = require('../../../models/BroadcastGroup');
const BroadcastGroupMember = require('../../../models/BroadcastGroupMember');
const { listRecipientShops, snapshotShop } = require('../../../utils/broadcastRecipients');
const { smtpReady } = require('../../../services/emailService');
const { whatsappApiReady, fromWhatsapp } = require('../../../utils/broadcastPhone');

function clean(value, max) {
    return String(value || '').trim().slice(0, max || 120);
}

function presentGroup(row, members) {
    return {
        id: row.id,
        name: row.name,
        description: row.description || '',
        createdBy: row.createdBy || '',
        createdAt: row.createdAt,
        members: (members || []).map((item) => ({
            shopId: item.shopId,
            shopName: item.shopName,
            ownerName: item.ownerName,
            phone: item.phone,
            email: item.email
        }))
    };
}

exports.listRecipients = async (req, res) => {
    try {
        const shops = await listRecipientShops();
        return res.status(200).json({
            shops,
            smtpReady: smtpReady(),
            whatsappApiReady: whatsappApiReady(),
            fromEmail: process.env.EMAIL_FROM || process.env.EMAIL_USER || '',
            fromWhatsapp: fromWhatsapp()
        });
    } catch (error) {
        return res.status(500).json({ message: 'Could not load shopkeepers.' });
    }
};

exports.listGroups = async (req, res) => {
    try {
        const groups = await BroadcastGroup.findAll({ order: [['name', 'ASC']] });
        const members = await BroadcastGroupMember.findAll();
        const byGroup = new Map();
        members.forEach((row) => {
            const list = byGroup.get(row.groupId) || [];
            list.push(row);
            byGroup.set(row.groupId, list);
        });
        return res.status(200).json({
            groups: groups.map((row) => presentGroup(row, byGroup.get(row.id) || []))
        });
    } catch (error) {
        return res.status(500).json({ message: 'Could not load groups.' });
    }
};

exports.createGroup = async (req, res) => {
    try {
        const name = clean(req.body.name, 80);
        if (name.length < 2) return res.status(400).json({ message: 'Enter a group name.' });
        const row = await BroadcastGroup.create({
            name,
            description: clean(req.body.description, 240),
            createdBy: (req.auth && (req.auth.email || String(req.auth.sub))) || 'admin'
        });
        return res.status(201).json({ message: 'Group created.', group: presentGroup(row, []) });
    } catch (error) {
        return res.status(500).json({ message: 'Could not create group.' });
    }
};

exports.updateGroupMembers = async (req, res) => {
    try {
        const group = await BroadcastGroup.findByPk(req.params.id);
        if (!group) return res.status(404).json({ message: 'Group not found.' });
        const add = Array.isArray(req.body.add) ? req.body.add : [];
        const remove = Array.isArray(req.body.remove) ? req.body.remove.map(Number) : [];
        if (remove.length) {
            await BroadcastGroupMember.destroy({
                where: { groupId: group.id, shopId: remove }
            });
        }
        for (const raw of add) {
            const shopId = Number(raw);
            if (!shopId) continue;
            const snap = await snapshotShop(shopId);
            if (!snap) continue;
            await BroadcastGroupMember.findOrCreate({
                where: { groupId: group.id, shopId },
                defaults: {
                    shopName: snap.shopName,
                    ownerName: snap.ownerName,
                    phone: snap.phone,
                    email: snap.email
                }
            });
        }
        const members = await BroadcastGroupMember.findAll({ where: { groupId: group.id } });
        return res.status(200).json({
            message: 'Group members updated.',
            group: presentGroup(group, members)
        });
    } catch (error) {
        return res.status(500).json({ message: 'Could not update group members.' });
    }
};

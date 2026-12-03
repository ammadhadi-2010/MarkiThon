const { Op } = require('sequelize');
const SupportTicket = require('../../models/SupportTicket');

const types = ['Customer', 'Shopkeeper', 'Order', 'System'];
const priorities = ['High', 'Medium', 'Low'];
const statuses = ['Pending', 'In Progress', 'Resolved', 'Escalated'];

function thread(row) {
    if (Array.isArray(row.messages)) return row.messages;
    return [{
        from: row.fromName || row.from,
        role: row.type === 'Shopkeeper' ? 'Shopkeeper' : 'Customer',
        text: row.subject,
        at: row.createdAt,
        files: []
    }];
}

function present(row) {
    const data = row.toJSON ? row.toJSON() : row;
    return {
        id: data.id,
        number: data.number,
        type: data.type,
        subject: data.subject,
        from: data.fromName || data.from,
        phone: data.phone || '',
        target: data.target || '',
        orderNumber: data.orderNumber || '',
        priority: data.priority,
        status: data.status,
        assignee: data.assignee || '',
        createdAt: data.createdAt,
        messages: thread(data)
    };
}

function typeFrom(body) {
    if (types.includes(body.type)) return body.type;
    const kind = String(body.kind || '').toLowerCase();
    if (kind === 'order') return 'Order';
    if (kind === 'shop') return 'Shopkeeper';
    if (kind === 'system') return 'System';
    return body.role === 'Shopkeeper' ? 'Shopkeeper' : 'Customer';
}

function pushMessage(messages, message) {
    const text = String(message.text || '').trim().slice(0, 1000);
    if (!text) return messages;
    const files = (Array.isArray(message.files) ? message.files : [])
        .slice(0, 3).map((name) => String(name).slice(0, 80));
    return messages.concat([{
        from: String(message.from || 'Admin').slice(0, 80),
        role: message.role || 'Admin',
        text,
        at: new Date().toISOString(),
        files
    }]);
}

function ticketWhere(query) {
    const where = {};
    if (query && types.includes(query.type)) where.type = query.type;
    if (query && statuses.includes(query.status)) where.status = query.status;
    const q = String((query && query.q) || '').trim();
    if (q) {
        const like = { [Op.iLike]: '%' + q + '%' };
        where[Op.or] = [
            { number: like }, { subject: like }, { fromName: like },
            { target: like }, { assignee: like }, { orderNumber: like }
        ];
    }
    return where;
}

async function listTickets(query) {
    const rows = await SupportTicket.findAll({
        where: ticketWhere(query),
        order: [['createdAt', 'DESC']]
    });
    return rows.map(present);
}

function ticketCounts(rows) {
    const counts = { Pending: 0, 'In Progress': 0, Resolved: 0, Escalated: 0 };
    rows.forEach((row) => {
        if (counts[row.status] != null) counts[row.status] += 1;
    });
    counts.total = rows.length;
    return counts;
}

async function findTicket(id) {
    const row = await SupportTicket.findByPk(id);
    return row ? present(row) : null;
}

async function createReport(body) {
    const subject = String(body.subject || '').trim();
    const from = String(body.from || '').trim();
    const text = String(body.message || '').trim();
    if (subject.length < 3 || from.length < 2 || text.length < 3) return null;
    const id = 'tkt-' + Date.now();
    const row = {
        id,
        number: 'MP-' + String(Date.now()).slice(-6),
        type: typeFrom(body),
        subject: subject.slice(0, 120),
        fromName: from.slice(0, 80),
        priority: priorities.includes(body.priority) ? body.priority : 'Medium',
        status: 'Pending',
        orderNumber: String(body.orderNumber || '').trim().slice(0, 40),
        target: String(body.target || '').trim().slice(0, 120),
        phone: String(body.phone || '').trim().slice(0, 20),
        assignee: '',
        messages: []
    };
    row.messages = pushMessage(row.messages, {
        from: row.fromName,
        role: body.role === 'Shopkeeper' ? 'Shopkeeper' : 'Customer',
        text,
        files: body.files
    });
    const saved = await SupportTicket.create(row);
    return present(saved);
}

async function updateTicket(id, body) {
    const row = await SupportTicket.findByPk(id);
    if (!row) return { missing: true };
    const priority = priorities.includes(body.priority) ? body.priority : row.priority;
    const status = statuses.includes(body.status) ? body.status : row.status;
    if (!priorities.includes(priority) || !statuses.includes(status)) return null;
    const patch = { priority, status };
    if (body.assignee != null) patch.assignee = String(body.assignee).trim().slice(0, 60);
    if (body.message) {
        patch.messages = pushMessage(thread(row), {
            from: 'Admin', role: 'Admin', text: body.message, files: body.files
        });
    }
    await row.update(patch);
    return present(row);
}

async function bulkTickets(body) {
    const ids = Array.isArray(body.ids) ? body.ids : [];
    if (!ids.length) return null;
    const rows = await SupportTicket.findAll({ where: { id: ids } });
    if (!rows.length) return null;
    for (const row of rows) {
        const patch = {};
        if (body.assignee) patch.assignee = String(body.assignee).trim().slice(0, 60);
        if (body.message) {
            patch.messages = pushMessage(thread(row), {
                from: 'Admin', role: 'Admin', text: body.message
            });
        }
        if (Object.keys(patch).length) await row.update(patch);
    }
    return listTickets();
}

module.exports = {
    listTickets, findTicket, createReport, updateTicket, bulkTickets, ticketCounts, statuses
};

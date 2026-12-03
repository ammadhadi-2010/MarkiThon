const fs = require('fs');
const path = require('path');
const SupportTicket = require('../models/SupportTicket');

const file = path.join(__dirname, '../data/admin-tickets.json');

async function seedSupportTickets() {
    const count = await SupportTicket.count();
    if (count !== 0) return { seeded: false, count };
    let rows = [];
    try {
        const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
        rows = Array.isArray(raw) ? raw : [];
    } catch (error) {
        rows = [];
    }
    if (!rows.length) return { seeded: false, count: 0 };
    await SupportTicket.bulkCreate(rows.map((row) => ({
        id: row.id,
        number: row.number,
        type: row.type || 'Customer',
        subject: row.subject,
        fromName: row.from || row.fromName || 'Unknown',
        phone: row.phone || '',
        target: row.target || '',
        orderNumber: row.orderNumber || '',
        priority: row.priority || 'Medium',
        status: row.status || 'Pending',
        assignee: row.assignee || '',
        messages: Array.isArray(row.messages) ? row.messages : [],
        createdAt: row.createdAt || new Date()
    })));
    console.log('[tickets] Imported support tickets into PostgreSQL.');
    return { seeded: true, count: rows.length };
}

module.exports = { seedSupportTickets };

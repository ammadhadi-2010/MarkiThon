const fs = require('fs');
const path = require('path');
const RetailCustomer = require('../../models/RetailCustomer');
const { liveCustomers, shape, bucket } = require('./customerLive');

const flagFile = path.join(__dirname, '../../data/admin-customer-flags.json');
const statuses = ['Active', 'Inactive'];

function readFlags() {
    try {
        const data = JSON.parse(fs.readFileSync(flagFile, 'utf8'));
        return data && typeof data === 'object' ? data : {};
    } catch (error) {
        return {};
    }
}

function saveFlags(flags) {
    fs.mkdirSync(path.dirname(flagFile), { recursive: true });
    fs.writeFileSync(flagFile, JSON.stringify(flags, null, 2));
}

function countCustomers(rows) {
    return {
        total: rows.length,
        active: rows.filter((row) => row.status === 'Active').length,
        inactive: rows.filter((row) => row.status === 'Inactive').length,
        fresh: rows.filter((row) => row.fresh).length,
        spent: rows.reduce((sum, row) => sum + (Number(row.spent) || 0), 0)
    };
}

async function adminRetailRows(live) {
    const extra = await RetailCustomer.findAll({ order: [['createdAt', 'DESC']] });
    const phones = new Set(live.map((row) => String(row.phone || '').replace(/\D/g, '')).filter(Boolean));
    return extra.map((row) => {
        const id = 'ret-' + row.id;
        if (live.some((item) => item.id === id)) return null;
        const phone = String(row.phone || '').replace(/\D/g, '');
        if (phone && phones.has(phone)) return null;
        return shape({
            id,
            name: row.name,
            phone: row.phone || '',
            address: row.address || '',
            city: row.city || '',
            status: row.status || 'Active',
            createdAt: row.createdAt,
            source: 'retail',
            sourceShop: 'Added by admin'
        }, bucket(), {}, null);
    }).filter(Boolean);
}

async function listCustomers() {
    const flags = readFlags();
    let live = [];
    try {
        live = await liveCustomers();
        live = live.concat(await adminRetailRows(live));
    } catch (error) {
        live = [];
    }
    const rows = live.map((row) => {
        const flag = flags[row.id];
        return flag && flag.status ? { ...row, status: flag.status } : row;
    });
    return { customers: rows, counts: countCustomers(rows) };
}

function cleanCustomer(body) {
    const name = String(body.name || '').trim();
    const phone = String(body.phone || '').trim().slice(0, 20);
    const city = String(body.city || '').trim().slice(0, 40);
    const address = String(body.address || '').trim().slice(0, 160);
    const status = statuses.includes(body.status) ? body.status : 'Active';
    if (name.length < 2) return null;
    return { name, phone, city, address, status };
}

async function createCustomer(body) {
    const clean = cleanCustomer(body);
    if (!clean) return null;
    const row = await RetailCustomer.create({
        name: clean.name,
        phone: clean.phone,
        address: clean.address,
        city: clean.city,
        status: clean.status,
        ShopId: 1
    });
    return shape({
        id: 'ret-' + row.id,
        name: row.name,
        phone: row.phone || '',
        address: row.address || '',
        city: row.city || '',
        status: row.status || 'Active',
        createdAt: row.createdAt,
        source: 'retail',
        sourceShop: 'Added by admin'
    }, bucket(), {}, null);
}

async function updateCustomer(id, body) {
    const status = statuses.includes(body.status) ? body.status : '';
    if (!status) return null;
    const packed = await listCustomers();
    const current = packed.customers.find((row) => row.id === id);
    if (!current) return { missing: true };
    const retailId = String(id).startsWith('ret-') ? String(id).slice(4) : '';
    if (retailId) {
        const retail = await RetailCustomer.findByPk(retailId);
        if (retail) {
            await retail.update({ status });
            return { ...current, status, locked: true };
        }
    }
    const flags = readFlags();
    flags[id] = { status };
    saveFlags(flags);
    return { ...current, status, locked: true };
}

module.exports = { listCustomers, createCustomer, updateCustomer, countCustomers };

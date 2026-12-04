const { Op } = require('sequelize');
const PageView = require('../../models/PageView');
const { listVisitorPeople } = require('./visitorPeople');

function packView(row) {
    const json = row.toJSON ? row.toJSON() : row;
    let title = json.shopName || json.productTitle || json.categorySlug || json.path || 'Page';
    if (json.pageKind === 'product' && json.productTitle) {
        title = json.productTitle + (json.shopName ? ' · ' + json.shopName : '');
    }
    if (json.pageKind === 'category') title = 'Category / ' + (json.categorySlug || 'all');
    if (json.pageKind === 'shop') title = json.shopName || 'Shop';
    return {
        id: json.id,
        pageKind: json.pageKind,
        title,
        path: json.path || '',
        shopName: json.shopName || '',
        productTitle: json.productTitle || '',
        seconds: Number(json.seconds) || 0,
        startedAt: json.startedAt,
        lastPingAt: json.lastPingAt
    };
}

async function activityForVisitor(id) {
    const people = await listVisitorPeople();
    const person = people.find((row) => row.id === String(id || ''));
    if (!person) return { missing: true, views: [] };
    const clauses = [{ accountId: person.accountId }];
    if (person.email) clauses.push({ email: person.email });
    const rows = await PageView.findAll({
        where: { [Op.or]: clauses },
        order: [['lastPingAt', 'DESC']],
        limit: 80
    });
    return { person, views: rows.map(packView) };
}

module.exports = { activityForVisitor, packView };

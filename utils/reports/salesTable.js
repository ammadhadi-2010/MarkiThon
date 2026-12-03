const { Op } = require('sequelize');
const WholesaleOrder = require('../../models/WholesaleOrder');
const RetailBill = require('../../models/RetailBill');
const Expense = require('../../models/Expense');
const { toNum } = require('../profit');
const { createdBetween } = require('../dateRange');
const { loadSoldLines } = require('../salesLines');
const { formatRs, formatLocalDateTime } = require('./display');

const SALES_COLUMNS = [
    ['channel', 'Channel'],
    ['referenceId', 'Reference ID'],
    ['customer', 'Customer'],
    ['totalAmountLabel', 'Total Amount'],
    ['dateTimeLabel', 'Date & Time']
];

function mapSaleRow(channel, ref, customer, total, date) {
    const amount = toNum(total);
    return {
        channel,
        referenceId: ref || '-',
        customer: customer || 'Walk-in Customer',
        totalAmount: amount,
        dateTime: date,
        totalAmountLabel: formatRs(amount),
        dateTimeLabel: formatLocalDateTime(date)
    };
}

function csvSalesRows(rows) {
    return (rows || []).map((row) => ({
        Channel: row.channel,
        'Reference ID': row.referenceId,
        Customer: row.customer,
        'Total Amount': row.totalAmountLabel,
        'Date & Time': row.dateTimeLabel
    }));
}

function sumField(rows, key) {
    return (rows || []).reduce((sum, row) => sum + toNum(row[key]), 0);
}

async function buildSalesReport(from, to, shopId) {
    const where = createdBetween(from, to);
    if (shopId) where.ShopId = shopId;
    const expWhere = { spentOn: { [Op.between]: [from, to] } };
    if (shopId) expWhere.ShopId = shopId;
    const [wholesale, retail, expenseSum, lines] = await Promise.all([
        WholesaleOrder.findAll({ where, order: [['createdAt', 'DESC']] }),
        RetailBill.findAll({ where, order: [['createdAt', 'DESC']] }),
        Expense.sum('amount', { where: expWhere }),
        loadSoldLines(from, to, shopId)
    ]);
    const rows = [
        ...wholesale.map((o) => mapSaleRow('Wholesale', o.orderNumber, o.customerName, o.grandTotal, o.createdAt)),
        ...retail.map((o) => mapSaleRow('Retail', o.billNumber, o.customerName, o.grandTotal, o.createdAt))
    ].sort((a, b) => new Date(b.dateTime) - new Date(a.dateTime));
    const totalSalesRevenue = sumField(wholesale, 'grandTotal') + sumField(retail, 'grandTotal');
    const totalExpenses = toNum(expenseSum);
    const cogs = (lines || []).reduce((sum, line) => sum + toNum(line.cost), 0);
    return {
        from,
        to,
        columns: SALES_COLUMNS,
        rows,
        count: rows.length,
        totalSalesRevenue,
        totalExpenses,
        cogs,
        estimatedNetProfit: totalSalesRevenue - cogs - totalExpenses
    };
}

module.exports = { SALES_COLUMNS, buildSalesReport, csvSalesRows };

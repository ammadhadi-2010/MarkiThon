const { Op } = require('sequelize');
const WholesaleOrder = require('../../models/WholesaleOrder');
const RetailBill = require('../../models/RetailBill');
const Expense = require('../../models/Expense');
const { toNum } = require('../../utils/profit');
const { parseRange, createdBetween } = require('../../utils/dateRange');
const { loadSoldLines } = require('../../utils/salesLines');
const { buildSalesReport } = require('../../utils/reports/salesTable');
const { formatRs } = require('../../utils/reports/display');
const { activeShopId } = require('../../utils/shopScope');

const PROFIT_COLUMNS = [
    ['product', 'Product'],
    ['sku', 'SKU'],
    ['qty', 'Qty Sold'],
    ['salesLabel', 'Sales'],
    ['costLabel', 'Cost'],
    ['profitLabel', 'Profit']
];

const CUSTOMER_COLUMNS = [
    ['customer', 'Customer'],
    ['orders', 'Orders'],
    ['totalLabel', 'Total Purchases']
];

exports.sales = async (req, res) => {
    try {
        const { from, to } = parseRange(req.query);
        res.status(200).json(await buildSalesReport(from, to, await activeShopId()));
    } catch (error) {
        res.status(500).json({ message: 'Error fetching sales report', error: error.message });
    }
};

exports.profit = async (req, res) => {
    try {
        const shopId = await activeShopId();
        const { from, to } = parseRange(req.query);
        const [lines, expenseTotal] = await Promise.all([
            loadSoldLines(from, to, shopId),
            Expense.sum('amount', { where: { ShopId: shopId, spentOn: { [Op.between]: [from, to] } } })
        ]);
        const map = {};
        (lines || []).forEach((line) => {
            const id = line.productId || line.title;
            if (!map[id]) {
                map[id] = { product: line.title, sku: line.sku || '-', qty: 0, sales: 0, cost: 0 };
            }
            map[id].qty += toNum(line.qty);
            map[id].sales += toNum(line.total);
            map[id].cost += toNum(line.cost);
        });
        const rows = Object.values(map).map((row) => ({
            ...row,
            qty: Number(row.qty.toFixed(2)),
            salesLabel: formatRs(row.sales),
            costLabel: formatRs(row.cost),
            profitLabel: formatRs(row.sales - row.cost)
        })).sort((a, b) => (b.sales - b.cost) - (a.sales - a.cost));
        const grossProfit = rows.reduce((sum, row) => sum + (row.sales - row.cost), 0);
        const expenses = toNum(expenseTotal);
        res.status(200).json({
            columns: PROFIT_COLUMNS,
            rows,
            expenseTotal: expenses,
            grossProfit,
            netProfit: grossProfit - expenses,
            summary: `Gross profit ${formatRs(grossProfit)} · Shop expenses ${formatRs(expenses)} · Net profit ${formatRs(grossProfit - expenses)}`
        });
    } catch (error) {
        res.status(500).json({ message: 'Error fetching profit report', error: error.message });
    }
};

exports.customers = async (req, res) => {
    try {
        const shopId = await activeShopId();
        const { from, to } = parseRange(req.query);
        const where = { ShopId: shopId, ...createdBetween(from, to) };
        const [wholesale, retail] = await Promise.all([
            WholesaleOrder.findAll({ where }),
            RetailBill.findAll({ where })
        ]);
        const map = {};
        [...wholesale, ...retail].forEach((row) => {
            const name = row.customerName || 'Walk-in Customer';
            if (!map[name]) map[name] = { customer: name, orders: 0, total: 0 };
            map[name].orders += 1;
            map[name].total += toNum(row.grandTotal);
        });
        const rows = Object.values(map)
            .sort((a, b) => b.total - a.total)
            .map((row) => ({ ...row, totalLabel: formatRs(row.total) }));
        res.status(200).json({ columns: CUSTOMER_COLUMNS, rows });
    } catch (error) {
        res.status(500).json({ message: 'Error fetching customer report', error: error.message });
    }
};

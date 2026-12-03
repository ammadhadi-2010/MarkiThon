const { parseRange } = require('../../utils/dateRange');
const { sendCsv } = require('../../utils/csvExport');
const { csvFromColumns } = require('../../utils/reports/display');
const { buildSalesReport, csvSalesRows } = require('../../utils/reports/salesTable');
const { csvExpenseRows } = require('../../utils/reports/expenseRows');
const { activeShopId } = require('../../utils/shopScope');
const salesList = require('./salesList');
const stockList = require('./stockList');
const opsList = require('./opsList');

function asJson(handler, req) {
    return new Promise((resolve, reject) => {
        const res = {
            status() { return this; },
            json: (body) => resolve(body)
        };
        handler(req, res).catch(reject);
    });
}

async function rowsFor(type, req) {
    const shopId = await activeShopId();
    const { from, to } = parseRange(req.query);
    if (type === 'sales') {
        const data = await buildSalesReport(from, to, shopId);
        return csvSalesRows(data.rows);
    }
    const handlers = {
        purchases: stockList.purchases,
        stock: stockList.stock,
        profit: salesList.profit,
        'low-stock': stockList.lowStock,
        customers: salesList.customers,
        suppliers: opsList.suppliers,
        expenses: opsList.expenses
    };
    const handler = handlers[type] || stockList.purchases;
    const data = await asJson(handler, req);
    if (type === 'expenses') return csvExpenseRows(data.rows);
    return csvFromColumns(data.columns, data.rows);
}

exports.exportReport = async (req, res) => {
    try {
        const type = String(req.query.type || 'sales');
        const rows = await rowsFor(type, req);
        sendCsv(res, `${type}-report.csv`, rows);
    } catch (error) {
        res.status(500).json({ message: 'Error exporting report', error: error.message });
    }
};

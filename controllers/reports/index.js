const salesList = require('./salesList');
const stockList = require('./stockList');
const opsList = require('./opsList');
const { exportReport } = require('./export');

module.exports = {
    sales: salesList.sales,
    profit: salesList.profit,
    customers: salesList.customers,
    purchases: stockList.purchases,
    stock: stockList.stock,
    lowStock: stockList.lowStock,
    expenses: opsList.expenses,
    suppliers: opsList.suppliers,
    exportReport
};

const { Op } = require('sequelize');
const Expense = require('../../models/Expense');
const Supplier = require('../../models/Supplier');
const SupplierLedger = require('../../models/SupplierLedger');
const { toNum } = require('../../utils/profit');
const { parseRange } = require('../../utils/dateRange');
const { formatRs } = require('../../utils/reports/display');
const { EXPENSE_COLUMNS, mapExpenseRows } = require('../../utils/reports/expenseRows');
const { activeShopId } = require('../../utils/shopScope');

const SUPPLIER_COLUMNS = [
    ['name', 'Supplier'],
    ['phone', 'Phone'],
    ['purchasesLabel', 'Purchases'],
    ['paidLabel', 'Paid'],
    ['payableLabel', 'Balance Payable']
];

exports.expenses = async (req, res) => {
    try {
        const shopId = await activeShopId();
        const { from, to } = parseRange(req.query);
        const rows = await Expense.findAll({
            where: { ShopId: shopId, spentOn: { [Op.between]: [from, to] } },
            order: [['spentOn', 'DESC']]
        });
        const mapped = mapExpenseRows(rows);
        const total = mapped.reduce((sum, row) => sum + toNum(row.amount), 0);
        res.status(200).json({
            from,
            to,
            total,
            columns: EXPENSE_COLUMNS,
            rows: mapped,
            summary: `Total expenses in range: ${formatRs(total)}`
        });
    } catch (error) {
        res.status(500).json({ message: 'Error fetching expense report', error: error.message });
    }
};

exports.suppliers = async (req, res) => {
    try {
        const shopId = await activeShopId();
        const [suppliers, ledger] = await Promise.all([
            Supplier.findAll({ where: { ShopId: shopId }, order: [['name', 'ASC']] }),
            SupplierLedger.findAll({ where: { ShopId: shopId } })
        ]);
        const totals = {};
        ledger.forEach((row) => {
            const id = row.supplierId;
            if (!totals[id]) totals[id] = { purchases: 0, paid: 0 };
            const amount = toNum(row.amount);
            if (row.type === 'PAYMENT') totals[id].paid += amount;
            else totals[id].purchases += amount;
        });
        const rows = suppliers.map((s) => {
            const t = totals[s.id] || { purchases: 0, paid: 0 };
            const payable = Math.max(t.purchases - t.paid, 0);
            return {
                id: s.id,
                name: s.name,
                phone: s.phone || '-',
                purchasesLabel: formatRs(t.purchases),
                paidLabel: formatRs(t.paid),
                payableLabel: formatRs(payable)
            };
        });
        res.status(200).json({ columns: SUPPLIER_COLUMNS, rows });
    } catch (error) {
        res.status(500).json({ message: 'Error fetching supplier report', error: error.message });
    }
};

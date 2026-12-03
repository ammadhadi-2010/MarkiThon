const { formatRs, formatLocalDate } = require('./display');
const { toNum } = require('../profit');

const EXPENSE_COLUMNS = [
    ['dateLabel', 'Date'],
    ['title', 'Title / Reason'],
    ['category', 'Category'],
    ['staff', 'Staff Member'],
    ['amountLabel', 'Amount (Rs.)']
];

function mapExpenseRow(row) {
    const amount = toNum(row.amount);
    return {
        date: row.spentOn || row.date,
        dateLabel: formatLocalDate(row.spentOn || row.date),
        title: row.title,
        category: row.category,
        staff: row.staffName || row.staff || '-',
        amount,
        amountLabel: formatRs(amount)
    };
}

function mapExpenseRows(list) {
    return (list || []).map(mapExpenseRow);
}

function csvExpenseRows(rows) {
    return (rows || []).map((row) => ({
        Date: row.dateLabel,
        'Title / Reason': row.title,
        Category: row.category,
        'Staff Member': row.staff,
        'Amount (Rs.)': row.amountLabel
    }));
}

module.exports = { EXPENSE_COLUMNS, mapExpenseRows, csvExpenseRows };

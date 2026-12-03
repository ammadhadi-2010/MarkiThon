const Product = require('../../models/Product');
const StockHistory = require('../../models/StockHistory');
const { toNum } = require('../../utils/profit');
const { parseRange, datedBetween } = require('../../utils/dateRange');
const { formatRs, formatLocalDate } = require('../../utils/reports/display');
const { activeShopId } = require('../../utils/shopScope');

const PURCHASE_COLUMNS = [
    ['dateLabel', 'Date'],
    ['product', 'Product'],
    ['sku', 'SKU'],
    ['qty', 'Quantity'],
    ['unit', 'Unit'],
    ['amountLabel', 'Estimated Amount'],
    ['ref', 'Reference']
];

const STOCK_COLUMNS = [
    ['title', 'Product'],
    ['sku', 'SKU'],
    ['stockLabel', 'On Hand'],
    ['unit', 'Unit'],
    ['valueLabel', 'Stock Value']
];

const LOW_COLUMNS = [
    ['title', 'Product'],
    ['sku', 'SKU'],
    ['stockLabel', 'On Hand'],
    ['minLabel', 'Reorder At'],
    ['unit', 'Unit']
];

async function shopProducts(shopId) {
    return Product.findAll({ where: { ShopId: shopId }, order: [['title', 'ASC']] });
}

function productMap(products) {
    const map = {};
    products.forEach((p) => { map[p.id] = p; });
    return map;
}

exports.purchases = async (req, res) => {
    try {
        const shopId = await activeShopId();
        const { from, to } = parseRange(req.query);
        const [logs, products] = await Promise.all([
            StockHistory.findAll({
                where: { type: 'Purchase', ShopId: shopId, ...datedBetween(from, to) },
                order: [['date', 'DESC']]
            }),
            shopProducts(shopId)
        ]);
        const byId = productMap(products);
        const rows = logs.map((log) => {
            const product = byId[log.ProductId || log.productId] || {};
            const qty = Math.abs(toNum(log.quantityChange ?? log.quantity));
            const amount = qty * toNum(product.purchasePrice);
            return {
                dateLabel: formatLocalDate(log.date),
                product: product.title || 'Product',
                sku: product.sku || '-',
                qty,
                unit: log.unit || product.stockUnit || 'Meter',
                amountLabel: formatRs(amount),
                ref: log.referenceNumber || log.ref || '-'
            };
        });
        res.status(200).json({ columns: PURCHASE_COLUMNS, rows });
    } catch (error) {
        res.status(500).json({ message: 'Error fetching purchase report', error: error.message });
    }
};

exports.stock = async (req, res) => {
    try {
        const products = await shopProducts(await activeShopId());
        const rows = products.map((p) => {
            const stock = toNum(p.stockMeters);
            const value = stock * toNum(p.purchasePrice);
            return {
                title: p.title,
                sku: p.sku || '-',
                stock,
                stockLabel: String(stock),
                unit: p.stockUnit || 'Meter',
                value,
                valueLabel: formatRs(value)
            };
        });
        const totalValue = rows.reduce((sum, row) => sum + row.value, 0);
        res.status(200).json({
            columns: STOCK_COLUMNS,
            rows,
            totalValue,
            summary: `Total stock value: ${formatRs(totalValue)}`
        });
    } catch (error) {
        res.status(500).json({ message: 'Error fetching stock report', error: error.message });
    }
};

exports.lowStock = async (req, res) => {
    try {
        const products = await shopProducts(await activeShopId());
        const rows = products
            .filter((p) => toNum(p.stockMeters) <= Math.max(toNum(p.minWholesaleQty), 1))
            .map((p) => ({
                title: p.title,
                sku: p.sku || '-',
                stock: toNum(p.stockMeters),
                stockLabel: String(toNum(p.stockMeters)),
                minQty: toNum(p.minWholesaleQty),
                minLabel: String(toNum(p.minWholesaleQty)),
                unit: p.stockUnit || 'Meter'
            }));
        res.status(200).json({
            columns: LOW_COLUMNS,
            rows,
            summary: rows.length ? `${rows.length} product(s) at or below reorder level.` : 'No low-stock products.'
        });
    } catch (error) {
        res.status(500).json({ message: 'Error fetching low stock report', error: error.message });
    }
};

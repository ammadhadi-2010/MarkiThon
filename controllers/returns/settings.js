const ReturnSetting = require('../../models/ReturnSetting');
const { activeShopId } = require('../../utils/shopScope');

const DEFAULT_REASONS = [
    'Damaged',
    'Wrong size / color',
    'Customer changed mind',
    'Excess purchase',
    'Other'
];

function parseReasons(raw) {
    try {
        const list = JSON.parse(raw || '[]');
        if (Array.isArray(list) && list.length) {
            return list.map((item) => String(item || '').trim()).filter(Boolean);
        }
    } catch (error) { /* use defaults */ }
    return DEFAULT_REASONS.slice();
}

function serializeSettings(row) {
    const json = row && row.toJSON ? row.toJSON() : (row || {});
    return {
        autoRestock: json.autoRestock !== false,
        requireBillNo: Boolean(json.requireBillNo),
        printOnSave: Boolean(json.printOnSave),
        defaultRefund: json.defaultRefund || 'Cash',
        reasons: parseReasons(json.reasons)
    };
}

async function loadReturnSettings(shopId) {
    const ShopId = shopId || await activeShopId();
    let row = await ReturnSetting.findOne({ where: { ShopId } });
    if (!row) {
        row = await ReturnSetting.create({
            ShopId,
            reasons: JSON.stringify(DEFAULT_REASONS)
        });
    }
    return { row, settings: serializeSettings(row) };
}

exports.getReturnSettings = async (req, res) => {
    try {
        const data = await loadReturnSettings();
        res.status(200).json(data.settings);
    } catch (error) {
        res.status(500).json({ message: 'Could not load return settings.' });
    }
};

exports.saveReturnSettings = async (req, res) => {
    try {
        const body = req.body || {};
        const { row } = await loadReturnSettings();
        const reasons = Array.isArray(body.reasons)
            ? body.reasons.map((item) => String(item || '').trim()).filter(Boolean)
            : parseReasons(row.reasons);
        await row.update({
            autoRestock: body.autoRestock !== false && body.autoRestock !== 'false',
            requireBillNo: Boolean(body.requireBillNo),
            printOnSave: Boolean(body.printOnSave),
            defaultRefund: String(body.defaultRefund || 'Cash').trim() || 'Cash',
            reasons: JSON.stringify(reasons.length ? reasons : DEFAULT_REASONS)
        });
        res.status(200).json({ message: 'Return settings saved.', settings: serializeSettings(row) });
    } catch (error) {
        res.status(500).json({ message: 'Could not save return settings.' });
    }
};

exports.loadReturnSettings = loadReturnSettings;
exports.serializeSettings = serializeSettings;
exports.parseReasons = parseReasons;

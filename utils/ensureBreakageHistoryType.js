async function ensureBreakageHistoryType(sequelize) {
    try {
        await sequelize.query(
            'ALTER TYPE "enum_StockHistories_type" ADD VALUE IF NOT EXISTS \'Breakage\''
        );
    } catch (error) {
        /* enum is created on first sync when Breakage is included */
    }
}

module.exports = { ensureBreakageHistoryType };

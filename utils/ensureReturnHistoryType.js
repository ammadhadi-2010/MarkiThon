async function ensureReturnHistoryType(sequelize) {
    try {
        await sequelize.query(
            'ALTER TYPE "enum_StockHistories_type" ADD VALUE IF NOT EXISTS \'Return\''
        );
    } catch (error) {
        /* type is created on first sync with Return included */
    }
}

module.exports = { ensureReturnHistoryType };

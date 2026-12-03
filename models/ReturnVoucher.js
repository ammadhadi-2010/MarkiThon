const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const ReturnVoucher = sequelize.define('ReturnVoucher', {
    id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
    },
    voucherNo: { type: DataTypes.STRING, allowNull: false },
    returnedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    customerName: { type: DataTypes.STRING, defaultValue: 'Walk-in Customer' },
    customerPhone: { type: DataTypes.STRING },
    originalBillNo: { type: DataTypes.STRING },
    originalBillId: { type: DataTypes.INTEGER, allowNull: true },
    reason: { type: DataTypes.STRING, defaultValue: 'Customer return' },
    refundMethod: { type: DataTypes.STRING, defaultValue: 'Cash' },
    refundAmount: { type: DataTypes.FLOAT, defaultValue: 0 },
    restocked: { type: DataTypes.BOOLEAN, defaultValue: true },
    notes: { type: DataTypes.TEXT },
    ShopId: { type: DataTypes.INTEGER, defaultValue: 1 }
});

module.exports = ReturnVoucher;

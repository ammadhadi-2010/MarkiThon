const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const ReturnSetting = sequelize.define('ReturnSetting', {
    ShopId: { type: DataTypes.INTEGER, allowNull: false, unique: true },
    autoRestock: { type: DataTypes.BOOLEAN, defaultValue: true },
    requireBillNo: { type: DataTypes.BOOLEAN, defaultValue: false },
    printOnSave: { type: DataTypes.BOOLEAN, defaultValue: false },
    defaultRefund: { type: DataTypes.STRING, defaultValue: 'Cash' },
    reasons: {
        type: DataTypes.TEXT,
        defaultValue: '["Damaged","Wrong size / color","Customer changed mind","Excess purchase","Other"]'
    }
});

module.exports = ReturnSetting;

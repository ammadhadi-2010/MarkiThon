const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const ReturnVoucher = require('./ReturnVoucher');
const Product = require('./Product');

const ReturnVoucherItem = sequelize.define('ReturnVoucherItem', {
    ReturnVoucherId: { type: DataTypes.UUID, allowNull: false },
    ProductId: { type: DataTypes.UUID, allowNull: false },
    title: { type: DataTypes.STRING },
    sku: { type: DataTypes.STRING },
    color: { type: DataTypes.STRING },
    design: { type: DataTypes.STRING },
    size: { type: DataTypes.STRING },
    quantity: { type: DataTypes.FLOAT, allowNull: false },
    rate: { type: DataTypes.FLOAT, defaultValue: 0 },
    total: { type: DataTypes.FLOAT, defaultValue: 0 },
    sellUnit: { type: DataTypes.STRING, defaultValue: 'Meter' }
});

ReturnVoucher.hasMany(ReturnVoucherItem, { foreignKey: 'ReturnVoucherId', as: 'items' });
ReturnVoucherItem.belongsTo(ReturnVoucher, { foreignKey: 'ReturnVoucherId' });
ReturnVoucherItem.belongsTo(Product, { foreignKey: 'ProductId' });

module.exports = ReturnVoucherItem;

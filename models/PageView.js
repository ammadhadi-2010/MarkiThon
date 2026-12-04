const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const PageView = sequelize.define('PageView', {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    accountKind: { type: DataTypes.STRING, allowNull: false },
    accountId: { type: DataTypes.STRING, allowNull: false },
    email: { type: DataTypes.STRING, allowNull: false, defaultValue: '' },
    pageKind: { type: DataTypes.STRING, allowNull: false },
    path: { type: DataTypes.STRING, allowNull: false, defaultValue: '' },
    shopId: { type: DataTypes.INTEGER, allowNull: true },
    shopName: { type: DataTypes.STRING, allowNull: false, defaultValue: '' },
    productId: { type: DataTypes.STRING, allowNull: false, defaultValue: '' },
    productTitle: { type: DataTypes.STRING, allowNull: false, defaultValue: '' },
    categorySlug: { type: DataTypes.STRING, allowNull: false, defaultValue: '' },
    seconds: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    startedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    lastPingAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW }
});

module.exports = PageView;

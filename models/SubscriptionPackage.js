const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const SubscriptionPackage = sequelize.define('SubscriptionPackage', {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    name: { type: DataTypes.STRING, allowNull: false },
    durationDays: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 30 },
    price: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
    description: { type: DataTypes.TEXT, allowNull: true },
    isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true }
});

module.exports = SubscriptionPackage;

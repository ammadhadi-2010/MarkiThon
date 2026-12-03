const { DataTypes } = require('sequelize');
const sequelize = require('../../config/database');

const SubscriptionPlan = sequelize.define('SubscriptionPlan', {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    planKey: { type: DataTypes.STRING, allowNull: false, unique: true },
    label: { type: DataTypes.STRING, allowNull: false },
    icon: { type: DataTypes.STRING, allowNull: false, defaultValue: '📦' },
    monthlyPrice: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
    yearlyPrice: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
    productLimit: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    orderLimit: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    popular: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    features: { type: DataTypes.JSON, allowNull: false, defaultValue: [] },
    sortOrder: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 }
});

module.exports = SubscriptionPlan;

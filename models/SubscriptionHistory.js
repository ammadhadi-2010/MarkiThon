const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const SubscriptionHistory = sequelize.define('SubscriptionHistory', {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    shopId: { type: DataTypes.INTEGER, allowNull: false },
    packageId: { type: DataTypes.INTEGER, allowNull: true },
    packageName: { type: DataTypes.STRING, allowNull: true },
    actionType: {
        type: DataTypes.STRING,
        allowNull: false,
        validate: { isIn: [['assigned', 'renewed', 'extended', 'expired', 'changed']] }
    },
    previousEndDate: { type: DataTypes.DATE, allowNull: true },
    newEndDate: { type: DataTypes.DATE, allowNull: true },
    amountPaid: { type: DataTypes.DECIMAL(12, 2), allowNull: true, defaultValue: 0 },
    paymentStatus: { type: DataTypes.STRING, allowNull: true },
    notes: { type: DataTypes.TEXT, allowNull: true },
    performedBy: { type: DataTypes.STRING, allowNull: true }
});

module.exports = SubscriptionHistory;

const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const LoginEvent = sequelize.define('LoginEvent', {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    accountKind: { type: DataTypes.STRING, allowNull: false },
    accountId: { type: DataTypes.STRING, allowNull: false },
    email: { type: DataTypes.STRING, allowNull: false, defaultValue: '' },
    source: { type: DataTypes.STRING, allowNull: false, defaultValue: 'email' },
    referralCode: { type: DataTypes.STRING, allowNull: false, defaultValue: '' },
    vendorId: { type: DataTypes.UUID, allowNull: true },
    sourceShopId: { type: DataTypes.INTEGER, allowNull: true }
});

module.exports = LoginEvent;

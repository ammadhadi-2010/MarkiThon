const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const BuyerAccount = sequelize.define('BuyerAccount', {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    role: { type: DataTypes.STRING, allowNull: false, defaultValue: 'buyer' },
    name: { type: DataTypes.STRING, allowNull: false },
    email: { type: DataTypes.STRING, unique: true },
    phone: { type: DataTypes.STRING, unique: true },
    password: { type: DataTypes.STRING },
    hasLocalPassword: { type: DataTypes.BOOLEAN, allowNull: true },
    authProvider: { type: DataTypes.STRING, allowNull: false, defaultValue: 'email' },
    googleSub: { type: DataTypes.STRING, unique: true },
    preferences: { type: DataTypes.JSON, defaultValue: {} },
    accountKind: { type: DataTypes.STRING, allowNull: false, defaultValue: 'customer' },
    lastLoginAt: { type: DataTypes.DATE, allowNull: true },
    loginCount: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    referredByVendorId: { type: DataTypes.UUID, allowNull: true },
    referredByCode: { type: DataTypes.STRING, allowNull: true },
    sourceShopId: { type: DataTypes.INTEGER, allowNull: true }
});

function forceBuyerRole(row) {
    row.role = 'buyer';
    row.accountKind = 'customer';
}

BuyerAccount.beforeCreate(forceBuyerRole);
BuyerAccount.beforeUpdate(forceBuyerRole);

module.exports = BuyerAccount;

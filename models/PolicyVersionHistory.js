const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const PolicyVersionHistory = sequelize.define('PolicyVersionHistory', {
    policyId: { type: DataTypes.INTEGER, allowNull: false },
    slug: { type: DataTypes.STRING, allowNull: false },
    title: { type: DataTypes.STRING, allowNull: false },
    content: { type: DataTypes.TEXT, allowNull: false },
    version: { type: DataTypes.STRING, allowNull: false },
    changeNote: { type: DataTypes.STRING, allowNull: true },
    updatedBy: { type: DataTypes.STRING, allowNull: true }
}, {
    updatedAt: false,
    indexes: [{ fields: ['policyId'] }, { fields: ['slug'] }]
});

module.exports = PolicyVersionHistory;

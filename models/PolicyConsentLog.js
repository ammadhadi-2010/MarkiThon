const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const PolicyConsentLog = sequelize.define('PolicyConsentLog', {
    userId: { type: DataTypes.STRING, allowNull: true },
    shopId: { type: DataTypes.INTEGER, allowNull: true },
    userRole: { type: DataTypes.STRING, allowNull: true },
    policySlug: { type: DataTypes.STRING, allowNull: false },
    policyVersion: { type: DataTypes.STRING, allowNull: false },
    ipAddress: { type: DataTypes.STRING, allowNull: true },
    acceptedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW }
}, {
    updatedAt: false,
    indexes: [
        { fields: ['userId', 'policySlug', 'policyVersion'] },
        { fields: ['shopId'] },
        { fields: ['policySlug'] }
    ]
});

module.exports = PolicyConsentLog;

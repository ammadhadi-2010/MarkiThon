const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const PlatformPolicy = sequelize.define('PlatformPolicy', {
    slug: { type: DataTypes.STRING, allowNull: false, unique: true },
    title: { type: DataTypes.STRING, allowNull: false },
    audience: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: 'all'
    },
    content: { type: DataTypes.TEXT, allowNull: false },
    version: { type: DataTypes.STRING, allowNull: false, defaultValue: '1.0' },
    status: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: 'draft'
    },
    effectiveDate: { type: DataTypes.DATE, allowNull: true },
    forceReacceptance: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false
    }
});

module.exports = PlatformPolicy;

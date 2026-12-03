const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const BroadcastGroup = sequelize.define('BroadcastGroup', {
    name: { type: DataTypes.STRING, allowNull: false },
    description: { type: DataTypes.TEXT, allowNull: true },
    createdBy: { type: DataTypes.STRING, allowNull: true }
});

module.exports = BroadcastGroup;

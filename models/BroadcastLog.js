const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const BroadcastLog = sequelize.define('BroadcastLog', {
    channel: { type: DataTypes.STRING, allowNull: false },
    senderIdentifier: { type: DataTypes.STRING, allowNull: true },
    groupId: { type: DataTypes.INTEGER, allowNull: true },
    recipientCount: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    subject: { type: DataTypes.STRING, allowNull: true },
    message: { type: DataTypes.TEXT, allowNull: false },
    status: { type: DataTypes.STRING, allowNull: false, defaultValue: 'queued' },
    sentBy: { type: DataTypes.STRING, allowNull: true },
    meta: { type: DataTypes.JSON, allowNull: true }
});

module.exports = BroadcastLog;

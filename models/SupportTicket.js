const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const SupportTicket = sequelize.define('SupportTicket', {
    id: { type: DataTypes.STRING, primaryKey: true },
    number: { type: DataTypes.STRING, allowNull: false },
    type: { type: DataTypes.STRING, allowNull: false, defaultValue: 'Customer' },
    subject: { type: DataTypes.STRING, allowNull: false },
    fromName: { type: DataTypes.STRING, allowNull: false },
    phone: { type: DataTypes.STRING, allowNull: true },
    target: { type: DataTypes.STRING, allowNull: true },
    orderNumber: { type: DataTypes.STRING, allowNull: true },
    priority: { type: DataTypes.STRING, allowNull: false, defaultValue: 'Medium' },
    status: { type: DataTypes.STRING, allowNull: false, defaultValue: 'Pending' },
    assignee: { type: DataTypes.STRING, allowNull: true },
    messages: { type: DataTypes.JSON, allowNull: false, defaultValue: [] }
}, {
    indexes: [
        { fields: ['status'] },
        { fields: ['type'] },
        { fields: ['number'] }
    ]
});

module.exports = SupportTicket;

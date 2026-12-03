const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const BroadcastGroupMember = sequelize.define('BroadcastGroupMember', {
    groupId: { type: DataTypes.INTEGER, allowNull: false },
    shopId: { type: DataTypes.INTEGER, allowNull: false },
    shopName: { type: DataTypes.STRING, allowNull: true },
    ownerName: { type: DataTypes.STRING, allowNull: true },
    phone: { type: DataTypes.STRING, allowNull: true },
    email: { type: DataTypes.STRING, allowNull: true }
}, {
    indexes: [
        { unique: true, fields: ['groupId', 'shopId'] },
        { fields: ['shopId'] }
    ]
});

module.exports = BroadcastGroupMember;

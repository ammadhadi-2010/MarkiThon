const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Shop = sequelize.define('Shop', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false
  },
  subdomain: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true
  },
  ownerName: {
    type: DataTypes.STRING,
    allowNull: false
  },
  phone: {
    type: DataTypes.STRING,
    allowNull: false
  },
  address: {
    type: DataTypes.TEXT
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  },
  packageId: { type: DataTypes.INTEGER, allowNull: true },
  subscriptionPlan: { type: DataTypes.STRING, defaultValue: 'Basic' },
  subscriptionStartDate: { type: DataTypes.DATE, allowNull: true },
  subscriptionEndDate: { type: DataTypes.DATE, allowNull: true },
  subscriptionStatus: { type: DataTypes.STRING, defaultValue: 'active' },
  renewalStatus: { type: DataTypes.STRING, defaultValue: 'none' }
}, {
  timestamps: true
});

module.exports = Shop;
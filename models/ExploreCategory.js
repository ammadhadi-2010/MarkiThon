const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const ExploreCategory = sequelize.define('ExploreCategory', {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    name: {
        type: DataTypes.STRING,
        allowNull: false,
        validate: {
            notEmpty: { msg: 'Enter a category name.' },
            len: { args: [1, 80], msg: 'Use a category name up to 80 characters.' }
        }
    },
    slug: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true
    },
    imageurl: { type: DataTypes.TEXT, allowNull: true },
    sortOrder: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    isFeaturedOnHome: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    sourceType: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: 'custom',
        validate: { isIn: [['category', 'subcategory', 'custom']] }
    },
    categoryId: { type: DataTypes.STRING, allowNull: true },
    subcategoryId: { type: DataTypes.STRING, allowNull: true },
    parentPath: { type: DataTypes.STRING, allowNull: true }
});

module.exports = ExploreCategory;

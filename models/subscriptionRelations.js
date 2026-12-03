const SubscriptionPackage = require('./SubscriptionPackage');
const SubscriptionHistory = require('./SubscriptionHistory');
const ShopSubscription = require('./ShopSubscription');
const Shop = require('./Shop');

ShopSubscription.belongsTo(SubscriptionPackage, {
    foreignKey: 'packageId',
    as: 'package'
});
SubscriptionPackage.hasMany(ShopSubscription, {
    foreignKey: 'packageId',
    as: 'shopSubscriptions'
});

Shop.belongsTo(SubscriptionPackage, {
    foreignKey: 'packageId',
    as: 'package'
});

SubscriptionHistory.belongsTo(SubscriptionPackage, {
    foreignKey: 'packageId',
    as: 'package'
});

module.exports = {
    SubscriptionPackage,
    SubscriptionHistory,
    ShopSubscription,
    Shop
};

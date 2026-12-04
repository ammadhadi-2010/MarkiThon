const BuyerAccount = require('../models/BuyerAccount');
const { applyBuyerAttribution } = require('./buyerAttribution');
const { realPhone } = require('./shopDisplay');

async function stampBuyerFromOrder(buyerId, shopId, body, phone) {
    if (!buyerId) return;
    const buyer = await BuyerAccount.findByPk(buyerId);
    if (!buyer) return;
    await applyBuyerAttribution(buyer, {
        referralCode: String((body && body.referralCode) || '').trim(),
        sourceShopId: shopId
    });
    const saved = realPhone(phone || (body && body.customerPhone));
    if (saved && !realPhone(buyer.phone)) buyer.phone = saved;
    const city = String((body && body.city) || '').trim();
    if (city) {
        buyer.set('preferences', Object.assign({}, buyer.preferences || {}, { city }));
        buyer.changed('preferences', true);
    }
    await buyer.save();
}

module.exports = { stampBuyerFromOrder };

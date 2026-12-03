const ShopDigitalSetup = require('../models/ShopDigitalSetup');
const { packHomeSections } = require('../utils/storeHomeSections');
const { activeShopId } = require('../utils/shopScope');

async function loadDigital() {
    const shopId = await activeShopId();
    const [row] = await ShopDigitalSetup.findOrCreate({
        where: { ShopId: shopId },
        defaults: { ShopId: shopId }
    });
    return row;
}

async function getHome(req, res) {
    try {
        const row = await loadDigital();
        res.json({ homeSections: packHomeSections(row.homeSections) });
    } catch (error) {
        res.status(500).json({ message: 'Could not load homepage control.' });
    }
}

async function putHome(req, res) {
    try {
        const next = packHomeSections(req.body || {});
        const row = await loadDigital();
        row.homeSections = next;
        await row.save();
        res.json({ message: 'Homepage control saved.', homeSections: next });
    } catch (error) {
        res.status(500).json({ message: 'Could not save homepage control.' });
    }
}

module.exports = { getHome, putHome };

#!/usr/bin/env node
/**
 * Dry-run: node scripts/cleanupAmmadAccounts.js
 * Apply:   node scripts/cleanupAmmadAccounts.js --apply
 *
 * Removes Ammad shopkeeper/buyer rows. Never deletes
 * markithon.official@gmail.com from admin JSON. Drops that
 * email from VendorAccounts so it cannot log in as a shop.
 */
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const { Op } = require('sequelize');
const sequelize = require('../config/database');
const VendorAccount = require('../models/VendorAccount');
const BuyerAccount = require('../models/BuyerAccount');
const Shop = require('../models/Shop');
const ShopProfile = require('../models/ShopProfile');
const { isPlatformAdminEmail } = require('../utils/platformEmails');
const { ensureOfficialAdmin } = require('../utils/admin/authStore');

const APPLY = process.argv.includes('--apply');
const KEEP_SHOP_ID = 1;
const AMMAD = { [Op.iLike]: '%ammad%' };

function log(title, rows) {
    console.log('\n[' + title + '] ' + rows.length);
    rows.forEach((row) => console.log(' ', JSON.stringify(row)));
}

async function main() {
    await sequelize.authenticate();
    await ensureOfficialAdmin();
    console.log(APPLY ? 'APPLY mode: records will be deleted.' : 'DRY RUN: pass --apply to delete.');

    const vendors = await VendorAccount.findAll();
    const vendorHits = vendors.filter((row) => {
        const blob = [row.email, row.ownerName, row.shopName, row.shopkeeperId].join(' ').toLowerCase();
        return blob.includes('ammad') || isPlatformAdminEmail(row.email);
    });
    log('VendorAccounts to remove', vendorHits.map((row) => ({
        id: row.id, email: row.email, shopName: row.shopName, ownerName: row.ownerName, shopId: row.shopId
    })));

    const buyers = await BuyerAccount.findAll({
        where: { [Op.or]: [{ email: AMMAD }, { name: AMMAD }] }
    });
    const buyerHits = buyers.filter((row) => !isPlatformAdminEmail(row.email));
    log('BuyerAccounts to remove', buyerHits.map((row) => ({
        id: row.id, email: row.email, name: row.name
    })));

    let shops = [];
    try {
        shops = await Shop.findAll({
            where: { [Op.or]: [{ name: AMMAD }, { ownerName: AMMAD }, { subdomain: AMMAD }] }
        });
    } catch (error) {
        console.warn('[Shops] skipped:', error.message);
    }
    log('Shops (UUID) matching Ammad — listed only, not deleted', shops.map((row) => ({
        id: row.id, name: row.name, ownerName: row.ownerName, subdomain: row.subdomain
    })));

    const profiles = await ShopProfile.findAll({
        where: { [Op.or]: [{ shopName: AMMAD }, { ownerName: AMMAD }, { emailAddress: AMMAD }] }
    });
    const profileHits = profiles.filter((row) => Number(row.ShopId) !== KEEP_SHOP_ID);
    log('ShopProfiles matching Ammad except ShopId=1 — listed only', profileHits.map((row) => ({
        ShopId: row.ShopId, shopName: row.shopName, ownerName: row.ownerName, emailAddress: row.emailAddress
    })));

    if (!APPLY) {
        console.log('\nNo rows deleted. Re-run with --apply after reviewing the lists.');
        await sequelize.close();
        return;
    }

    for (const row of vendorHits) await row.destroy();
    for (const row of buyerHits) await row.destroy();
    console.log('\nDeleted', vendorHits.length, 'vendors and', buyerHits.length, 'buyers.');
    console.log('Kept ShopProfile ShopId=1 and markithon.official@gmail.com as admin.');
    await sequelize.close();
}

main().catch((error) => {
    console.error('[cleanup:ammad] Failed:', error.message || error);
    process.exit(1);
});

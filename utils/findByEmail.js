const { fn, col, where } = require('sequelize');
const { cleanEmail } = require('./authCrypto');

function lowerEmailWhere(email) {
    return where(fn('lower', col('email')), cleanEmail(email));
}

async function findByEmail(Model, email) {
    const value = cleanEmail(email);
    if (!value) return null;
    return Model.findOne({ where: lowerEmailWhere(value) });
}

module.exports = { findByEmail, lowerEmailWhere };

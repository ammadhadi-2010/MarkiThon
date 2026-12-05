const { matchPassword } = require('./authCrypto');

const GOOGLE_ONLY_MESSAGE = 'Use Continue with Google for this account.';

function passwordHashOf(row) {
    return String((row && (row.password || row.passwordHash)) || '');
}

function hasSavedLocalPassword(row) {
    if (!row) return false;
    const hash = passwordHashOf(row);
    if (!hash) return false;
    if (row.hasLocalPassword === true) return true;
    if (row.hasLocalPassword === false) return false;
    if (row.authProvider === 'google') return false;
    return true;
}

async function emailPasswordResult(row, password) {
    if (!row) return 'missing';
    const hash = passwordHashOf(row);
    if (!hash) {
        return row.authProvider === 'google' ? 'google-only' : 'missing';
    }
    const ok = await matchPassword(String(password || '').trim(), hash);
    if (ok) return 'ok';
    if (hasSavedLocalPassword(row)) return 'bad';
    if (row.authProvider === 'google') return 'google-only';
    return 'bad';
}

module.exports = {
    GOOGLE_ONLY_MESSAGE,
    passwordHashOf,
    hasSavedLocalPassword,
    emailPasswordResult
};

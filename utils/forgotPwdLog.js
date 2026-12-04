const { maskEmail } = require('./maskEmail');

function safeCode(value) {
    return String(value || '').replace(/\s+/g, ' ').trim().slice(0, 80);
}

function safeMessage(value) {
    return String(value || '')
        .replace(/\s+/g, ' ')
        .replace(/pass(word)?[=:].*/i, '[redacted]')
        .trim()
        .slice(0, 180);
}

function logForgotPwd(detail) {
    const row = detail || {};
    const payload = {
        email: maskEmail(row.email),
        matched: Boolean(row.matched),
        mail: row.mail || 'n/a'
    };
    if (row.code) payload.code = safeCode(row.code);
    if (row.message) payload.message = safeMessage(row.message);
    const line = '[forgot-pwd] hit';
    if (row.mail === 'failed' || row.mail === 'error') {
        console.error(line, payload);
        return;
    }
    console.info(line, payload);
}

module.exports = { logForgotPwd };

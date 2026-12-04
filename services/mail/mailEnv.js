const { FRONTEND_URL } = require('../../config/cloudEnv');

function stripEnv(value) {
    return String(value || '').trim().replace(/^["']|["']$/g, '');
}

function envUser() {
    return stripEnv(process.env.EMAIL_USER);
}

function envPass() {
    return stripEnv(process.env.EMAIL_PASS).replace(/\s+/g, '');
}

function envService() {
    return stripEnv(process.env.EMAIL_SERVICE || 'gmail').toLowerCase();
}

function smtpHost() {
    const host = stripEnv(process.env.EMAIL_HOST);
    if (host) return host;
    return envService() === 'gmail' ? 'smtp.gmail.com' : 'smtp.gmail.com';
}

function smtpPort() {
    const raw = Number(process.env.EMAIL_PORT);
    if (Number.isFinite(raw) && raw > 0) return raw;
    return 465;
}

function smtpSecure() {
    if (process.env.EMAIL_SECURE === '0' || process.env.EMAIL_SECURE === 'false') return false;
    if (process.env.EMAIL_SECURE === '1' || process.env.EMAIL_SECURE === 'true') return true;
    return smtpPort() === 465;
}

function smtpReady() {
    return Boolean(envUser() && envPass());
}

function fromAddress() {
    const from = stripEnv(process.env.EMAIL_FROM);
    if (from.includes('@')) return from;
    const user = envUser() || 'noreply@markithon.com';
    return `MarkiThon Marketplace <${user}>`;
}

function replyToAddress() {
    const reply = stripEnv(process.env.EMAIL_REPLY_TO);
    if (reply.includes('@')) return reply;
    const user = envUser();
    return user.includes('@') ? user : undefined;
}

function publicBaseUrl() {
    return String(FRONTEND_URL || 'https://markithon.com').replace(/\/$/, '');
}

function missingMailReason() {
    if (!envUser()) return 'EMAIL_USER is missing';
    if (!envPass()) return 'EMAIL_PASS is missing (use a Gmail App Password, spaces are ignored)';
    return '';
}

function mailHealth() {
    return {
        configured: smtpReady(),
        service: envService(),
        host: smtpHost(),
        port: smtpPort(),
        secure: smtpSecure(),
        userSet: Boolean(envUser()),
        passSet: Boolean(envPass()),
        fromSet: fromAddress().includes('@'),
        publicUrl: publicBaseUrl(),
        reason: smtpReady() ? 'ready' : missingMailReason()
    };
}

function logMailConfig() {
    const snap = mailHealth();
    console.info('[email] config', snap);
    if (!snap.configured) {
        console.error('[email] SMTP not ready:', snap.reason);
    }
}

module.exports = {
    stripEnv,
    envUser,
    envPass,
    envService,
    smtpHost,
    smtpPort,
    smtpSecure,
    smtpReady,
    fromAddress,
    replyToAddress,
    publicBaseUrl,
    mailHealth,
    logMailConfig
};

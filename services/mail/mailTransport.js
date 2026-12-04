const nodemailer = require('nodemailer');
const { maskEmail } = require('../../utils/maskEmail');
const {
    envUser,
    envPass,
    smtpHost,
    smtpPort,
    smtpSecure,
    smtpReady,
    fromAddress,
    replyToAddress,
    mailHealth
} = require('./mailEnv');

function sanitizeError(error) {
    const err = error || {};
    const message = String(err.message || 'smtp_error')
        .replace(envPass() || '___', '[redacted]');
    return {
        code: err.code || '',
        command: err.command || '',
        responseCode: err.responseCode || '',
        response: String(err.response || '').slice(0, 180),
        message: message.slice(0, 180)
    };
}

function createTransport() {
    if (!smtpReady()) return null;
    const port = smtpPort();
    const secure = smtpSecure();
    return nodemailer.createTransport({
        host: smtpHost(),
        port,
        secure,
        requireTLS: !secure && port === 587,
        auth: { user: envUser(), pass: envPass() },
        connectionTimeout: 15000,
        greetingTimeout: 15000,
        socketTimeout: 20000,
        tls: { minVersion: 'TLSv1.2' }
    });
}

async function verifyTransport() {
    const transporter = createTransport();
    if (!transporter) {
        const health = mailHealth();
        console.error('[email] SMTP verify skipped:', health.reason);
        return { ok: false, reason: health.reason || 'not_configured' };
    }
    try {
        await transporter.verify();
        console.info('[email] SMTP verify ok', {
            host: smtpHost(),
            port: smtpPort(),
            secure: smtpSecure()
        });
        return { ok: true };
    } catch (error) {
        const detail = sanitizeError(error);
        console.error('[email] SMTP verify failed', detail);
        return { ok: false, reason: detail.code || detail.message };
    }
}

async function sendMail({ to, subject, html, text }) {
    const email = String(to || '').trim();
    if (!email || !email.includes('@')) {
        console.error('[email] missing recipient');
        return { skipped: true, reason: 'missing_email', code: 'missing_email', message: 'missing recipient' };
    }
    const transporter = createTransport();
    if (!transporter) {
        const health = mailHealth();
        console.error('[email] SMTP not configured:', health.reason, 'to', maskEmail(email));
        return { skipped: true, reason: health.reason || 'not_configured', code: 'not_configured', message: health.reason };
    }
    try {
        const mail = {
            from: fromAddress(),
            to: email,
            subject,
            html,
            text: text || subject,
            envelope: { from: envUser(), to: email }
        };
        const replyTo = replyToAddress();
        if (replyTo) mail.replyTo = replyTo;
        const info = await transporter.sendMail(mail);
        console.info('[email] sent', subject, 'to', maskEmail(email), info.messageId || '');
        return { ok: true, messageId: info.messageId };
    } catch (error) {
        const detail = sanitizeError(error);
        console.error('[email] SMTP failed', Object.assign({
            to: maskEmail(email),
            subject
        }, detail));
        return {
            ok: false,
            reason: detail.code || 'smtp_failed',
            code: detail.code || 'smtp_failed',
            message: detail.message
        };
    }
}

module.exports = {
    createTransport,
    sendMail,
    verifyTransport,
    sanitizeError
};

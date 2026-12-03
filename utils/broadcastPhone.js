function waDigits(value) {
    let digits = String(value || '').replace(/\D/g, '');
    if (!digits) return '';
    if (digits.startsWith('00')) digits = digits.slice(2);
    if (digits.startsWith('0') && digits.length === 11) digits = '92' + digits.slice(1);
    return digits;
}

function waMeLink(phone, message) {
    const to = waDigits(phone);
    if (!to) return '';
    const text = encodeURIComponent(String(message || '').slice(0, 1800));
    return 'https://wa.me/' + to + (text ? '?text=' + text : '');
}

function whatsappApiReady() {
    return Boolean(process.env.WHATSAPP_API_URL && process.env.WHATSAPP_TOKEN);
}

function fromWhatsapp() {
    return String(process.env.WHATSAPP_FROM || process.env.ADMIN_WHATSAPP || '').trim();
}

async function sendWhatsAppApi(phone, message, sender) {
    const to = waDigits(phone);
    if (!to) return { skipped: true, reason: 'missing_phone' };
    if (!whatsappApiReady()) return { skipped: true, reason: 'not_configured' };
    const response = await fetch(process.env.WHATSAPP_API_URL, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: 'Bearer ' + process.env.WHATSAPP_TOKEN
        },
        body: JSON.stringify({
            to,
            text: message,
            from: sender || fromWhatsapp()
        })
    });
    if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        return { ok: false, reason: data.message || 'whatsapp_failed' };
    }
    return { ok: true };
}

module.exports = {
    waDigits,
    waMeLink,
    whatsappApiReady,
    fromWhatsapp,
    sendWhatsAppApi
};

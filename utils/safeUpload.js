const ALLOWED = {
    png: 'image/png',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    webp: 'image/webp'
};
const MAX_BYTES = 2 * 1024 * 1024;

function parseDataImage(raw, maxBytes) {
    const match = String(raw || '').match(
        /^data:(image\/(png|jpeg|jpg|webp));base64,([a-z0-9+/=\s]+)$/i
    );
    if (!match) return null;
    const mime = match[1].toLowerCase();
    const kind = match[2].toLowerCase();
    const ext = kind === 'jpeg' ? 'jpg' : kind;
    if (ALLOWED[ext] !== mime && !(ext === 'jpg' && mime === 'image/jpeg')) return null;
    const buffer = Buffer.from(match[3].replace(/\s/g, ''), 'base64');
    const limit = maxBytes || MAX_BYTES;
    if (!buffer.length || buffer.length > limit) return null;
    return { buffer, ext, mime: ALLOWED[ext] };
}

function safePublicUrl(value, prefix) {
    const url = String(value || '').trim();
    if (!url) return '';
    if (/^https?:\/\//i.test(url)) return url.slice(0, 500);
    const base = String(prefix || '/uploads/').replace(/\/$/, '');
    const re = new RegExp('^' + base.replace(/\//g, '\\/') + '\\/[a-z0-9._-]+$', 'i');
    if (re.test(url)) return url;
    return '';
}

module.exports = { parseDataImage, safePublicUrl, MAX_BYTES, ALLOWED };

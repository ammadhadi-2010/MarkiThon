function nameFromEmail(email) {
    const prefix = String(email || '').split('@')[0]
        .replace(/[._+\-]+/g, ' ')
        .replace(/\d+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    const words = prefix.split(' ').filter(Boolean).map((word) =>
        word.charAt(0).toUpperCase() + word.slice(1).toLowerCase());
    const name = words.join(' ').trim();
    return name.length >= 2 ? name.slice(0, 80) : 'Customer';
}

function resolveAccountName(name, email) {
    const typed = String(name || '').trim();
    if (typed.length >= 2) return typed.slice(0, 80);
    return nameFromEmail(email);
}

module.exports = { nameFromEmail, resolveAccountName };

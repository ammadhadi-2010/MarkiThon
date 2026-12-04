function maskEmail(email) {
    const value = String(email || '').trim().toLowerCase();
    const at = value.indexOf('@');
    if (at < 1 || !value.slice(at + 1).includes('.')) return '(invalid)';
    const local = value.slice(0, at);
    const domain = value.slice(at + 1);
    const head = local.slice(0, 1);
    return head + '***@' + domain;
}

module.exports = { maskEmail };

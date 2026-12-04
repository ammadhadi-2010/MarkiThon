const PLATFORM_ADMIN_EMAILS = [
    'admin@markithon.com',
    'markithon.official@gmail.com'
];

function isPlatformAdminEmail(email) {
    return PLATFORM_ADMIN_EMAILS.includes(String(email || '').trim().toLowerCase());
}

module.exports = { PLATFORM_ADMIN_EMAILS, isPlatformAdminEmail };

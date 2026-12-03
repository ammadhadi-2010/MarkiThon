function clientIp(req) {
    const forwarded = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
    return forwarded || req.ip || (req.socket && req.socket.remoteAddress) || '';
}

function publicPolicy(row) {
    if (!row) return null;
    return {
        id: row.id,
        slug: row.slug,
        title: row.title,
        audience: row.audience,
        content: row.content,
        version: row.version,
        status: row.status,
        effectiveDate: row.effectiveDate,
        forceReacceptance: Boolean(row.forceReacceptance),
        updatedAt: row.updatedAt
    };
}

function historyRow(row) {
    return {
        id: row.id,
        policyId: row.policyId,
        slug: row.slug,
        title: row.title,
        version: row.version,
        changeNote: row.changeNote || '',
        updatedBy: row.updatedBy || '',
        createdAt: row.createdAt,
        content: row.content
    };
}

function consentRow(row) {
    return {
        id: row.id,
        userId: row.userId,
        shopId: row.shopId,
        userRole: row.userRole,
        policySlug: row.policySlug,
        policyVersion: row.policyVersion,
        ipAddress: row.ipAddress,
        acceptedAt: row.acceptedAt
    };
}

function displayRole(role) {
    if (role === 'vendor') return 'shopkeeper';
    return String(role || 'guest');
}

module.exports = { clientIp, publicPolicy, historyRow, consentRow, displayRole };

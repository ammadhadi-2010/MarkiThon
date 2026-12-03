const POLICY_DEFS = [
    { slug: 'terms_conditions', title: 'Terms & Conditions', audience: 'all' },
    { slug: 'shopkeeper_agreement', title: 'Shopkeeper Agreement', audience: 'shopkeeper' },
    { slug: 'customer_terms', title: 'Customer Terms', audience: 'customer' },
    { slug: 'privacy_policy', title: 'Privacy Policy', audience: 'all' },
    { slug: 'shipping_delivery', title: 'Shipping & Delivery Policy', audience: 'all' },
    { slug: 'returns_refunds', title: 'Returns & Refunds Policy', audience: 'all' },
    { slug: 'prohibited_products', title: 'Prohibited Products Policy', audience: 'shopkeeper' },
    { slug: 'acceptable_use', title: 'Acceptable Use Policy', audience: 'all' },
    { slug: 'complaints_disputes', title: 'Complaints & Dispute Resolution', audience: 'all' }
];

const POLICY_SLUGS = POLICY_DEFS.map((row) => row.slug);
const AUDIENCES = ['platform', 'shopkeeper', 'customer', 'all'];
const STATUSES = ['draft', 'published'];

function isPolicySlug(slug) {
    return POLICY_SLUGS.includes(String(slug || '').trim());
}

function bumpPolicyVersion(current) {
    const match = String(current || '1.0').trim().match(/^(\d+)\.(\d+)/);
    if (!match) return '1.1';
    return match[1] + '.' + (Number(match[2]) + 1);
}

module.exports = {
    POLICY_DEFS,
    POLICY_SLUGS,
    AUDIENCES,
    STATUSES,
    isPolicySlug,
    bumpPolicyVersion
};

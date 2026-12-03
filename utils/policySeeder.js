const PlatformPolicy = require('../models/PlatformPolicy');
const PolicyVersionHistory = require('../models/PolicyVersionHistory');
const { POLICY_DEFS } = require('./policyCatalog');
const core = require('./policySeedCore');
const privacy = require('./policySeedPrivacy');
const conduct = require('./policySeedConduct');

const POLICY_TEXTS = Object.assign({}, core, privacy, conduct);

async function seedPlatformPolicies() {
    const count = await PlatformPolicy.count();
    if (count !== 0) return { seeded: false, count };
    const now = new Date();
    for (const def of POLICY_DEFS) {
        const content = POLICY_TEXTS[def.slug];
        if (!content) continue;
        const row = await PlatformPolicy.create({
            slug: def.slug,
            title: def.title,
            audience: def.audience,
            content,
            version: '1.0',
            status: 'published',
            effectiveDate: now,
            forceReacceptance: false
        });
        await PolicyVersionHistory.create({
            policyId: row.id,
            slug: row.slug,
            title: row.title,
            content: row.content,
            version: row.version,
            changeNote: 'Initial published policy',
            updatedBy: 'system'
        });
    }
    console.log('[policies] Seeded platform legal policies (DB was empty).');
    return { seeded: true, count: POLICY_DEFS.length };
}

module.exports = { seedPlatformPolicies, POLICY_TEXTS };

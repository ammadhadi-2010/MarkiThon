function digitsOnly(value) {
    return String(value || '').replace(/\D/g, '');
}

function isPlaceholderPhone(value) {
    const digits = digitsOnly(value);
    if (!digits || digits.length < 10) return true;
    if (/^0+$/.test(digits)) return true;
    return digits === '03000000000' || digits === '0000000000';
}

function realPhone(value) {
    if (isPlaceholderPhone(value)) return '';
    return String(value || '').trim();
}

function displayPhone(value) {
    return realPhone(value) || 'Not set';
}

function shopOpsOpen(vendor, profile) {
    const approved = Boolean(vendor && vendor.status === 'Active');
    const submitted = Boolean(profile && profile.isSetupCompleted === true);
    return approved && submitted;
}

function shopAccountKind(vendor, profile) {
    return shopOpsOpen(vendor, profile) ? 'shopkeeper' : 'visitor';
}

function shopKindLabel(kind) {
    return kind === 'shopkeeper' ? 'Shopkeeper' : 'Pending Setup';
}

function assignedPackage(subscription, vendor, profile) {
    if (!shopOpsOpen(vendor, profile)) {
        return { package: 'Not assigned', months: 0 };
    }
    const pack = String((subscription && (subscription.selectedPackage || subscription.subscriptionPlan)) || '').trim();
    if (!pack || pack === 'None' || pack === 'Unassigned') {
        return { package: 'Not assigned', months: 0 };
    }
    const cycle = String((subscription && subscription.billingCycle) || 'monthly');
    return { package: pack, months: cycle === 'yearly' ? 12 : 1 };
}

function indexByShopId(rows) {
    const map = {};
    (rows || []).forEach((row) => {
        const id = Number(row.ShopId || row.shopId) || 0;
        if (id) map[id] = row;
    });
    return map;
}

module.exports = {
    realPhone,
    displayPhone,
    shopOpsOpen,
    shopAccountKind,
    shopKindLabel,
    assignedPackage,
    indexByShopId
};

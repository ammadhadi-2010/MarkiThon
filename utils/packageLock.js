function packageEndMs(row) {
    const stamp = Date.parse(row && (
        row.packageExpiresAt || row.packageEndDate || row.subscriptionEndDate
    ));
    return Number.isFinite(stamp) ? stamp : 0;
}

function packageStartMs(row) {
    const stamp = Date.parse(row && (row.packageStartedAt || row.subscriptionStartDate));
    return Number.isFinite(stamp) ? stamp : 0;
}

function packageLabel(row) {
    return String((row && (row.packageName || row.selectedPackage || row.subscriptionPlan)) || '').trim();
}

function formatUnlockDate(ms) {
    if (!ms) return '';
    return new Date(ms).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
    });
}

function isPackagePeriodLocked(row, now) {
    const at = now || Date.now();
    const end = packageEndMs(row);
    if (!end || at >= end) return false;
    return Boolean(packageLabel(row));
}

function lockMessage(row) {
    const name = packageLabel(row) || 'active plan';
    const when = formatUnlockDate(packageEndMs(row)) || 'its expiry date';
    return `Active Plan Locked until ${when} — you can still update all other profile details.`;
}

function presentPackageLock(row, now) {
    const at = now || Date.now();
    const end = packageEndMs(row);
    const start = packageStartMs(row);
    const locked = isPackagePeriodLocked(row, at);
    const cycle = (row && row.billingCycle) === 'yearly' ? 'yearly' : 'monthly';
    return {
        locked,
        packageId: (row && row.packageId) || null,
        packageName: packageLabel(row),
        billingCycle: cycle,
        packageStartedAt: start ? new Date(start).toISOString() : '',
        packageExpiresAt: end ? new Date(end).toISOString() : '',
        packageEndDate: end ? new Date(end).toISOString() : '',
        unlockAt: end ? new Date(end).toISOString() : '',
        unlockLabel: formatUnlockDate(end),
        message: locked ? `Active Plan Locked until ${formatUnlockDate(end)} — you can still update all other profile details.` : ''
    };
}

function samePackageChoice(row, planId, cycle) {
    const current = packageLabel(row);
    const next = String(planId || '').trim();
    const curCycle = (row && row.billingCycle) === 'yearly' ? 'yearly' : 'monthly';
    const nextCycle = cycle === 'yearly' ? 'yearly' : 'monthly';
    return Boolean(current) && current === next && curCycle === nextCycle;
}

function rejectPackageSwitch(row, planId, cycle, now) {
    if (!isPackagePeriodLocked(row, now)) return null;
    const lock = presentPackageLock(row, now);
    if (samePackageChoice(row, planId, cycle)) {
        return { skip: true, lock };
    }
    return {
        blocked: true,
        status: 403,
        body: {
            code: 'PACKAGE_LOCKED',
            message: lockMessage(row),
            packageLock: lock
        }
    };
}

function withPeriodFields(patch, row) {
    const next = Object.assign({}, patch);
    const name = next.packageName || next.subscriptionPlan || next.selectedPackage
        || packageLabel(row);
    const start = next.packageStartedAt || next.subscriptionStartDate
        || (row && (row.packageStartedAt || row.subscriptionStartDate));
    const end = next.packageExpiresAt || next.packageEndDate || next.subscriptionEndDate
        || (row && (row.packageExpiresAt || row.subscriptionEndDate));
    if (name) {
        next.packageName = name;
        next.subscriptionPlan = next.subscriptionPlan || name;
    }
    if (start) {
        next.packageStartedAt = start;
        next.subscriptionStartDate = start;
    }
    if (end) {
        next.packageExpiresAt = end;
        next.subscriptionEndDate = end;
    }
    return next;
}

module.exports = {
    packageEndMs,
    packageLabel,
    isPackagePeriodLocked,
    presentPackageLock,
    rejectPackageSwitch,
    withPeriodFields,
    lockMessage
};

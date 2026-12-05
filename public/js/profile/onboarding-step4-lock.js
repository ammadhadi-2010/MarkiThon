let obPackLockState = null;

function obPackageLocked() {
    return Boolean(obPackLockState && obPackLockState.locked);
}

function obLockDateLabel(iso) {
    const ms = Date.parse(iso || '');
    if (!Number.isFinite(ms)) return '';
    return new Date(ms).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
    });
}

function paintPackageLock(row) {
    if (row && row.packageLock) {
        obPackLockState = row.packageLock;
    } else if (row && (row.packageExpiresAt || row.subscriptionEndDate || row.selectedPackage)) {
        obPackLockState = null;
    }
    if (!obPackLockState && row && (row.packageExpiresAt || row.subscriptionEndDate)) {
        const end = row.packageExpiresAt || row.packageEndDate || row.subscriptionEndDate;
        const locked = Date.parse(end) > Date.now() && Boolean(row.selectedPackage || row.packageName);
        obPackLockState = {
            locked,
            packageName: row.packageName || row.selectedPackage || row.subscriptionPlan || '',
            billingCycle: row.billingCycle === 'yearly' ? 'yearly' : 'monthly',
            packageExpiresAt: end,
            unlockLabel: obLockDateLabel(end),
            message: ''
        };
        if (locked) {
            obPackLockState.message = 'Active Plan Locked until '
                + obPackLockState.unlockLabel
                + ' — you can still update all other profile details';
        }
    }
    const bar = document.getElementById('obPackLockBar');
    const form = document.getElementById('obForm4');
    const locked = obPackageLocked();
    if (form) form.classList.toggle('is-pack-locked', locked);
    if (!bar) return;
    bar.hidden = !locked;
    if (!locked) return;
    const lock = obPackLockState;
    const cycle = lock.billingCycle === 'yearly' ? 'Yearly' : 'Monthly';
    const until = lock.unlockLabel || obLockDateLabel(lock.packageExpiresAt || lock.unlockAt);
    bar.innerHTML = `
        <span class="ob-pack-lock-badge">Locked</span>
        <div>
            <strong>${lock.packageName || 'Active plan'} · ${cycle}</strong>
            <p>Active Plan Locked until ${until} — you can still update all other profile details.</p>
        </div>`;
    document.querySelectorAll('#obBillToggle button').forEach((btn) => {
        btn.disabled = true;
        btn.setAttribute('aria-disabled', 'true');
    });
}

function paintLockedPlanButtons() {
    if (!obPackageLocked()) return;
    document.querySelectorAll('[data-select-plan]').forEach((btn) => {
        btn.disabled = true;
        btn.setAttribute('aria-disabled', 'true');
        btn.textContent = 'Locked';
    });
}

window.obPackageLocked = obPackageLocked;
window.paintPackageLock = paintPackageLock;
window.paintLockedPlanButtons = paintLockedPlanButtons;

function mtShowPackageLock(state) {
    let box = document.getElementById('mtPackageLock');
    if (!box) {
        box = document.createElement('div');
        box.id = 'mtPackageLock';
        box.className = 'mt-pack-lock';
        box.innerHTML = `
            <div class="mt-pack-lock-card" role="dialog" aria-labelledby="mtPackLockTitle">
                <p class="mt-pack-lock-tag">Package Expired</p>
                <h2 id="mtPackLockTitle">Inventory operations are paused</h2>
                <p id="mtPackLockText">Your package has expired. Please renew to continue using the inventory system. Stock, bills, and history stay saved.</p>
                <p class="mt-pack-lock-meta" id="mtPackLockMeta"></p>
                <div class="mt-pack-lock-actions">
                    <a class="mt-pack-lock-btn" id="mtPackLockRenew" href="/settings">Open renewal / contact admin</a>
                    <button type="button" class="mt-pack-lock-ghost" id="mtPackLockClose">View records only</button>
                </div>
            </div>`;
        document.body.appendChild(box);
        document.getElementById('mtPackLockClose').addEventListener('click', () => {
            window.mtPackLockDismissed = true;
            box.classList.remove('is-open');
        });
    }
    const end = state && state.endDate ? new Date(state.endDate) : null;
    const meta = document.getElementById('mtPackLockMeta');
    if (meta) {
        meta.textContent = end && !Number.isNaN(end.getTime())
            ? 'Ended on ' + end.toLocaleString() + '.'
            : 'Renewal is required before inventory, stock-in, POS, or wholesale writes.';
    }
    box.classList.add('is-open');
    box.hidden = false;
}

function mtHidePackageLock() {
    const box = document.getElementById('mtPackageLock');
    if (box) box.classList.remove('is-open');
}

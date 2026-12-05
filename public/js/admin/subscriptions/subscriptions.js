let saSubPlans = [];

function saSubReadPlans() {
    return [...document.querySelectorAll('.sa-sub-plan')].map((node) => ({
        id: node.querySelector('.sa-sub-id').value.trim(),
        label: node.querySelector('.sa-sub-label').value.trim(),
        icon: node.querySelector('.sa-sub-icon').value.trim(),
        monthlyPrice: Number(node.querySelector('.sa-sub-monthly').value) || 0,
        yearlyPrice: node.querySelector('.sa-sub-yearly')
            ? Number(node.querySelector('.sa-sub-yearly').value) || 0
            : 0,
        productLimit: Number(node.querySelector('.sa-sub-products').value) || 0,
        orderLimit: Number(node.querySelector('.sa-sub-orders').value) || 0,
        popular: node.querySelector('.sa-sub-popular').checked,
        features: node.querySelector('.sa-sub-features').value.split('\n').map((s) => s.trim()).filter(Boolean)
    }));
}

function saSubPaintPlans(plans) {
    saSubPlans = plans || [];
    const host = document.getElementById('saSubPlans');
    if (!host) return;
    host.innerHTML = saSubPlans.map((plan, i) => saSubPlanFields(plan, i)).join('');
}

function saSubPaintPending(rows) {
    const host = document.getElementById('saSubPending');
    if (!host) return;
    const list = Array.isArray(rows) ? rows : [];
    if (!list.length) {
        host.innerHTML = '<p class="sa-muted">No pending manual payments.</p>';
        return;
    }
    host.innerHTML = list.map((row) => `
        <div class="sa-sub-pending">
            <p><strong>${saText(row.selectedPackage)}</strong> · ${saText(row.paymentMethod)} · TRX ${saText(row.transactionReference || '—')}</p>
            <button type="button" class="sa-add" data-sa-approve="1">Approve payment</button>
        </div>`).join('');
}

async function saSubFetch() {
    const [plansRes, pendingRes] = await Promise.all([
        fetch('/api/subscription/plans', { credentials: 'include' }),
        fetch('/api/subscription/pending-payments', { credentials: 'include' })
    ]);
    const plans = await plansRes.json();
    const pending = pendingRes.ok ? await pendingRes.json() : { rows: [] };
    saSubPaintPlans(plans.plans || []);
    saSubPaintPending(pending.rows || []);
}

async function saSubSavePlans() {
    const note = document.getElementById('saSubNote');
    const response = await fetch('/api/subscription/plans', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ plans: saSubReadPlans() })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Could not save plans.');
    if (note) note.textContent = data.message || 'Subscription plans saved.';
    saSubPaintPlans(data.plans || saSubReadPlans());
}

async function saSubApprove() {
    const response = await fetch('/api/subscription/approve-payment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: '{}'
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Could not approve payment.');
    await saSubFetch();
}

function saMountSubscriptions() {
    if (typeof saMountAdminSubscriptions === 'function') {
        saMountAdminSubscriptions().catch(() => {});
    }
    saSubFetch().catch(() => {
        const note = document.getElementById('saSubNote');
        if (note) note.textContent = 'Could not load subscription settings.';
    });
    const save = document.getElementById('saSubSave');
    if (save) {
        save.addEventListener('click', () => {
            saSubSavePlans().catch((err) => {
                const note = document.getElementById('saSubNote');
                if (note) note.textContent = err.message;
            });
        });
    }
    const pending = document.getElementById('saSubPending');
    if (pending) {
        pending.addEventListener('click', (event) => {
            if (event.target.closest('[data-sa-approve]')) {
                saSubApprove().catch((err) => {
                    const note = document.getElementById('saSubNote');
                    if (note) note.textContent = err.message;
                });
            }
        });
    }
}

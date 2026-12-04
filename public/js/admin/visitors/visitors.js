function saVisitorCards(row) {
    const cards = [
        ['blue', 'Logged-in visitors', row.loggedInVisitors != null ? row.loggedInVisitors : row.customers],
        ['green', 'Shopkeepers', row.shopkeepers],
        ['cyan', 'Total logins', row.totalLogins],
        ['orange', 'Active visitors (7 days)', row.recentVisitors],
        ['purple', 'Customer logins', row.customerLogins],
        ['pink', 'Referral attributed', row.referredCustomers]
    ];
    return `<div class="sa-shop-stats">${cards.map(([tone, label, value]) =>
        `<article class="sa-card sa-stat sa-tone-${tone}"><div class="sa-stat-top"><span>${label}</span></div><strong>${typeof saCount === 'function' ? saCount(value) : value}</strong></article>`
    ).join('')}</div>`;
}

function saReferrerRows(list) {
    if (!list || !list.length) {
        return '<tr><td colspan="5">No referral logins recorded yet.</td></tr>';
    }
    return list.map((row, index) => `<tr>
        <td>${index + 1}</td>
        <td><strong>${saText(row.shopName)}</strong><small class="sa-kind sa-kind-shop">Shopkeeper</small></td>
        <td>${saText(row.referralCode)}</td>
        <td>${typeof saCount === 'function' ? saCount(row.visitors) : row.visitors}</td>
        <td>${typeof saStatus === 'function' ? saStatus(row.status === 'Active' ? 'Active' : 'Pending') : saText(row.status)}</td>
    </tr>`).join('');
}

function saPaintVisitors(pack) {
    const row = (pack && pack.visitors) || {};
    const root = document.getElementById('saVisitors');
    if (!root) return;
    const people = typeof saPaintVisitorPeople === 'function'
        ? saPaintVisitorPeople(row.people || [])
        : '';
    root.innerHTML = `
        <div class="sa-hello">
            <h1>Visitors & Referrals</h1>
            <p class="sa-muted">Logged-in customers and pending shopkeepers. Shopkeeper applications still need admin approval.</p>
        </div>
        ${saVisitorCards(row)}
        ${people}
        <section class="sa-card sa-visit-board">
            <div class="sa-head"><h3>Top referring shopkeepers</h3><span class="sa-muted">Promote active referrers</span></div>
            <div class="sa-scroll"><table class="sa-table">
                <thead><tr><th>#</th><th>Shopkeeper</th><th>Referral code</th><th>Attributed visitors</th><th>Status</th></tr></thead>
                <tbody>${saReferrerRows(row.referrers)}</tbody>
            </table></div>
        </section>`;
}

async function saMountVisitors() {
    let pack = { visitors: (typeof saData !== 'undefined' && saData && saData.visitors) || {} };
    try {
        const response = await fetch('/api/admin/visitors', { credentials: 'include' });
        if (response.ok) pack = await response.json();
    } catch (error) {
        /* Keep overview snapshot. */
    }
    saPaintVisitors(pack);
}

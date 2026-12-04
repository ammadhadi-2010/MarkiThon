function saVisitWhen(value) {
    if (!value) return 'Not set';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return 'Not set';
    return date.toLocaleString();
}

function saVisitKindClass(status) {
    if (status === 'Pending Setup') return 'sa-kind-pend';
    if (status === 'Customer') return 'sa-kind-cust';
    return 'sa-kind-visit';
}

function saVisitRows(list) {
    if (!list || !list.length) {
        return '<tr><td colspan="6">No logged-in visitors yet.</td></tr>';
    }
    return list.map((row) => `<tr>
        <td>
            <strong>${saText(row.name)}</strong>
            <div class="sa-muted">${saText(row.email || 'Not set')}</div>
        </td>
        <td><small class="sa-kind ${saVisitKindClass(row.status)}">${saText(row.status)}</small></td>
        <td>${typeof saCount === 'function' ? saCount(row.loginCount) : row.loginCount}</td>
        <td>${saVisitWhen(row.lastActive)}</td>
        <td>${saText(row.referredBy || 'Not set')}</td>
        <td><button type="button" class="sa-add sa-visit-act" data-visit-act="${saText(row.id)}">View Activity</button></td>
    </tr>`).join('');
}

function saPaintVisitorPeople(list) {
    return `<section class="sa-card sa-visit-board">
        <div class="sa-head"><h3>Logged-in visitors</h3><span class="sa-muted">Customers, pending shopkeepers, and referred visitors</span></div>
        <div class="sa-scroll"><table class="sa-table sa-visit-table">
            <thead><tr><th>Name / Email</th><th>Account Status</th><th>Login Count</th><th>Last Active</th><th>Referred By</th><th></th></tr></thead>
            <tbody>${saVisitRows(list)}</tbody>
        </table></div>
    </section>`;
}

function saVisitSecs(value) {
    const seconds = Math.max(0, Number(value) || 0);
    if (seconds < 60) return seconds + 's';
    const minutes = Math.floor(seconds / 60);
    const rest = seconds % 60;
    return rest ? minutes + 'm ' + rest + 's' : minutes + 'm';
}

function saVisitActRows(views) {
    if (!views || !views.length) {
        return '<tr><td colspan="4">No shop or product views recorded yet.</td></tr>';
    }
    return views.map((row) => `<tr>
        <td>${saText(row.pageKind)}</td>
        <td>${saText(row.title)}</td>
        <td>${saVisitSecs(row.seconds)}</td>
        <td>${typeof saVisitWhen === 'function' ? saVisitWhen(row.lastPingAt) : saText(row.lastPingAt)}</td>
    </tr>`).join('');
}

function saOpenVisitActivity(pack) {
    const person = pack.person || {};
    const body = `<p class="sa-muted">${saText(person.name || '')} · ${saText(person.email || '')}</p>
        <div class="sa-scroll"><table class="sa-table sa-visit-table">
            <thead><tr><th>Type</th><th>Shop / Product</th><th>Time spent</th><th>Last seen</th></tr></thead>
            <tbody>${saVisitActRows(pack.views)}</tbody>
        </table></div>`;
    const wrap = document.createElement('div');
    wrap.id = 'saShopModal';
    wrap.className = 'sa-modal-back';
    wrap.innerHTML = `<div class="sa-card sa-modal sa-visit-modal" role="dialog" aria-label="View activity">
        <h3>View Activity</h3>${body}
        <div class="sa-modal-actions"><button type="button" id="saFormCancel">Close</button></div>
    </div>`;
    const old = document.getElementById('saShopModal');
    if (old) old.remove();
    document.body.appendChild(wrap);
    wrap.addEventListener('click', (event) => { if (event.target === wrap) wrap.remove(); });
    document.getElementById('saFormCancel').addEventListener('click', () => wrap.remove());
}

async function saLoadVisitActivity(id) {
    const response = await fetch('/api/admin/visitors/' + encodeURIComponent(id) + '/activity', {
        credentials: 'include'
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.message || 'Could not load activity.');
    saOpenVisitActivity(data);
}

document.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-visit-act]');
    if (!btn) return;
    saLoadVisitActivity(btn.dataset.visitAct).catch((err) => {
        window.alert(err.message || 'Could not load activity.');
    });
});

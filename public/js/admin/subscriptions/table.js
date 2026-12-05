function saRenBadge(bucket, renewal) {
    const label = bucket === 'expiring' ? 'Expiring Soon'
        : (bucket === 'expired' ? 'Expired' : 'Active');
    return `<span class="sa-ren-badge is-${bucket}">${label}</span>
        <span class="sa-ren-badge is-${renewal}">${renewal || 'none'}</span>`;
}

function saRenWhen(value) {
    if (!value) return '—';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '—';
    return date.toLocaleDateString();
}

function saRenRow(row) {
    return `<tr>
        <td><strong>${saText(row.shopName)}</strong><div class="sa-muted">${saText(row.ownerName)}</div></td>
        <td>${saText(row.packageName)}</td>
        <td>${saRenWhen(row.subscriptionStartDate)}</td>
        <td>${saRenWhen(row.subscriptionEndDate)}</td>
        <td>${saText(row.daysRemaining)}</td>
        <td>${saRenBadge(row.bucket, row.renewalStatus)}</td>
        <td class="sa-ren-acts">
            <button type="button" class="sa-add" data-ren-shop="${row.shopId}">Renew / Extend</button>
            <button type="button" class="sa-ren-hist" data-ren-hist="${row.shopId}">History</button>
        </td>
    </tr>`;
}

function saRenCard(row) {
    return `<article class="sa-ren-card">
        <strong>${saText(row.shopName)}</strong>
        <p class="sa-muted">${saText(row.ownerName)} · ${saText(row.packageName)}</p>
        <p>Ends ${saRenWhen(row.subscriptionEndDate)} · ${saText(row.daysRemaining)} days</p>
        <p>${saRenBadge(row.bucket, row.renewalStatus)}</p>
        <div class="sa-ren-acts">
            <button type="button" class="sa-add" data-ren-shop="${row.shopId}">Renew / Extend</button>
            <button type="button" class="sa-ren-hist" data-ren-hist="${row.shopId}">History</button>
        </div>
    </article>`;
}

function saRenPaintTable(shops) {
    const host = document.getElementById('saRenTable');
    if (!host) return;
    const rows = Array.isArray(shops) ? shops : [];
    if (!rows.length) {
        host.innerHTML = '<p class="sa-muted">No shops match this filter.</p>';
        return;
    }
    host.innerHTML = `
        <div class="sa-ren-table-wrap sa-ren-table"><table>
            <thead><tr>
                <th>Shop</th><th>Package</th><th>Start</th><th>End</th><th>Days</th><th>Status</th><th>Actions</th>
            </tr></thead>
            <tbody>${rows.map(saRenRow).join('')}</tbody>
        </table></div>
        <div class="sa-ren-cards">${rows.map(saRenCard).join('')}</div>`;
    host.querySelectorAll('[data-ren-shop]').forEach((btn) => {
        btn.addEventListener('click', () => {
            const row = rows.find((item) => String(item.shopId) === String(btn.dataset.renShop));
            if (typeof saRenOpenRenew === 'function') saRenOpenRenew(row);
        });
    });
    host.querySelectorAll('[data-ren-hist]').forEach((btn) => {
        btn.addEventListener('click', () => {
            if (typeof saRenOpenHistory === 'function') saRenOpenHistory(btn.dataset.renHist);
        });
    });
}

function saRenPackOptions(selected) {
    return (saRenData.packages || []).filter((row) => row.isActive !== false).map((row) =>
        `<option value="${row.id}"${String(row.id) === String(selected) ? ' selected' : ''}>${
            saText(row.name)
        } (${row.durationDays} days · Rs. ${Number(row.price || 0).toLocaleString()})</option>`
    ).join('');
}

function saRenOpenRenew(row) {
    const shop = row || {};
    const wrap = saShopModal('Renew / Extend — ' + saText(shop.shopName || 'Shop'), `
        <label>Package</label>
        <select id="saRenPackId">
            <option value="">Keep current / custom days</option>
            ${saRenPackOptions(shop.packageId)}
        </select>
        <label>Days to add</label>
        <input id="saRenDays" type="number" min="1" value="30" autocomplete="off">
        <p class="sa-muted">+30 days is added to the current end date if still active, otherwise from today.</p>
        <label>Custom end date</label>
        <input id="saRenCustom" type="date" autocomplete="off">
        <label>Amount paid</label>
        <input id="saRenAmount" type="number" min="0" step="0.01" value="0" autocomplete="off">
        <label>Payment status</label>
        <select id="saRenPay">
            <option value="paid">Paid</option>
            <option value="pending">Pending</option>
            <option value="overdue">Overdue</option>
        </select>
        <label>Notes</label>
        <textarea id="saRenNotes" rows="2" autocomplete="off"></textarea>
        <div class="sa-ren-limits">
            <strong>Shopkeeper limit override</strong>
            <label>Extra product allowance</label>
            <input id="saSubExtraProducts" type="number" min="0" value="0" autocomplete="off">
            <label>Extra order allowance</label>
            <input id="saSubExtraOrders" type="number" min="0" value="0" autocomplete="off">
            <label>Extension note</label>
            <textarea id="saSubExtensionNote" rows="2" autocomplete="off"></textarea>
            <p class="sa-muted">Effective: <strong id="saSubEffective">—</strong> products · <strong id="saSubEffectiveOrders">—</strong> orders</p>
        </div>
    `, '<button type="button" class="sa-muted" id="saRenCancel">Cancel</button>'
        + '<button class="sa-add" type="submit">Save renewal</button>');
    wrap.classList.add('sa-ren-modal');
    document.getElementById('saRenCancel').addEventListener('click', () => wrap.remove());
    wrap.querySelector('form').addEventListener('submit', (event) => {
        event.preventDefault();
        saRenSaveRenew(shop.shopId);
    });
    saRenFillLimits(shop.shopId);
}

async function saRenSaveRenew(shopId) {
    const note = document.getElementById('saFormNote');
    if (note) note.textContent = 'Saving…';
    const body = {
        packageId: document.getElementById('saRenPackId').value || null,
        daysToAdd: Number(document.getElementById('saRenDays').value) || 30,
        customEndDate: document.getElementById('saRenCustom').value || '',
        amountPaid: Number(document.getElementById('saRenAmount').value) || 0,
        paymentStatus: document.getElementById('saRenPay').value,
        notes: document.getElementById('saRenNotes').value
    };
    const response = await fetch('/api/admin/subscriptions/shops/' + encodeURIComponent(shopId) + '/renew', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
        if (note) note.textContent = data.message || 'Could not renew this shop.';
        return;
    }
    await saRenSaveLimits(shopId, note);
    const modal = document.getElementById('saShopModal');
    if (modal) modal.remove();
    await saRenLoad();
}

async function saRenFillLimits(shopId) {
    const response = await fetch('/api/subscription/tenant/' + encodeURIComponent(shopId), {
        credentials: 'include'
    });
    const data = await response.json().catch(() => ({}));
    const sub = data.subscription || {};
    const extraP = document.getElementById('saSubExtraProducts');
    const extraO = document.getElementById('saSubExtraOrders');
    const note = document.getElementById('saSubExtensionNote');
    const effP = document.getElementById('saSubEffective');
    const effO = document.getElementById('saSubEffectiveOrders');
    if (extraP) extraP.value = sub.limitOverrideProducts || 0;
    if (extraO) extraO.value = sub.limitOverrideOrders || 0;
    if (note) note.value = sub.extensionNote || '';
    if (effP) effP.textContent = sub.productLimit || 0;
    if (effO) effO.textContent = sub.orderLimit || 0;
}

async function saRenSaveLimits(shopId, note) {
    const extraP = document.getElementById('saSubExtraProducts');
    if (!extraP) return;
    const response = await fetch('/api/subscription/shop-limits', {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            shopId,
            limitOverrideProducts: extraP.value,
            limitOverrideOrders: document.getElementById('saSubExtraOrders').value,
            extensionNote: document.getElementById('saSubExtensionNote').value
        })
    });
    if (!response.ok && note) {
        const data = await response.json().catch(() => ({}));
        note.textContent = data.message || 'Renewal saved, but limits were not updated.';
    }
}

async function saRenOpenHistory(shopId) {
    const wrap = saShopModal('Renewal history', '<p class="sa-muted">Loading…</p>',
        '<button type="button" class="sa-add" id="saRenHistClose">Close</button>');
    document.getElementById('saRenHistClose').addEventListener('click', () => wrap.remove());
    wrap.querySelector('form').addEventListener('submit', (event) => event.preventDefault());
    const response = await fetch('/api/admin/subscriptions/history?shopId=' + encodeURIComponent(shopId), {
        credentials: 'include'
    });
    const data = await response.json().catch(() => ({}));
    const rows = data.history || [];
    const body = rows.length
        ? `<div class="sa-table"><table><thead><tr>
            <th>When</th><th>Action</th><th>Package</th><th>New end</th><th>Pay</th>
           </tr></thead><tbody>${rows.map((row) => `<tr>
            <td>${saRenWhen(row.createdAt)}</td>
            <td>${saText(row.actionType)}</td>
            <td>${saText(row.packageName)}</td>
            <td>${saRenWhen(row.newEndDate)}</td>
            <td>${saText(row.paymentStatus)}</td>
           </tr>`).join('')}</tbody></table></div>`
        : '<p class="sa-muted">No renewal history for this shop yet.</p>';
    const card = wrap.querySelector('.sa-modal');
    const close = '<div class="sa-modal-actions"><button type="button" class="sa-add" id="saRenHistClose2">Close</button></div>';
    if (card) card.innerHTML = '<h3>Renewal history</h3>' + body + close;
    const btn = document.getElementById('saRenHistClose2');
    if (btn) btn.addEventListener('click', () => wrap.remove());
}

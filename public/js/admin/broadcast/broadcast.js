let saBcShops = [];
let saBcGroups = [];
let saBcLogs = [];
let saBcMeta = { smtpReady: false, whatsappApiReady: false, fromEmail: '', fromWhatsapp: '' };

function saBcDate(value) {
    if (!value) return '—';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '—';
    return date.toLocaleString('en-GB');
}

function saBcShopRow(row) {
    const badges = (row.groups || []).map((name) =>
        `<span class="sa-bc-badge">${saText(name)}</span>`).join('') || '<span class="sa-muted">—</span>';
    return `<tr>
        <td>${saText(row.shopName)}</td>
        <td>${saText(row.ownerName)}</td>
        <td>${saText(row.phone || '—')}</td>
        <td>${saText(row.email || '—')}</td>
        <td><div class="sa-bc-badges">${badges}</div></td>
    </tr>`;
}

function saPaintBroadcast() {
    const root = document.getElementById('saBroadcast');
    if (!root) return;
    const rows = saBcShops.map(saBcShopRow).join('')
        || '<tr><td colspan="5">No shopkeepers yet.</td></tr>';
    root.innerHTML = `
        ${saHead('Shopkeepers & Broadcast', 'Directory, WhatsApp-style groups, and MarkiThon Email or WhatsApp sends. Every send is logged.')}
        <section class="sa-card">
            <h3>All Shopkeepers</h3>
            <div class="sa-table"><table>
                <thead><tr><th>Shop</th><th>Owner</th><th>Phone / WhatsApp</th><th>Email</th><th>Groups</th></tr></thead>
                <tbody>${rows}</tbody>
            </table></div>
        </section>
        <div class="sa-bc-layout sa-bc-split" style="grid-template-columns:1fr 1fr;margin-top:16px">
            <div id="saBcGroups"></div>
            <div id="saBcComposer"></div>
        </div>
        <div id="saBcLogs" style="margin-top:16px"></div>`;
    if (typeof saPaintBcGroups === 'function') saPaintBcGroups();
    if (typeof saPaintBcComposer === 'function') saPaintBcComposer();
    if (typeof saPaintBcLogs === 'function') saPaintBcLogs();
}

async function saMountBroadcast() {
    const root = document.getElementById('saBroadcast');
    if (!root) return;
    try {
        const [rec, groups, logs] = await Promise.all([
            fetch('/api/admin/broadcast/recipients', { credentials: 'include' }).then((r) => r.json()),
            fetch('/api/admin/broadcast/groups', { credentials: 'include' }).then((r) => r.json()),
            fetch('/api/admin/broadcast/logs', { credentials: 'include' }).then((r) => r.json())
        ]);
        saBcShops = rec.shops || [];
        saBcMeta = {
            smtpReady: Boolean(rec.smtpReady),
            whatsappApiReady: Boolean(rec.whatsappApiReady),
            fromEmail: rec.fromEmail || '',
            fromWhatsapp: rec.fromWhatsapp || ''
        };
        saBcGroups = groups.groups || [];
        saBcLogs = logs.logs || [];
        saPaintBroadcast();
    } catch (error) {
        root.innerHTML = '<section class="sa-card"><h2>Could not load broadcast tools.</h2></section>';
    }
}

let saRenData = { counts: {}, packages: [], shops: [] };

function saRenKpi(counts) {
    const c = counts || {};
    return `<div class="sa-ren-kpis">
        <article class="is-ok"><small>Active Subscriptions</small><strong>${c.active || 0}</strong></article>
        <article class="is-warn"><small>Expiring Soon</small><strong>${c.expiringSoon || 0}</strong></article>
        <article class="is-bad"><small>Expired (Locked)</small><strong>${c.expired || 0}</strong></article>
        <article class="is-info"><small>Pending Renewals</small><strong>${c.pendingRenewals || 0}</strong></article>
    </div>`;
}

function saRenToolbar() {
    return `<div class="sa-ren-tools">
        <input id="saRenSearch" type="search" placeholder="Search shop, owner, or package" autocomplete="off">
        <select id="saRenStatus">
            <option value="all">All</option>
            <option value="active">Active</option>
            <option value="expiring">Expiring Soon</option>
            <option value="expired">Expired</option>
        </select>
        <button type="button" class="sa-add" id="saRenReload">Refresh</button>
    </div>`;
}

function saPaintAdminSubscriptions() {
    const host = document.getElementById('saSubRenewal');
    if (!host) return;
    host.innerHTML = `
        ${saRenKpi(saRenData.counts)}
        <section class="sa-card sa-ren-shops">
            <div class="sa-head"><h3>Shop Subscriptions &amp; Renewals</h3></div>
            ${saRenToolbar()}
            <p class="sa-note-line" id="saRenNote"></p>
            <div id="saRenTable"></div>
        </section>`;
    if (typeof saRenPaintTable === 'function') saRenPaintTable(saRenData.shops || []);
    saRenBind();
}

function saRenBind() {
    const search = document.getElementById('saRenSearch');
    const status = document.getElementById('saRenStatus');
    const reload = document.getElementById('saRenReload');
    if (search) search.addEventListener('input', () => saRenLoad());
    if (status) status.addEventListener('change', () => saRenLoad());
    if (reload) reload.addEventListener('click', () => saRenLoad());
}

async function saRenLoad() {
    const note = document.getElementById('saRenNote');
    const search = document.getElementById('saRenSearch');
    const status = document.getElementById('saRenStatus');
    const q = search ? search.value.trim() : '';
    const st = status ? status.value : 'all';
    const url = '/api/admin/subscriptions/overview?search=' + encodeURIComponent(q)
        + '&status=' + encodeURIComponent(st);
    const response = await fetch(url, { credentials: 'include' });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
        if (note) note.textContent = data.message || 'Could not load subscriptions.';
        return;
    }
    saRenData = data;
    const kpis = document.querySelector('#saSubRenewal .sa-ren-kpis');
    if (kpis) kpis.outerHTML = saRenKpi(data.counts);
    if (typeof saRenPaintTable === 'function') saRenPaintTable(data.shops || []);
}

async function saMountAdminSubscriptions() {
    const host = document.getElementById('saSubRenewal');
    if (!host) return;
    saPaintAdminSubscriptions();
    await saRenLoad();
}

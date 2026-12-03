let saPolicyRows = [];
let saConsentRows = [];
let saConsentQuery = { q: '', slug: '' };

function saPolicyDate(value) {
    if (!value) return '—';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '—';
    return date.toLocaleDateString('en-GB');
}

function saPolicyCard(row) {
    return `<article class="sa-card sa-policy-card">
        <h3>${saText(row.title)}</h3>
        <p>${saText(row.slug)}</p>
        <div class="sa-policy-tags">
            <span class="sa-policy-badge">${saText(row.status)}</span>
            <span class="sa-policy-badge">v${saText(row.version)}</span>
            <span class="sa-policy-badge">${saText(row.audience)}</span>
        </div>
        <p>Effective ${saText(saPolicyDate(row.effectiveDate))}</p>
        <button type="button" class="sa-add" data-policy-edit="${saText(row.slug)}">Edit Policy</button>
    </article>`;
}

function saConsentRowHtml(row) {
    return `<tr>
        <td>${saText(row.userRole || '—')}</td>
        <td>${saText(row.userId || '—')}</td>
        <td>${saText(row.shopId || '—')}</td>
        <td>${saText(row.policySlug)}</td>
        <td>${saText(row.policyVersion)}</td>
        <td>${saText(row.ipAddress || '—')}</td>
        <td>${saText(saPolicyDate(row.acceptedAt))}</td>
    </tr>`;
}

function saPaintPolicyPage() {
    const root = document.getElementById('saPolicies');
    if (!root) return;
    const cards = saPolicyRows.map(saPolicyCard).join('')
        || '<p class="sa-muted">No policies yet.</p>';
    const consents = saConsentRows.map(saConsentRowHtml).join('')
        || '<tr><td colspan="7">No consent records yet.</td></tr>';
    root.innerHTML = `
        ${saHead('Policies & Legal', 'Edit published marketplace policies. Seeded text is used only when the database is empty.')}
        <div class="sa-policy-grid">${cards}</div>
        <section class="sa-card" style="margin-top:18px">
            <h3>Consent log</h3>
            <div class="sa-consent-tools">
                <input id="saConsentQ" type="search" placeholder="Search role, slug, IP, version" autocomplete="off" value="${saText(saConsentQuery.q)}">
                <select id="saConsentSlug">
                    <option value="">All policies</option>
                    ${saPolicyRows.map((row) => `<option value="${saText(row.slug)}"${row.slug === saConsentQuery.slug ? ' selected' : ''}>${saText(row.title)}</option>`).join('')}
                </select>
                <button type="button" class="sa-add" id="saConsentSearch">Search</button>
            </div>
            <div class="sa-table"><table>
                <thead><tr>
                    <th>Role</th><th>User</th><th>Shop</th><th>Policy</th>
                    <th>Version</th><th>IP</th><th>Accepted</th>
                </tr></thead>
                <tbody>${consents}</tbody>
            </table></div>
        </section>`;
    root.querySelectorAll('[data-policy-edit]').forEach((btn) => {
        btn.addEventListener('click', () => {
            const row = saPolicyRows.find((item) => item.slug === btn.dataset.policyEdit);
            if (row && typeof saOpenPolicyEditor === 'function') saOpenPolicyEditor(row);
        });
    });
    document.getElementById('saConsentSearch')?.addEventListener('click', () => {
        saMountPolicies().catch(() => {});
    });
}

async function saFetchConsents() {
    const q = document.getElementById('saConsentQ')?.value || saConsentQuery.q || '';
    const slug = document.getElementById('saConsentSlug')?.value || saConsentQuery.slug || '';
    saConsentQuery = { q, slug };
    const query = new URLSearchParams();
    if (q) query.set('q', q);
    if (slug) query.set('slug', slug);
    const response = await fetch('/api/admin/policies/consents?' + query.toString(), {
        credentials: 'include'
    });
    const data = await response.json().catch(() => ({}));
    saConsentRows = Array.isArray(data.consents) ? data.consents : [];
}

async function saMountPolicies() {
    const root = document.getElementById('saPolicies');
    if (!root) return;
    const response = await fetch('/api/admin/policies', { credentials: 'include' });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
        root.innerHTML = '<section class="sa-card"><h2>Could not load policies.</h2></section>';
        return;
    }
    saPolicyRows = Array.isArray(data.policies) ? data.policies : [];
    await saFetchConsents().catch(() => { saConsentRows = []; });
    saPaintPolicyPage();
}

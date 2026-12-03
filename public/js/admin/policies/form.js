function saPolicyInputDate(value) {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    return date.toISOString().slice(0, 10);
}

function saPolicyPreviewHtml(text) {
    const blocks = String(text || '').split(/\n{2,}/).map((part) => part.trim()).filter(Boolean);
    return blocks.map((part) => '<p>' + saText(part).replace(/\n/g, '<br>') + '</p>').join('')
        || '<p class="sa-muted">Nothing to preview.</p>';
}

function saPolicyEditorFields(row) {
    return `
        <div class="sa-policy-tabs">
            <button type="button" class="ghost is-on" data-poltab="edit">Edit</button>
            <button type="button" class="ghost" data-poltab="preview">Live Preview</button>
            <button type="button" class="ghost" data-poltab="history">Version History</button>
        </div>
        <div data-polpanel="edit">
            <div class="sa-policy-grid2">
                <label>Title<input id="saPolTitle" autocomplete="off" value="${saText(row.title)}"></label>
                <label>Audience
                    <select id="saPolAudience">
                        ${['platform', 'shopkeeper', 'customer', 'all'].map((item) =>
        `<option${item === row.audience ? ' selected' : ''}>${item}</option>`).join('')}
                    </select>
                </label>
                <label>Version<input id="saPolVersion" autocomplete="off" value="${saText(row.version)}"></label>
                <label>Effective Date<input id="saPolDate" type="date" value="${saPolicyInputDate(row.effectiveDate)}"></label>
                <label>Status
                    <select id="saPolStatus">
                        <option value="draft"${row.status === 'draft' ? ' selected' : ''}>Draft</option>
                        <option value="published"${row.status !== 'draft' ? ' selected' : ''}>Published</option>
                    </select>
                </label>
                <label>Change note<input id="saPolNote" autocomplete="off" placeholder="Why this update"></label>
            </div>
            <label class="sa-policy-check">
                <input id="saPolForce" type="checkbox"${row.forceReacceptance ? ' checked' : ''}>
                Force re-acceptance
            </label>
            <label>Content
                <textarea id="saPolContent" class="sa-policy-content">${saText(row.content)}</textarea>
            </label>
        </div>
        <div data-polpanel="preview" hidden>
            <div class="sa-policy-preview" id="saPolPreview"></div>
        </div>
        <div data-polpanel="history" hidden>
            <div class="sa-table"><table>
                <thead><tr><th>Version</th><th>When</th><th>By</th><th>Note</th></tr></thead>
                <tbody id="saPolHistory"><tr><td colspan="4">Loading…</td></tr></tbody>
            </table></div>
        </div>`;
}

function saBindPolicyTabs(wrap, row) {
    wrap.querySelectorAll('[data-poltab]').forEach((btn) => {
        btn.addEventListener('click', () => {
            wrap.querySelectorAll('[data-poltab]').forEach((el) => el.classList.toggle('is-on', el === btn));
            wrap.querySelectorAll('[data-polpanel]').forEach((panel) => {
                panel.hidden = panel.dataset.polpanel !== btn.dataset.poltab;
            });
            if (btn.dataset.poltab === 'preview') {
                document.getElementById('saPolPreview').innerHTML =
                    saPolicyPreviewHtml(document.getElementById('saPolContent').value);
            }
            if (btn.dataset.poltab === 'history') saLoadPolicyHistory(row.slug);
        });
    });
}

async function saLoadPolicyHistory(slug) {
    const body = document.getElementById('saPolHistory');
    if (!body) return;
    const response = await fetch('/api/admin/policies/' + encodeURIComponent(slug) + '/history', {
        credentials: 'include'
    });
    const data = await response.json().catch(() => ({}));
    const rows = Array.isArray(data.history) ? data.history : [];
    body.innerHTML = rows.map((item) => `<tr>
        <td>${saText(item.version)}</td>
        <td>${saText(typeof saPolicyDate === 'function' ? saPolicyDate(item.createdAt) : item.createdAt)}</td>
        <td>${saText(item.updatedBy)}</td>
        <td>${saText(item.changeNote)}</td>
    </tr>`).join('') || '<tr><td colspan="4">No previous versions.</td></tr>';
}

function saPolicyPayload() {
    return {
        title: document.getElementById('saPolTitle').value,
        audience: document.getElementById('saPolAudience').value,
        version: document.getElementById('saPolVersion').value,
        effectiveDate: document.getElementById('saPolDate').value,
        status: document.getElementById('saPolStatus').value,
        changeNote: document.getElementById('saPolNote').value,
        forceReacceptance: document.getElementById('saPolForce').checked,
        content: document.getElementById('saPolContent').value
    };
}

async function saSavePolicy(slug) {
    const response = await fetch('/api/admin/policies/' + encodeURIComponent(slug), {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(saPolicyPayload())
    });
    const data = await response.json().catch(() => ({}));
    const note = document.getElementById('saFormNote');
    if (!response.ok) {
        if (note) note.textContent = data.message || 'Could not save policy.';
        return;
    }
    const modal = document.getElementById('saShopModal');
    if (modal) modal.remove();
    if (typeof saMountPolicies === 'function') await saMountPolicies();
}

function saOpenPolicyEditor(row) {
    if (typeof saShopModal !== 'function') return;
    saShopModal('Edit Policy', saPolicyEditorFields(row),
        '<button type="button" id="saFormCancel">Cancel</button><button class="sa-add" type="submit">Save Policy</button>');
    const wrap = document.getElementById('saShopModal');
    const card = wrap && wrap.querySelector('.sa-modal');
    if (card) card.classList.add('sa-policy-modal');
    document.getElementById('saFormCancel').onclick = () => wrap.remove();
    saBindPolicyTabs(wrap, row);
    wrap.querySelector('form').onsubmit = (event) => {
        event.preventDefault();
        saSavePolicy(row.slug).catch(() => {});
    };
}

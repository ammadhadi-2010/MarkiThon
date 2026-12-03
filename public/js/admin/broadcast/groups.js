function saBcMemberLine(group, member) {
    return `<div class="sa-bc-member">
        <span>${saText(member.shopName)} · ${saText(member.phone || member.email || '')}</span>
        <button type="button" class="ghost" data-bc-remove="${group.id}" data-shop="${member.shopId}">Remove</button>
    </div>`;
}

function saPaintBcGroups() {
    const root = document.getElementById('saBcGroups');
    if (!root) return;
    const shopOpts = saBcShops.map((row) =>
        `<option value="${row.shopId}">${saText(row.shopName)}</option>`).join('');
    const cards = saBcGroups.map((group) => `
        <article class="sa-card sa-bc-groups" style="margin-bottom:10px">
            <h3>${saText(group.name)}</h3>
            <p class="sa-muted">${saText(group.description || 'No description')}</p>
            ${(group.members || []).map((row) => saBcMemberLine(group, row)).join('') || '<p class="sa-muted">No members yet.</p>'}
            <label>Add shopkeeper
                <select data-bc-add="${group.id}">
                    <option value="">Select shop</option>${shopOpts}
                </select>
            </label>
        </article>`).join('') || '<p class="sa-muted">No groups yet.</p>';
    root.innerHTML = `
        <section class="sa-card sa-bc-groups">
            <h3>WhatsApp-style groups</h3>
            <label>Group name<input id="saBcGroupName" autocomplete="off" placeholder="Lahore shops"></label>
            <label>Description<input id="saBcGroupDesc" autocomplete="off" placeholder="Optional"></label>
            <div class="sa-bc-actions">
                <button type="button" class="sa-add" id="saBcCreateGroup">Create group</button>
            </div>
        </section>
        ${cards}`;
    document.getElementById('saBcCreateGroup').addEventListener('click', () => {
        saBcCreateGroup().catch((err) => window.alert(err.message));
    });
    root.querySelectorAll('[data-bc-add]').forEach((select) => {
        select.addEventListener('change', () => {
            const shopId = Number(select.value);
            if (!shopId) return;
            saBcChangeMembers(select.dataset.bcAdd, { add: [shopId] }).catch((err) => window.alert(err.message));
        });
    });
    root.querySelectorAll('[data-bc-remove]').forEach((btn) => {
        btn.addEventListener('click', () => {
            saBcChangeMembers(btn.dataset.bcRemove, { remove: [Number(btn.dataset.shop)] })
                .catch((err) => window.alert(err.message));
        });
    });
}

async function saBcCreateGroup() {
    const name = document.getElementById('saBcGroupName').value;
    const description = document.getElementById('saBcGroupDesc').value;
    const response = await fetch('/api/admin/broadcast/groups', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, description })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.message || 'Could not create group.');
    await saMountBroadcast();
}

async function saBcChangeMembers(id, body) {
    const response = await fetch('/api/admin/broadcast/groups/' + encodeURIComponent(id) + '/members', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.message || 'Could not update members.');
    await saMountBroadcast();
}

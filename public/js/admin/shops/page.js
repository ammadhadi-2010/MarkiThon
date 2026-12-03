async function saProSave(shop, patch, noteText) {
    const note = document.getElementById('saProNote');
    if (note) note.textContent = noteText || 'Saving…';
    document.querySelectorAll('.sa-pro-actions button').forEach((btn) => { btn.disabled = true; });
    try {
        const response = await fetch('/api/platform/shops/' + encodeURIComponent(shop.id), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify(patch)
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
            if (note) note.textContent = data.message || 'Could not update this shop.';
            document.querySelectorAll('.sa-pro-actions button').forEach((btn) => { btn.disabled = false; });
            return;
        }
        if (note) note.textContent = data.message || 'Shop updated.';
        await saMountShopPage(shop.id);
    } catch (error) {
        if (note) note.textContent = 'Could not reach the server.';
        document.querySelectorAll('.sa-pro-actions button').forEach((btn) => { btn.disabled = false; });
    }
}

function saBindShopPage(shop) {
    const packBtn = document.getElementById('saEditPack');
    const packForm = document.getElementById('saPackForm');
    if (packBtn && packForm) {
        packBtn.addEventListener('click', () => { packForm.hidden = false; });
        packForm.addEventListener('submit', (event) => {
            event.preventDefault();
            saProSave(shop, {
                selectedPackage: document.getElementById('saPagePack').value,
                package: document.getElementById('saPagePack').value,
                billingCycle: document.getElementById('saPageCycle').value,
                subscriptionEndDate: document.getElementById('saPageEnd').value
            }, 'Saving package…');
        });
    }
    const extendBtn = document.getElementById('saPageExtend');
    if (extendBtn) {
        extendBtn.addEventListener('click', () => {
            saProSave(shop, { extendDays: 30 }, 'Extending subscription…');
        });
    }
    document.querySelectorAll('[data-pro]').forEach((button) => {
        button.addEventListener('click', () => {
            if (button.disabled) return;
            const label = button.dataset.pro === 'Active' ? 'Approving…' : 'Suspending…';
            saProSave(shop, { status: button.dataset.pro }, label);
        });
    });
}

async function saMountShopPage(id) {
    saPaintNav('shops');
    if (typeof saPaintTop === 'function') saPaintTop();
    const response = await fetch('/api/platform/shops/' + encodeURIComponent(id), { credentials: 'include' });
    if (!response.ok) {
        document.getElementById('saView').innerHTML = '<section class="sa-card"><h2>Shop not found</h2><p><a class="sa-back" href="/admin#shops">← Back to Shops List</a></p></section>';
        return;
    }
    const data = await response.json();
    saPaintShopPage(data.shop, data.metrics || { tracked: false });
}

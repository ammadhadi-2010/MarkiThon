let saExLinkMap = { cats: {}, subs: {} };

function saExIsLinked(kind, id) {
    const key = String(id || '');
    if (kind === 'subcategory') return Boolean(saExLinkMap.subs[key]);
    return Boolean(saExLinkMap.cats[key]);
}

async function saExRefreshLinks() {
    try {
        const response = await fetch('/api/admin/explore-categories', { credentials: 'include' });
        const data = await response.json().catch(() => ({}));
        saExLinkMap = { cats: {}, subs: {} };
        (data.categories || []).forEach((row) => {
            if (row.subcategoryId) saExLinkMap.subs[String(row.subcategoryId)] = row.id;
            else if (row.categoryId) saExLinkMap.cats[String(row.categoryId)] = row.id;
        });
        if (document.getElementById('saCategories')) saPaintCategories();
    } catch (error) {
        saExLinkMap = { cats: {}, subs: {} };
    }
}

async function saExPromote(kind, categoryId, subcategoryId) {
    const already = kind === 'subcategory'
        ? saExLinkMap.subs[String(subcategoryId)]
        : saExLinkMap.cats[String(categoryId)];
    if (already) {
        location.hash = 'explore';
        return;
    }
    const response = await fetch('/api/admin/explore-categories', {
        method: 'POST',
        credentials: 'include',
        body: JSON.stringify({
            sourceType: kind,
            categoryId,
            subcategoryId: kind === 'subcategory' ? subcategoryId : '',
            isFeaturedOnHome: true,
            isActive: true
        })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
        if (typeof saCatToast === 'function') saCatToast(data.message || 'Could not add to Explore.', true);
        else window.alert(data.message || 'Could not add to Explore.');
        return;
    }
    if (typeof saCatToast === 'function') saCatToast(data.message || 'Added to Explore.');
    await saExRefreshLinks();
}

document.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-ex-promote]');
    if (!btn) return;
    event.preventDefault();
    event.stopPropagation();
    saExPromote(btn.getAttribute('data-ex-promote'), btn.getAttribute('data-cat-id') || '',
        btn.getAttribute('data-sub-id') || '');
});

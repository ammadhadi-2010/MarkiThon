function saExThumb(url, name) {
    const src = String(url || '').trim();
    if (!src) {
        return `<span class="sa-ex-ph">${saText(String(name || 'C').slice(0, 1).toUpperCase())}</span>`;
    }
    return `<img src="${saText(src)}" alt="" onerror="this.onerror=null;this.remove();">`;
}

function saExBadge(on, yes, no) {
    return on
        ? `<span class="sa-ex-ok">${yes}</span>`
        : `<span class="sa-ex-off">${no}</span>`;
}

function saExKind(row) {
    if (row.sourceType === 'subcategory') return saExBadge(true, 'Subcategory', '');
    if (row.sourceType === 'category') return saExBadge(true, 'Category', '');
    return saExBadge(false, '', 'Custom');
}

function saExRow(row) {
    return `<tr>
        <td class="sa-ex-thumb">${saExThumb(row.imageurl, row.name)}</td>
        <td>
            <strong>${saText(row.name)}</strong>
            <div class="sa-muted">${saText(row.parentPath || '/' + row.slug)}</div>
            ${saExKind(row)}
        </td>
        <td>${saText(row.sortOrder)}</td>
        <td>${saExBadge(row.isFeaturedOnHome, 'On home', 'Hidden')}</td>
        <td>${saExBadge(row.isActive, 'Active', 'Inactive')}</td>
        <td class="sa-ex-acts">
            <button type="button" class="sa-ex-edit" data-ex-edit="${row.id}">Edit</button>
            <button type="button" class="sa-ex-del" data-ex-del="${row.id}">Delete</button>
        </td>
    </tr>`;
}

function saExCard(row) {
    return `<article class="sa-ex-card">
        <div class="sa-ex-thumb">${saExThumb(row.imageurl, row.name)}</div>
        <div>
            <strong>${saText(row.name)}</strong>
            <p class="sa-muted">${saText(row.parentPath || '/' + row.slug)}</p>
            <p>${saExKind(row)} ${saExBadge(row.isFeaturedOnHome, 'On home', 'Hidden')}
               ${saExBadge(row.isActive, 'Active', 'Inactive')}</p>
        </div>
        <div class="sa-ex-acts">
            <button type="button" class="sa-ex-edit" data-ex-edit="${row.id}">Edit</button>
            <button type="button" class="sa-ex-del" data-ex-del="${row.id}">Delete</button>
        </div>
    </article>`;
}

function saPaintExploreCategories(rows) {
    const list = Array.isArray(rows) ? rows : [];
    const table = list.length
        ? `<div class="sa-table sa-ex-table"><table>
            <thead><tr><th>Image</th><th>Name</th><th>Order</th><th>Home</th><th>Status</th><th></th></tr></thead>
            <tbody>${list.map(saExRow).join('')}</tbody>
           </table></div>`
        : '<p class="sa-muted">No explore categories yet. Add the first category.</p>';
    const cards = list.length
        ? `<div class="sa-ex-cards">${list.map(saExCard).join('')}</div>`
        : '';
    document.getElementById('saView').innerHTML = `
        <div class="sa-hello">
            <h1>Explore Categories</h1>
            <p class="sa-muted">Linked to the same Categories &amp; Subcategories used for marketplace search. Images use imageurl.</p>
        </div>
        <section class="sa-card">
            <div class="sa-head">
                <h3>All categories</h3>
                <button type="button" class="sa-add" id="saExAdd">Add Category</button>
            </div>
            <p class="sa-note-line" id="saExNote"></p>
            ${table}
            ${cards}
        </section>`;
    document.getElementById('saExAdd').addEventListener('click', () => saExOpenForm(null));
    document.querySelectorAll('[data-ex-edit]').forEach((btn) => {
        btn.addEventListener('click', () => {
            const row = list.find((item) => String(item.id) === String(btn.dataset.exEdit));
            saExOpenForm(row || null);
        });
    });
    document.querySelectorAll('[data-ex-del]').forEach((btn) => {
        btn.addEventListener('click', () => saExDelete(btn.dataset.exDel));
    });
}

async function saExDelete(id) {
    if (!window.confirm('Delete this explore category?')) return;
    const note = document.getElementById('saExNote');
    if (note) note.textContent = 'Deleting…';
    const response = await fetch('/api/admin/explore-categories/' + encodeURIComponent(id), {
        method: 'DELETE',
        credentials: 'include'
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
        if (note) note.textContent = data.message || 'Could not delete this category.';
        return;
    }
    await saMountExploreCategories();
}

async function saMountExploreCategories() {
    saPaintNav('explore');
    if (typeof saPaintTop === 'function') saPaintTop();
    const response = await fetch('/api/admin/explore-categories', { credentials: 'include' });
    if (!response.ok) {
        document.getElementById('saView').innerHTML =
            '<section class="sa-card"><h2>Could not load explore categories.</h2></section>';
        return;
    }
    const data = await response.json();
    saPaintExploreCategories(data.categories || []);
}

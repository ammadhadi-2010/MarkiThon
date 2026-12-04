let saExOptions = [];

function saExOptionValue(row) {
    return (row.sourceType === 'subcategory' ? 'sub:' : 'cat:') + (row.subcategoryId || row.categoryId);
}

function saExGroupedOptions(selected) {
    const groups = {};
    saExOptions.forEach((row) => {
        const label = row.groupLabel || row.parentPath;
        if (!groups[label]) groups[label] = [];
        groups[label].push(row);
    });
    return Object.keys(groups).map((label) => {
        const opts = groups[label].map((row) => {
            const value = saExOptionValue(row);
            const taken = row.onExplore && value !== selected ? ' (on Explore)' : '';
            return `<option value="${saText(value)}"${value === selected ? ' selected' : ''}>${
                saText(row.parentPath + taken)
            }</option>`;
        }).join('');
        return `<optgroup label="${saText(label)}">${opts}</optgroup>`;
    }).join('');
}

function saExSelectedValue(item) {
    if (item && item.subcategoryId) return 'sub:' + item.subcategoryId;
    if (item && item.categoryId) return 'cat:' + item.categoryId;
    return '';
}

function saExFormFields(row) {
    const item = row || {
        name: '', slug: '', imageurl: '', sortOrder: 0,
        isFeaturedOnHome: true, isActive: true, sourceType: 'category'
    };
    const selected = saExSelectedValue(item);
    const preview = item.imageurl
        ? `<img id="saExPreviewImg" src="${saText(item.imageurl)}" alt=""
            onerror="this.onerror=null;this.style.display='none'">`
        : '<img id="saExPreviewImg" alt="" hidden>';
    return `
        <label>Search hierarchy</label>
        <input id="saExSearch" autocomplete="off" placeholder="Filter shop type, category, or subcategory">
        <label>Category / Subcategory</label>
        <select id="saExSource" required>
            <option value="">Select from Categories</option>
            ${saExGroupedOptions(selected)}
        </select>
        <p class="sa-muted" id="saExPath">${saText(item.parentPath || '')}</p>
        <label>Display name <span class="sa-muted">(optional override)</span></label>
        <input id="saExName" autocomplete="off" value="${saText(item.name)}" placeholder="Uses hierarchy name">
        <label>Slug</label>
        <input id="saExSlug" autocomplete="off" value="${saText(item.slug)}" placeholder="auto from selection">
        <label>imageurl</label>
        <input id="saExImageurl" autocomplete="off" value="${saText(item.imageurl)}"
            placeholder="https://… or /uploads/explore/…">
        <div class="sa-ex-preview">${preview}</div>
        <label>Upload image <span class="sa-muted">(sets imageurl)</span></label>
        <input id="saExFile" type="file" accept="image/png,image/jpeg,image/webp">
        <label>Sort Order</label>
        <input id="saExOrder" type="number" autocomplete="off" value="${saText(item.sortOrder || 0)}">
        <label class="sa-ex-check"><input id="saExHome" type="checkbox"${item.isFeaturedOnHome ? ' checked' : ''}>
            Featured on Home</label>
        <label class="sa-ex-check"><input id="saExActive" type="checkbox"${item.isActive !== false ? ' checked' : ''}>
            Active</label>`;
}

function saExPicked() {
    const value = (document.getElementById('saExSource') || {}).value || '';
    return saExOptions.find((row) => saExOptionValue(row) === value) || null;
}

function saExBody() {
    const picked = saExPicked();
    return {
        name: document.getElementById('saExName').value,
        slug: document.getElementById('saExSlug').value,
        imageurl: document.getElementById('saExImageurl').value,
        sortOrder: Number(document.getElementById('saExOrder').value) || 0,
        isFeaturedOnHome: document.getElementById('saExHome').checked,
        isActive: document.getElementById('saExActive').checked,
        sourceType: picked ? picked.sourceType : 'custom',
        categoryId: picked ? picked.categoryId : '',
        subcategoryId: picked ? picked.subcategoryId : '',
        parentPath: picked ? picked.parentPath : ''
    };
}

function saExFillFromPick() {
    const picked = saExPicked();
    const name = document.getElementById('saExName');
    const slug = document.getElementById('saExSlug');
    const path = document.getElementById('saExPath');
    if (!picked) return;
    if (name && !name.dataset.locked) name.value = picked.name;
    if (slug) slug.value = String(picked.name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    if (path) path.textContent = picked.parentPath;
}

function saExBindPicker() {
    const search = document.getElementById('saExSearch');
    const select = document.getElementById('saExSource');
    const name = document.getElementById('saExName');
    if (name) {
        name.addEventListener('input', () => { name.dataset.locked = name.value.trim() ? '1' : ''; });
    }
    if (select) select.addEventListener('change', saExFillFromPick);
    if (search && select) {
        search.addEventListener('input', () => {
            const q = search.value.toLowerCase();
            [...select.querySelectorAll('option')].forEach((opt) => {
                if (!opt.value) return;
                opt.hidden = Boolean(q) && !String(opt.textContent || '').toLowerCase().includes(q);
            });
        });
    }
}

function saExBindPreview() {
    const input = document.getElementById('saExImageurl');
    const img = document.getElementById('saExPreviewImg');
    if (!input || !img) return;
    const paint = () => {
        const url = input.value.trim();
        if (!url) { img.removeAttribute('src'); img.hidden = true; return; }
        img.hidden = false;
        img.style.display = '';
        img.onerror = function () { img.onerror = null; img.style.display = 'none'; };
        img.src = url;
    };
    input.addEventListener('input', paint);
    paint();
}

function saExBindUpload() {
    const file = document.getElementById('saExFile');
    if (!file) return;
    file.addEventListener('change', () => {
        const picked = file.files && file.files[0];
        const note = document.getElementById('saFormNote');
        if (!picked) return;
        const reader = new FileReader();
        reader.onload = () => {
            fetch('/api/admin/explore-categories/upload', {
                method: 'POST',
                credentials: 'include',
                body: JSON.stringify({ data: reader.result })
            }).then((res) => res.json().then((data) => ({ res, data })))
                .then(({ res, data }) => {
                    if (!res.ok) throw new Error(data.message || 'Upload failed.');
                    const field = document.getElementById('saExImageurl');
                    if (field) { field.value = data.imageurl || ''; field.dispatchEvent(new Event('input')); }
                    if (note) note.textContent = 'Image uploaded. imageurl is set.';
                })
                .catch((error) => { if (note) note.textContent = error.message || 'Upload failed.'; })
                .finally(() => { file.value = ''; });
        };
        reader.readAsDataURL(picked);
    });
}

async function saExLoadOptions() {
    const response = await fetch('/api/admin/explore-categories/options', { credentials: 'include' });
    const data = await response.json().catch(() => ({}));
    saExOptions = Array.isArray(data.options) ? data.options : [];
}

async function saExOpenForm(row) {
    const note = document.getElementById('saExNote');
    if (note) note.textContent = 'Loading categories…';
    await saExLoadOptions();
    if (note) note.textContent = '';
    const wrap = saShopModal(row ? 'Edit Explore Category' : 'Add Explore Category', saExFormFields(row),
        '<button type="button" class="sa-muted" id="saExCancel">Cancel</button>'
        + '<button class="sa-add" type="submit">Save Category</button>');
    wrap.classList.add('sa-ex-modal');
    saExBindPicker();
    saExBindPreview();
    saExBindUpload();
    document.getElementById('saExCancel').addEventListener('click', () => wrap.remove());
    wrap.querySelector('form').addEventListener('submit', (event) => {
        event.preventDefault();
        saExSave(row && row.id);
    });
}

async function saExSave(id) {
    const note = document.getElementById('saFormNote');
    if (note) note.textContent = 'Saving…';
    const url = id
        ? '/api/admin/explore-categories/' + encodeURIComponent(id)
        : '/api/admin/explore-categories';
    const response = await fetch(url, {
        method: id ? 'PUT' : 'POST',
        credentials: 'include',
        body: JSON.stringify(saExBody())
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
        if (note) note.textContent = data.message || 'Could not save this category.';
        return;
    }
    const modal = document.getElementById('saShopModal');
    if (modal) modal.remove();
    await saMountExploreCategories();
}

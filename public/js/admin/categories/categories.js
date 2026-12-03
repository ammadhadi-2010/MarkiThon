let saCatTree = [];
let saCatOpen = {};
let saCatFlash = '';
const saCatSelectedParent = {};

function saCatIcon(svg) {
    return saSvg(svg);
}

function saCatActions(shopType) {
    const type = saText(shopType);
    const parent = saText(saCatSelectedParent[shopType] || '');
    return `
        <div class="sa-cat-actions">
            <button type="button" class="sa-cat-btn is-add" data-cat-add="${type}">+ Add Category</button>
            <button type="button" class="sa-cat-btn is-sub" data-cat-sub="${type}" data-cat-parent="${parent}">+ Add Subcategory</button>
        </div>`;
}

function saCatChip(sub, cat) {
    const shop = sub.source === 'shop';
    const delId = saText(sub.id);
    const onEx = typeof saExIsLinked === 'function' && saExIsLinked('subcategory', sub.id);
    const exBtn = shop ? '' : `<button type="button" class="sa-cat-ex${onEx ? ' is-on' : ''}"
        data-ex-promote="subcategory" data-cat-id="${saText(cat && cat.id || '')}"
        data-sub-id="${delId}" title="${onEx ? 'On Explore' : 'Add to Explore'}">${onEx ? 'On Explore' : 'Add to Explore'}</button>`;
    return `<span class="sa-cat-chip${shop ? ' is-shop' : ''}" data-sub-id="${delId}">
        <em>${saText(sub.name)}</em>
        ${shop ? `<small title="${saText(sub.shopName || 'Shop')}">Shop</small>` : ''}
        ${exBtn}
        <button type="button" class="sa-cat-x" data-cat-del="${delId}"
            data-cat-kind="subcategory" title="Delete subcategory" aria-label="Delete ${saText(sub.name)}">×</button>
    </span>`;
}

function saCatQuickAdd(shopType, cat) {
    return `<form class="sa-cat-quick" data-cat-quick="1"
        data-shop-type="${saText(shopType)}"
        data-parent="${saText(cat.name)}"
        data-category-id="${saText(cat.id)}">
        <input name="subName" autocomplete="off" maxlength="80" placeholder="+ Add Subcategory" required>
        <button type="submit" title="Add subcategory">Add</button>
    </form>`;
}

function saCatSection(cat, shopType) {
    const adminChips = (cat.subcategories || []).map((sub) => saCatChip(sub, cat)).join('');
    const shopChips = (cat.shopSubs || []).map((sub) => saCatChip(sub, cat)).join('');
    const pen = saCatIcon('<path d="M4 20h4L18 10l-4-4L4 16v4z"/>');
    const selected = saCatSelectedParent[shopType] === cat.name;
    const onEx = typeof saExIsLinked === 'function' && saExIsLinked('category', cat.id);
    return `<div class="sa-cat-section${selected ? ' is-selected' : ''}" data-cat-id="${saText(cat.id)}"
        data-cat-pick="${saText(cat.name)}" data-shop-type="${saText(shopType)}">
        <div class="sa-cat-section-head">
            <div class="sa-cat-section-title">
                <span class="sa-cat-folder" aria-hidden="true">${saText(cat.icon || '📁')}</span>
                <strong>${saText(cat.name)}</strong>
                <button type="button" class="sa-cat-edit" data-cat-edit="${saText(cat.id)}"
                    title="Edit category name" aria-label="Edit ${saText(cat.name)}">${pen}</button>
                ${cat.locked ? '<span class="sa-cat-lock">Standard</span>' : ''}
                <button type="button" class="sa-cat-ex${onEx ? ' is-on' : ''}" data-ex-promote="category"
                    data-cat-id="${saText(cat.id)}" title="${onEx ? 'On Explore' : 'Add to Explore'}">${
                    onEx ? 'On Explore' : 'Add to Explore'
                }</button>
            </div>
            <button type="button" class="sa-cat-x is-row" data-cat-del="${saText(cat.id)}"
                data-cat-kind="category" title="Delete category" aria-label="Delete ${saText(cat.name)}">×</button>
        </div>
        <div class="sa-cat-chips">
            ${adminChips}${shopChips}
            ${saCatQuickAdd(shopType, cat)}
        </div>
    </div>`;
}

function saCatCard(group) {
    const open = Boolean(saCatOpen[group.shopType]);
    const body = open
        ? `<div class="sa-cat-body">${(group.categories || []).map((cat) => saCatSection(cat, group.shopType)).join('')
            || '<p class="sa-muted">No categories yet. Add the first main category.</p>'}</div>`
        : '';
    return `<article class="sa-cat-card${open ? ' is-open' : ''}" data-cat-type="${saText(group.shopType)}">
        <button type="button" class="sa-cat-head" data-cat-toggle="${saText(group.shopType)}">
            <span class="sa-cat-ico" aria-hidden="true">${group.icon || '🏪'}</span>
            <span class="sa-cat-meta">
                <strong>${saText(group.shopType)}</strong>
                <small>${saCount(group.count)} categories</small>
            </span>
            <span class="sa-cat-chev" aria-hidden="true">${open ? '▾' : '▸'}</span>
        </button>
        ${saCatActions(group.shopType)}
        ${body}
    </article>`;
}

function saPaintCategories() {
    const mark = saCatIcon('<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z"/>');
    const root = document.getElementById('saCategories');
    if (!root) return;
    root.innerHTML = `
        <div class="sa-shop-head">
            <div class="sa-shop-title">
                <div class="sa-shop-mark">${mark}</div>
                <div>
                    <h1>Categories</h1>
                    <p class="sa-muted">Shop-type hierarchy with main categories and subcategories.</p>
                </div>
            </div>
        </div>
        <div class="sa-cat-tree">${saCatTree.map(saCatCard).join('')}</div>
        <p class="sa-note-line" id="saCatNote">${saText(saCatFlash)}</p>`;
    saCatFlash = '';
}

async function saMountCategories() {
    const response = await fetch('/api/admin/categories');
    const data = await response.json();
    saCatTree = data.shopTypes || [];
    if (!Object.keys(saCatOpen).length && saCatTree[0]) {
        saCatOpen[saCatTree[0].shopType] = true;
    }
    if (saCatTree.some((row) => row.shopType === 'Crockery')) {
        saCatOpen.Crockery = true;
    }
    if (typeof saExRefreshLinks === 'function') await saExRefreshLinks();
    else saPaintCategories();
}

function saCatGroup(shopType) {
    return saCatTree.find((row) => row.shopType === shopType);
}

function saCatFind(id) {
    const key = String(id || '');
    for (const group of saCatTree) {
        for (const cat of group.categories || []) {
            if (cat.id === key) return { group, cat, sub: null };
            for (const sub of cat.subcategories || []) {
                if (sub.id === key) return { group, cat, sub };
            }
        }
    }
    return null;
}

function saCatDropLocal(id) {
    const hit = saCatFind(id);
    if (!hit) return;
    if (hit.sub) {
        hit.cat.subcategories = (hit.cat.subcategories || []).filter((row) => row.id !== id);
    } else {
        hit.group.categories = (hit.group.categories || []).filter((row) => row.id !== id);
        hit.group.count = hit.group.categories.length;
    }
}

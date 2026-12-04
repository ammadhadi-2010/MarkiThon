const MP_CAT_FALLBACK = 'data:image/svg+xml,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 110">'
    + '<rect fill="#10192c" width="160" height="110"/>'
    + '<text x="80" y="62" fill="#8b9bb8" font-size="13" text-anchor="middle">Category</text></svg>'
);

function mpCatImgFallback(img) {
    if (!img || img.getAttribute('data-fallback') === '1') {
        if (img) {
            img.onerror = null;
            img.removeAttribute('src');
            img.style.display = 'none';
            if (img.parentNode) img.parentNode.classList.add('is-noimg');
        }
        return;
    }
    img.setAttribute('data-fallback', '1');
    img.onerror = function () { mpCatImgFallback(img); };
    img.src = MP_CAT_FALLBACK;
}

function mpCatImageSrc(row) {
    return String((row && (row.imageurl || row.imageUrl || row.image)) || '').trim();
}

function mpCatImage(url, name) {
    const src = String(url || '').trim() || MP_CAT_FALLBACK;
    const alt = String(name || 'Category');
    return `<img src="${mpEscape(src)}" alt="${mpEscape(alt)}" loading="lazy"
        onerror="mpCatImgFallback(this)">`;
}

function mpCatCard(row, extraClass) {
    const name = row.name || 'Category';
    const href = '/categories/' + encodeURIComponent(row.slug || '');
    return `<a class="mp-cat ${extraClass || ''}" href="${href}" data-mpcat="${mpEscape(row.slug || '')}">
        ${mpCatImage(mpCatImageSrc(row), name)}
        <span><strong>${mpEscape(name)}</strong></span>
    </a>`;
}

function mpCategoriesMarkup() {
    return `
    <section class="mp-block" id="categories">
        <div class="mp-head">
            <div>
                <h2>Explore Categories</h2>
            </div>
            <a href="/categories">View All Categories</a>
        </div>
        <div class="mp-cats" id="mpExploreStrip"><p class="mp-empty">Loading categories…</p></div>
    </section>`;
}

async function mpFetchExploreCategories(featured) {
    const query = featured ? '?featured=true' : '';
    const res = await fetch('/api/explore-categories' + query);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return [];
    return Array.isArray(data.categories) ? data.categories : [];
}

async function mpLoadExploreStrip(root) {
    const strip = (root || document).querySelector('#mpExploreStrip');
    if (!strip) return [];
    try {
        let rows = await mpFetchExploreCategories(true);
        if (!rows.length) rows = await mpFetchExploreCategories(false);
        strip.innerHTML = rows.length
            ? rows.map((row) => mpCatCard(row)).join('')
            : '<p class="mp-empty">No categories yet.</p>';
        return rows;
    } catch (error) {
        strip.innerHTML = '<p class="mp-empty">Could not load categories.</p>';
        return [];
    }
}

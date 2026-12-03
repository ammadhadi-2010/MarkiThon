function mpExplorePageMarkup(slug) {
    const title = slug ? 'Category' : 'All Categories';
    return `
    <section class="mp-block mp-explore-page" id="mpExplorePage">
        <div class="mp-head">
            <div>
                <p class="mp-crumb"><a href="/">Home</a> <span>›</span> <a href="/categories">Categories</a></p>
                <h2 id="mpExploreTitle">${title}</h2>
            </div>
            <a href="/">Back to marketplace</a>
        </div>
        <div class="mp-cats mp-cats-all" id="mpExploreGrid"><p class="mp-empty">Loading categories…</p></div>
        <div class="mp-tgrid" id="mpExploreProducts" hidden></div>
    </section>`;
}

function mpNorm(value) {
    return String(value == null ? '' : value).trim().toLowerCase();
}

function mpMatchExploreProduct(item, category) {
    const filter = (category && category.filter) || {};
    const name = mpNorm(category && category.name);
    const slug = mpNorm(category && category.slug);
    const catName = mpNorm(filter.category || category.categoryName || name);
    const subName = mpNorm(filter.subCategory || category.subcategoryName);
    const cat = mpNorm(item && item.category);
    const sub = mpNorm(item && item.subCategory);
    const title = mpNorm(item && item.title);
    if (category.sourceType === 'subcategory' && subName) {
        return sub === subName || sub === slug || (cat === catName && sub === subName);
    }
    if ((category.sourceType === 'category' || category.categoryId) && catName) {
        return cat === catName || cat === slug || cat === name || sub === catName;
    }
    return cat === name || cat === slug || sub === name || (name && title.indexOf(name) !== -1);
}

function mpPaintExploreProducts(root, category, products) {
    const grid = root.querySelector('#mpExploreProducts');
    const cats = root.querySelector('#mpExploreGrid');
    if (!grid) return;
    const rows = (products || []).filter((item) => mpMatchExploreProduct(item, category));
    cats.hidden = true;
    grid.hidden = false;
    grid.innerHTML = rows.length
        ? rows.map(mpProductCard).join('')
        : '<p class="mp-empty">No products in this category yet.</p>';
    if (typeof mpBindHearts === 'function') mpBindHearts(root);
    grid.querySelectorAll('[data-add]').forEach((btn) => {
        btn.addEventListener('click', (event) => {
            event.preventDefault();
            event.stopPropagation();
            mpAddToCart(btn.dataset.add, 1);
            mpPaintCartBadge(root);
            btn.textContent = 'Added';
        });
    });
}

async function mpLoadExplorePage(root, slug) {
    const grid = root.querySelector('#mpExploreGrid');
    const title = root.querySelector('#mpExploreTitle');
    try {
        const rows = await mpFetchExploreCategories(false);
        if (!slug) {
            if (grid) {
                grid.innerHTML = rows.length
                    ? rows.map((row) => mpCatCard(row, 'mp-cat-wide')).join('')
                    : '<p class="mp-empty">No active categories yet.</p>';
            }
            return;
        }
        const category = rows.find((row) => String(row.slug) === String(slug));
        if (!category) {
            if (title) title.textContent = 'Category not found';
            if (grid) grid.innerHTML = '<p class="mp-empty">This category is not available.</p>';
            return;
        }
        if (title) title.textContent = category.name;
        if (typeof mpLoadCatalog === 'function') {
            try { await mpLoadCatalog(); } catch (error) { /* keep empty */ }
        }
        const products = typeof mpLiveProducts !== 'undefined' ? mpLiveProducts : [];
        mpPaintExploreProducts(root, category, products);
    } catch (error) {
        if (grid) grid.innerHTML = '<p class="mp-empty">Could not load categories.</p>';
    }
}

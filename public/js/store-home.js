const OS_HOME_DEFAULTS = {
    featured: true,
    newArrivals: true,
    sale: true,
    categories: true
};

function packOsHomeState(raw) {
    const row = raw && typeof raw === 'object' ? raw : {};
    return {
        featured: row.featured !== false,
        newArrivals: row.newArrivals !== false,
        sale: row.sale !== false,
        categories: row.categories !== false
    };
}

function readOsHomeForm() {
    return packOsHomeState({
        featured: Boolean(document.getElementById('osHomeFeatured')?.checked),
        newArrivals: Boolean(document.getElementById('osHomeNew')?.checked),
        sale: Boolean(document.getElementById('osHomeSale')?.checked),
        categories: Boolean(document.getElementById('osHomeCats')?.checked)
    });
}

function paintOsHomeForm(state) {
    const data = packOsHomeState(state);
    const map = [
        ['osHomeFeatured', data.featured],
        ['osHomeNew', data.newArrivals],
        ['osHomeSale', data.sale],
        ['osHomeCats', data.categories]
    ];
    map.forEach(([id, on]) => {
        const el = document.getElementById(id);
        if (el) el.checked = Boolean(on);
    });
}

async function loadOsHomeState() {
    try {
        const data = await api.get('/api/online-store/home');
        return packOsHomeState(data && data.homeSections);
    } catch (error) {
        return { ...OS_HOME_DEFAULTS };
    }
}

async function saveOsHomeState(state) {
    const data = await api.put('/api/online-store/home', packOsHomeState(state));
    return packOsHomeState(data && data.homeSections);
}

function bindStoreHome() {
    const card = document.getElementById('osHomeCard');
    if (!card || card.dataset.bound) return;
    card.dataset.bound = '1';
    loadOsHomeState().then(paintOsHomeForm).catch((error) => showToast(error.message));
    card.querySelectorAll('input[type="checkbox"]').forEach((el) => {
        el.addEventListener('change', () => {
            saveOsHomeState(readOsHomeForm())
                .then(() => showToast('Homepage control saved.'))
                .catch((error) => showToast(error.message));
        });
    });
}

let mtViewId = '';
let mtViewStarted = 0;
let mtViewTimer = 0;
let mtViewPending = false;

function mtActivityToken() {
    try {
        return localStorage.getItem('mtAuthToken:customer')
            || localStorage.getItem('mpBuyerToken')
            || localStorage.getItem('mtAuthToken:vendor')
            || localStorage.getItem('mtAuthToken')
            || '';
    } catch (error) {
        return '';
    }
}

function mtViewContext() {
    const parts = location.pathname.split('/').filter(Boolean);
    if (parts[0] === 'product' && parts[1]) {
        const row = window.mpPdpRow || {};
        return {
            pageKind: 'product',
            productId: parts[1],
            productTitle: row.title || '',
            shopId: Number(row.shopId) || (typeof mtSourceShopId === 'function' ? mtSourceShopId() : 0),
            shopName: row.shopName || row.tagline || ''
        };
    }
    if (parts[0] === 'categories') {
        return { pageKind: 'category', categorySlug: parts[1] || 'all' };
    }
    if (document.getElementById('sfRoot')) {
        const shop = window.sfShop || {};
        return {
            pageKind: 'shop',
            shopId: Number(shop.shopId) || 0,
            shopName: shop.shopName || ''
        };
    }
    return null;
}

function mtViewHeaders() {
    const token = mtActivityToken();
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = 'Bearer ' + token;
    return headers;
}

function mtPingView() {
    if (!mtViewId) return;
    const seconds = Math.max(1, Math.round((Date.now() - mtViewStarted) / 1000));
    fetch('/api/activity/ping', {
        method: 'POST',
        credentials: 'include',
        headers: mtViewHeaders(),
        body: JSON.stringify({ id: mtViewId, seconds }),
        keepalive: true
    }).catch(() => {});
}

function mtStartPageView() {
    const token = mtActivityToken();
    const ctx = mtViewContext();
    if (!token || !ctx) return;
    if (ctx.pageKind === 'shop' && !ctx.shopId) {
        setTimeout(mtStartPageView, 700);
        return;
    }
    if (ctx.pageKind === 'product' && !ctx.productTitle) {
        setTimeout(mtStartPageView, 700);
        return;
    }
    if (mtViewId || mtViewPending) return;
    mtViewPending = true;
    fetch('/api/activity/view', {
        method: 'POST',
        credentials: 'include',
        headers: mtViewHeaders(),
        body: JSON.stringify(Object.assign({ path: location.pathname }, ctx))
    }).then((res) => res.json().catch(() => ({}))).then((data) => {
        if (!data || !data.view || !data.view.id) {
            mtViewPending = false;
            return;
        }
        mtViewId = data.view.id;
        mtViewStarted = Date.now();
        if (mtViewTimer) clearInterval(mtViewTimer);
        mtViewTimer = setInterval(mtPingView, 15000);
    }).catch(() => { mtViewPending = false; });
}

document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') mtPingView();
});
window.addEventListener('pagehide', mtPingView);
document.addEventListener('DOMContentLoaded', () => setTimeout(mtStartPageView, 400));

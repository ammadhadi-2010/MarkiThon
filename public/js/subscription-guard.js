(function subscriptionGuard() {
    const KEY = 'mtSubGuard';
    const WRITE = /\/api\/(products|stock|retail|wholesale|sales|returns|expenses|catalog|bills)(\/|$)/i;
    const WRITE_STORE = /\/api\/online-store\/(products|home|banner|branding|theme|stickers)(\/|$)/i;
    const nativeFetch = window.fetch.bind(window);

    function readState() {
        try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (error) { return {}; }
    }

    function writeState(next) {
        localStorage.setItem(KEY, JSON.stringify(next));
    }

    function storeSync(payload) {
        const sub = payload && (payload.subscription || payload.term) || payload || {};
        const end = sub.subscriptionEndDate || '';
        const serverNow = Number(payload && payload.serverNow || sub.serverNow || Date.now());
        writeState({
            endDate: end,
            status: sub.subscriptionStatus || '',
            plan: sub.subscriptionPlan || '',
            serverNow,
            fetchedAt: Date.now(),
            lastObservedTime: Math.max(Date.now(), Number(readState().lastObservedTime) || 0)
        });
    }

    function isWriteUrl(url) {
        const path = String(url || '');
        return WRITE.test(path) || WRITE_STORE.test(path);
    }

    function isBlocked() {
        const state = readState();
        const now = Date.now();
        const last = Number(state.lastObservedTime) || 0;
        const online = typeof navigator !== 'undefined' ? navigator.onLine !== false : true;
        if (!online && last && now < last - 2000) return true;
        if (state.status === 'expired') return true;
        const end = Date.parse(state.endDate);
        if (Number.isFinite(end)) {
            const skew = Number(state.serverNow) && Number(state.fetchedAt)
                ? (now - Number(state.fetchedAt))
                : 0;
            const clock = Number(state.serverNow) ? Number(state.serverNow) + skew : now;
            if (clock > end) return true;
        }
        state.lastObservedTime = Math.max(now, last);
        writeState(state);
        return false;
    }

    function showLock() {
        if (typeof mtShowPackageLock === 'function') mtShowPackageLock(readState());
    }

    function blockAction() {
        showLock();
        return true;
    }

    window.mtSubGuardBlocked = isBlocked;
    window.mtSubGuardSync = storeSync;
    window.mtSubGuardLock = showLock;

    window.fetch = function mtSubFetch(input, init) {
        const url = typeof input === 'string' ? input : (input && input.url) || '';
        const method = String((init && init.method) || (input && input.method) || 'GET').toUpperCase();
        const writing = method !== 'GET' && method !== 'HEAD' && method !== 'OPTIONS' && isWriteUrl(url);
        if (writing && isBlocked()) {
            blockAction();
            return Promise.resolve(new Response(JSON.stringify({
                code: 'PACKAGE_EXPIRED',
                message: 'Your package has expired. Please renew to continue using the inventory system.',
                subscriptionEndDate: readState().endDate || null
            }), { status: 403, headers: { 'Content-Type': 'application/json' } }));
        }
        return nativeFetch(input, init).then((response) => {
            if (String(url).indexOf('/api/auth/vendor/me') !== -1
                || String(url).indexOf('/api/subscription/shop') !== -1) {
                response.clone().json().then((data) => { if (data && data.subscription) storeSync(data); }).catch(() => {});
            }
            if (response.status === 403) {
                response.clone().json().then((data) => {
                    if (data && data.code === 'PACKAGE_EXPIRED') {
                        const state = readState();
                        state.status = 'expired';
                        if (data.subscriptionEndDate) state.endDate = data.subscriptionEndDate;
                        writeState(state);
                        showLock();
                    }
                }).catch(() => {});
            }
            return response;
        });
    };

    document.addEventListener('keydown', (event) => {
        if (event.key !== 'Enter') return;
        if (!isBlocked()) return;
        const form = event.target && event.target.closest
            ? event.target.closest('#view-inventory, #view-stock, #view-retail, #view-wholesale, #view-stock-in, form')
            : null;
        if (!form) return;
        event.preventDefault();
        event.stopPropagation();
        blockAction();
    }, true);

    function tick() {
        const state = readState();
        state.lastObservedTime = Math.max(Date.now(), Number(state.lastObservedTime) || 0);
        writeState(state);
        if (isBlocked() && !window.mtPackLockDismissed) showLock();
        if (!isBlocked() && typeof mtHidePackageLock === 'function') mtHidePackageLock();
    }

    setInterval(tick, 30000);
    document.addEventListener('DOMContentLoaded', () => {
        nativeFetch('/api/auth/vendor/me', { credentials: 'include' })
            .then((res) => res.json().then((data) => ({ res, data })))
            .then(({ res, data }) => { if (res.ok) storeSync(data); })
            .catch(() => {});
        tick();
    });
}());

(function vendorAppGate() {
    const path = String(location.pathname || '');

    function isSettingsPath(value) {
        return value === '/settings' || value.indexOf('/settings/') === 0
            || value === '/store-settings' || value.indexOf('/store-settings/') === 0;
    }

    function isShopOpPath(value) {
        const hash = String(location.hash || '').replace(/^#\/?/, '');
        if (hash && hash !== 'settings') return true;
        if (isSettingsPath(value)) return false;
        return value === '/app' || value.indexOf('/app/') === 0
            || value === '/dashboard' || value.indexOf('/dashboard/') === 0
            || value === '/inventory' || value.indexOf('/inventory/') === 0
            || value === '/customers' || value.indexOf('/customers/') === 0
            || value === '/expenses' || value.indexOf('/expenses/') === 0
            || value === '/return-vouchers' || value.indexOf('/return-vouchers/') === 0
            || value === '/vendor/dashboard' || value.indexOf('/vendor/dashboard/') === 0
            || value === '/index.html'
            || value === '/online-store/products' || value.indexOf('/online-store/products') === 0;
    }

    function vendorToken() {
        if (typeof shopkeeperToken === 'function') return shopkeeperToken();
        return localStorage.getItem('mtAuthToken:vendor')
            || localStorage.getItem('mtAuthToken')
            || '';
    }

    function localApproved() {
        if (typeof shopIsApproved === 'function') return shopIsApproved();
        try {
            const user = JSON.parse(localStorage.getItem('mtVendorUser')
                || localStorage.getItem('vendor') || '{}');
            if (user.opsUnlocked === true) return true;
            return (user.status === 'Active' || user.isApproved === true)
                && user.isSetupCompleted === true;
        } catch (error) {
            return false;
        }
    }

    function pendingSession() {
        return Boolean(vendorToken()) && !localApproved();
    }

    if (typeof authIsSignedOut === 'function' && authIsSignedOut()) {
        if (isShopOpPath(path) || isSettingsPath(path)) {
            location.replace('/login?signedOut=1');
        }
        return;
    }

    const adminToken = localStorage.getItem('mtAuthToken:admin') || '';
    try {
        const token = adminToken || vendorToken();
        if (token && token.indexOf('.') > 0) {
            const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
            if (payload && payload.role === 'admin') {
                location.replace('/admin');
                return;
            }
        }
    } catch (error) {
        /* Continue with shopkeeper session check. */
    }

    if (!isShopOpPath(path) && !isSettingsPath(path)) return;
    window.mtAuthReady = false;
    if (isShopOpPath(path) && pendingSession()) location.replace('/settings');
    if (!navigator.onLine && localApproved() && isShopOpPath(path)) return;

    const token = vendorToken();
    const headers = {};
    if (token) headers.Authorization = 'Bearer ' + token;

    fetch('/api/auth/vendor/me', { credentials: 'include', headers })
        .then((response) => response.json().then((data) => ({ response, data })))
        .then(({ response, data }) => {
            window.mtAuthReady = true;
            if (typeof authIsSignedOut === 'function' && authIsSignedOut()) {
                location.replace('/login?signedOut=1');
                return;
            }
            if (response.ok && data.user) {
                if (typeof shopApplyApproval === 'function') shopApplyApproval(data.user);
                const unlocked = data.user.opsUnlocked === true
                    || ((data.user.status === 'Active' || data.user.isApproved === true)
                        && data.user.isSetupCompleted === true);
                if (unlocked) return;
                if (isShopOpPath(location.pathname)) location.replace('/settings');
                return;
            }
            if (!navigator.onLine && localApproved()) return;
            if (response.status === 401 || response.status === 403) {
                if (typeof authMarkSignedOut === 'function') authMarkSignedOut();
                location.replace('/login?signedOut=1');
            }
        })
        .catch(() => {
            window.mtAuthReady = true;
            if (typeof authIsSignedOut === 'function' && authIsSignedOut()) return;
            if (isShopOpPath(location.pathname) && pendingSession()) {
                location.replace('/settings');
            }
        });
}());

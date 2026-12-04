(function shopkeeperHome() {
    const path = String(location.pathname || '/');
    const skip = path === '/app' || path.indexOf('/app/') === 0
        || path === '/dashboard' || path.indexOf('/dashboard/') === 0
        || path === '/settings' || path.indexOf('/settings/') === 0
        || path === '/admin' || path.indexOf('/admin') === 0
        || path.indexOf('/store/') === 0
        || path.indexOf('/product/') === 0;
    if (skip) return;
    const buyerOnly = Boolean(localStorage.getItem('mpBuyerToken'))
        && !localStorage.getItem('mtAuthToken:vendor');
    if (buyerOnly) return;

    function localApproved() {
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
    if (localApproved()) {
        location.replace('/dashboard');
        return;
    }

    const token = localStorage.getItem('mtAuthToken:admin')
        || localStorage.getItem('mtAuthToken:vendor')
        || localStorage.getItem('mtAuthToken')
        || '';
    try {
        if (token && token.indexOf('.') > 0) {
            const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
            if (payload && payload.role === 'admin') return;
        }
    } catch (error) {
        /* Continue with shopkeeper home check. */
    }
    const headers = {};
    if (token) headers.Authorization = 'Bearer ' + token;
    const url = typeof apiUrl === 'function' ? apiUrl('/api/auth/vendor/me') : '/api/auth/vendor/me';

    fetch(url, { credentials: 'include', headers })
        .then((response) => (response.ok ? response.json() : null))
        .then((data) => {
            const user = data && data.user;
            if (!user) return;
            const unlocked = user.opsUnlocked === true
                || ((user.status === 'Active' || user.isApproved === true)
                    && user.isSetupCompleted === true);
            if (!unlocked) return;
            try {
                localStorage.setItem('vendor', JSON.stringify(user));
                localStorage.setItem('mtVendorUser', JSON.stringify(user));
                if (data.token) {
                    localStorage.setItem('mtAuthToken:vendor', data.token);
                    localStorage.setItem('mtAuthToken', data.token);
                }
                if (data.shopId || user.shopId) {
                    localStorage.setItem('mtShopId', String(data.shopId || user.shopId));
                }
            } catch (error) {
                /* Ignore quota errors. */
            }
            location.replace('/dashboard');
        })
        .catch(() => {});
}());

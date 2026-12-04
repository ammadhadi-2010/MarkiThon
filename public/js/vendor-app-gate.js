(function vendorAppGate() {
    const path = String(location.pathname || '');
    const needsApproval = path === '/app' || path.indexOf('/app/') === 0
        || path === '/dashboard' || path.indexOf('/dashboard/') === 0
        || path === '/inventory' || path.indexOf('/inventory/') === 0
        || path === '/return-vouchers' || path.indexOf('/return-vouchers/') === 0;
    if (!needsApproval) return;

    function vendorToken() {
        if (typeof shopkeeperToken === 'function') return shopkeeperToken();
        return localStorage.getItem('mtAuthToken:vendor')
            || localStorage.getItem('mtAuthToken')
            || '';
    }

    function localApproved() {
        try {
            const user = JSON.parse(localStorage.getItem('mtVendorUser')
                || localStorage.getItem('vendor') || '{}');
            if (user.status === 'Active' || user.isApproved === true) return true;
        } catch (error) {
            /* ignore */
        }
        try {
            const token = vendorToken();
            if (!token || token.indexOf('.') < 0) return false;
            const json = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
            const payload = JSON.parse(atob(json));
            return payload && payload.role === 'vendor' && payload.status === 'Active';
        } catch (error) {
            return false;
        }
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

    if (!navigator.onLine && localApproved()) return;

    const token = vendorToken();
    const headers = {};
    if (token) headers.Authorization = 'Bearer ' + token;

    fetch('/api/auth/vendor/me', { credentials: 'include', headers })
        .then((response) => response.json().then((data) => ({ response, data })))
        .then(({ response, data }) => {
            if (response.ok && data.user) {
                const active = data.user.status === 'Active' || data.user.isApproved === true;
                if (active) return;
                localStorage.removeItem('mtAuthToken:vendor');
                location.replace('/login?reason=pending');
                return;
            }
            if (!navigator.onLine && localApproved()) return;
            if (response.status === 401 || response.status === 403) {
                location.replace('/login?reason=unauthorized&next=' + encodeURIComponent('/dashboard'));
            }
        })
        .catch(() => {
            /* Stay on the cached dashboard when offline. */
        });
}());

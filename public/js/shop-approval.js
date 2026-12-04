(function shopApprovalGate() {
    const NOTICE = 'Pending Admin Approval. Only Profile Settings is available until an admin approves your shop.';
    let liveStatus = '';

    function decodeJwt(token) {
        try {
            if (!token || token.indexOf('.') < 0) return null;
            const json = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
            return JSON.parse(atob(json));
        } catch (error) {
            return null;
        }
    }

    function vendorToken() {
        if (typeof shopkeeperToken === 'function') return shopkeeperToken();
        return localStorage.getItem('mtAuthToken:vendor') || '';
    }

    function storedUser() {
        try {
            return JSON.parse(localStorage.getItem('mtVendorUser')
                || localStorage.getItem('vendor') || '{}');
        } catch (error) {
            return {};
        }
    }

    function jwtPayload() {
        return decodeJwt(vendorToken());
    }

    function hasVendorSession() {
        const user = storedUser();
        if (user && (user.role === 'vendor' || user.shopName || user.id)) return true;
        const payload = jwtPayload();
        return Boolean(payload && (payload.role === 'vendor' || payload.role === 'shopkeeper'));
    }

    function shopIsApproved() {
        if (liveStatus) return liveStatus === 'Active';
        const user = storedUser();
        if (user.status === 'Active' || user.isApproved === true) return true;
        if (user.status && user.status !== 'Active') return false;
        const payload = jwtPayload();
        return Boolean(payload && payload.status === 'Active');
    }

    function shopIsPending() {
        const payload = jwtPayload();
        if (payload && (payload.role === 'customer' || payload.role === 'buyer')) return false;
        return hasVendorSession() && !shopIsApproved();
    }

    function paintBar() {
        let bar = document.getElementById('mtPendingBar');
        if (!bar) {
            bar = document.createElement('p');
            bar.id = 'mtPendingBar';
            bar.className = 'mt-pending-bar';
            bar.setAttribute('role', 'status');
            document.body.insertBefore(bar, document.body.firstChild);
        }
        const locked = shopIsPending();
        bar.hidden = !locked;
        bar.textContent = NOTICE;
        document.body.classList.toggle('shop-pending', locked);
    }

    function trimNav() {
        const nav = document.getElementById('sidebarNav');
        if (!nav) return;
        const locked = shopIsPending();
        nav.querySelectorAll('.nav-item').forEach((btn) => {
            const settings = btn.dataset.view === 'settings';
            btn.hidden = locked && !settings;
            if (locked) btn.classList.toggle('active', settings);
        });
    }

    function shopPaintLock() {
        paintBar();
        trimNav();
    }

    function shopApplyApproval(user) {
        if (!user) return;
        liveStatus = String(user.status || '');
        try {
            localStorage.setItem('vendor', JSON.stringify(user));
            localStorage.setItem('mtVendorUser', JSON.stringify(user));
        } catch (error) {
            /* ignore */
        }
        shopPaintLock();
        if (typeof renderNav === 'function') renderNav();
        trimNav();
        if (typeof paintDashReferral === 'function') paintDashReferral(user);
    }

    function shopGuardView(name, opts) {
        shopPaintLock();
        if (!shopIsPending() || name === 'settings') return name;
        if (!opts || !opts.skipPath) {
            if (typeof showToast === 'function') showToast(NOTICE);
        }
        if (location.pathname !== '/settings' && location.pathname.indexOf('/settings/') !== 0) {
            history.replaceState({ view: 'settings' }, '', '/settings');
        }
        return 'settings';
    }

    window.shopIsApproved = shopIsApproved;
    window.shopIsPending = shopIsPending;
    window.shopGuardView = shopGuardView;
    window.shopApplyApproval = shopApplyApproval;
    window.shopPaintLock = shopPaintLock;

    document.addEventListener('DOMContentLoaded', shopPaintLock);
}());

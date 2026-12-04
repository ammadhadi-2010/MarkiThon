(function shopApprovalGate() {
    const NOTICE = 'You remain a visitor until you submit your shopkeeper profile and an admin approves it. Only Profile Settings is available. Inventory stays locked.';
    let liveOps = null;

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

    function flagsFromUser(user) {
        const row = user || {};
        if (row.opsUnlocked === true) return { approved: true, submitted: true };
        const approved = row.status === 'Active' || row.isApproved === true;
        const submitted = row.isSetupCompleted === true;
        return { approved: Boolean(approved), submitted: Boolean(submitted) };
    }

    function shopOpsUnlocked() {
        if (liveOps) return liveOps.approved && liveOps.submitted;
        const bits = flagsFromUser(storedUser());
        return bits.approved && bits.submitted;
    }

    function shopIsApproved() {
        return shopOpsUnlocked();
    }

    function shopIsPending() {
        const payload = jwtPayload();
        if (payload && (payload.role === 'customer' || payload.role === 'buyer')
            && !hasVendorSession()) return false;
        return hasVendorSession() && !shopOpsUnlocked();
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
        document.body.classList.toggle('shop-visitor', locked);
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
        liveOps = flagsFromUser(user);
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
    window.shopOpsUnlocked = shopOpsUnlocked;
    window.shopIsPending = shopIsPending;
    window.shopGuardView = shopGuardView;
    window.shopApplyApproval = shopApplyApproval;
    window.shopPaintLock = shopPaintLock;
    window.SHOP_VISITOR_NOTICE = NOTICE;

    document.addEventListener('DOMContentLoaded', shopPaintLock);
}());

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

    function shopIsPending() {
        return !shopOpsUnlocked();
    }

    function shopRoleLabel(user) {
        const bits = flagsFromUser(Object.assign({}, storedUser(), user || {}));
        if (bits.approved && bits.submitted) return 'Shopkeeper';
        if (bits.submitted) return 'Pending Approval';
        return 'Visitor';
    }

    function shopPaintRole(user) {
        const role = document.querySelector('#topProfile .profile span, .profile span');
        if (role) role.textContent = shopRoleLabel(user);
    }

    function paintBar() {
        let bar = document.getElementById('mtPendingBar');
        if (!bar && document.body) {
            bar = document.createElement('p');
            bar.id = 'mtPendingBar';
            bar.className = 'mt-pending-bar';
            bar.setAttribute('role', 'status');
            document.body.insertBefore(bar, document.body.firstChild);
        }
        const locked = shopIsPending();
        if (bar) {
            bar.hidden = !locked;
            bar.textContent = NOTICE;
        }
        document.documentElement.classList.toggle('shop-lock-boot', locked);
        if (document.body) {
            document.body.classList.toggle('shop-pending', locked);
            document.body.classList.toggle('shop-visitor', locked);
        }
        shopPaintRole();
    }

    function trimNav() {
        const nav = document.getElementById('sidebarNav');
        if (!nav) return;
        const locked = shopIsPending();
        nav.querySelectorAll('.nav-item').forEach((btn) => {
            const settings = btn.dataset.view === 'settings';
            btn.disabled = locked && !settings;
            btn.setAttribute('aria-disabled', locked && !settings ? 'true' : 'false');
            btn.classList.toggle('shop-nav-locked', locked && !settings);
            if (locked) btn.classList.toggle('active', settings);
        });
    }

    function hideLockedViews() {
        if (!shopIsPending()) return;
        document.querySelectorAll('.view').forEach((view) => {
            view.classList.toggle('active', view.id === 'view-settings');
        });
    }

    function shopPaintLock() {
        paintBar();
        trimNav();
        hideLockedViews();
    }

    function confirmPending() {
        if (liveOps) return !(liveOps.approved && liveOps.submitted);
        const user = storedUser();
        return Boolean(user && (user.id || user.shopName || user.role === 'vendor'))
            && !shopOpsUnlocked();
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
        shopPaintRole(user);
        if (typeof renderNav === 'function') renderNav();
        trimNav();
        if (typeof paintDashReferral === 'function') paintDashReferral(user);
        if (typeof showView !== 'function') return;
        const onSettings = location.pathname === '/settings'
            || location.pathname.indexOf('/settings/') === 0;
        if (shopOpsUnlocked()) {
            const path = typeof viewFromPath === 'function'
                ? viewFromPath(location.pathname) : '';
            if (!onSettings && path) showView(path, { skipPath: true });
            return;
        }
        showView('settings', { skipPath: false, silent: true });
    }

    function shopGuardView(name, opts) {
        shopPaintLock();
        if (shopOpsUnlocked() || name === 'settings') return name === 'settings' ? 'settings' : name;
        if ((!opts || !opts.silent) && (!opts || !opts.skipPath) && typeof showToast === 'function') {
            showToast(NOTICE);
        }
        if (confirmPending() && location.pathname !== '/settings'
            && location.pathname.indexOf('/settings/') !== 0) {
            history.replaceState({ view: 'settings' }, '', '/settings');
        }
        return 'settings';
    }

    function shopLockClicks(event) {
        if (shopOpsUnlocked()) return;
        const hit = event.target.closest(
            '[data-view], [data-dashact], [data-invquick], [data-dashorder], [data-storesec]'
        );
        if (!hit || hit.dataset.view === 'settings') return;
        event.preventDefault();
        event.stopPropagation();
        if (typeof showView === 'function') showView('settings', { silent: true });
    }

    window.shopIsApproved = shopOpsUnlocked;
    window.shopOpsUnlocked = shopOpsUnlocked;
    window.shopIsPending = shopIsPending;
    window.shopGuardView = shopGuardView;
    window.shopApplyApproval = shopApplyApproval;
    window.shopPaintLock = shopPaintLock;
    window.shopRoleLabel = shopRoleLabel;
    window.shopPaintRole = shopPaintRole;
    window.SHOP_VISITOR_NOTICE = NOTICE;

    if (!shopOpsUnlocked()) document.documentElement.classList.add('shop-lock-boot');
    document.addEventListener('click', shopLockClicks, true);
    window.addEventListener('hashchange', () => {
        if (!shopOpsUnlocked() && typeof showView === 'function') {
            showView('settings', { silent: true });
        }
    });
    document.addEventListener('DOMContentLoaded', shopPaintLock);
    shopPaintLock();
}());

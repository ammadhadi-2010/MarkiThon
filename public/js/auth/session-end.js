(function authSessionEnd() {
    const SIGNED_OUT_KEY = 'mtSignedOut';
    const KEYS = [
        'mtAuthToken',
        'mtAuthToken:admin',
        'mtAuthToken:vendor',
        'mtAuthToken:customer',
        'mtAuthToken:shopkeeper',
        'vendor',
        'mtVendorUser',
        'mpBuyerToken',
        'mpBuyer',
        'mpBuyerUser',
        'mtShopId',
        'ShopId',
        'opsUnlocked'
    ];

    function storeSet(store, key, value) {
        try {
            if (value == null) store.removeItem(key);
            else store.setItem(key, value);
        } catch (error) {
            /* ignore quota / private mode */
        }
    }

    function isSignedOut() {
        try {
            if (sessionStorage.getItem(SIGNED_OUT_KEY) === '1') return true;
            if (localStorage.getItem(SIGNED_OUT_KEY) === '1') return true;
        } catch (error) {
            /* ignore */
        }
        return /(?:\?|&)signedOut=1(?:&|$)/.test(String(location.search || ''));
    }

    function markSignedOut() {
        storeSet(localStorage, SIGNED_OUT_KEY, '1');
        storeSet(sessionStorage, SIGNED_OUT_KEY, '1');
        window.mtSignedOut = true;
    }

    function clearSignedOut() {
        storeSet(localStorage, SIGNED_OUT_KEY, null);
        storeSet(sessionStorage, SIGNED_OUT_KEY, null);
        window.mtSignedOut = false;
    }

    function expireVisibleCookies() {
        const names = ['mt_token', 'mtAuthToken', 'token'];
        names.forEach((name) => {
            document.cookie = name + '=; Path=/; Max-Age=0; SameSite=Lax';
            document.cookie = name + '=; Path=/; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT';
        });
    }

    function wipeAuthKeys() {
        KEYS.forEach((key) => storeSet(localStorage, key, null));
        expireVisibleCookies();
        try {
            sessionStorage.clear();
        } catch (error) {
            /* ignore */
        }
    }

    function authClearAllSessions() {
        wipeAuthKeys();
    }

    async function authSignOutAndGo(path) {
        window.mtAuthReady = false;
        markSignedOut();
        try {
            await fetch('/api/auth/logout', {
                method: 'POST',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
                body: '{}'
            });
        } catch (error) {
            /* still wipe local session */
        }
        wipeAuthKeys();
        markSignedOut();
        window.mtAuthReady = true;
        const base = path || '/login';
        const join = base.indexOf('?') >= 0 ? '&' : '?';
        const next = /signedOut=/.test(base) ? base : base + join + 'signedOut=1';
        location.replace(next);
    }

    window.mtAuthReady = true;
    window.authIsSignedOut = isSignedOut;
    window.authClearSignedOut = clearSignedOut;
    window.authMarkSignedOut = markSignedOut;
    window.authClearAllSessions = authClearAllSessions;
    window.authSignOutAndGo = authSignOutAndGo;
    window.authIsReady = function authIsReady() {
        return window.mtAuthReady !== false;
    };
}());

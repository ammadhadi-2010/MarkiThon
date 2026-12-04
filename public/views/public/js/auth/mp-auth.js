function mpCloseProfileMenu() {
    const menu = document.getElementById('mpAuthMenu');
    const trigger = document.getElementById('mpAuthMenuBtn');
    const badge = document.getElementById('sfShopBadge');
    if (!menu) return;
    menu.classList.remove('is-open');
    menu.hidden = true;
    if (trigger) trigger.setAttribute('aria-expanded', 'false');
    if (badge) badge.setAttribute('aria-expanded', 'false');
}

function mpToggleProfileMenu() {
    const menu = document.getElementById('mpAuthMenu');
    const trigger = document.getElementById('mpAuthMenuBtn');
    const badge = document.getElementById('sfShopBadge');
    if (!menu) return;
    const open = menu.hidden || !menu.classList.contains('is-open');
    if (open) {
        menu.hidden = false;
        requestAnimationFrame(() => menu.classList.add('is-open'));
        if (trigger) trigger.setAttribute('aria-expanded', 'true');
        if (badge) badge.setAttribute('aria-expanded', 'true');
    } else {
        mpCloseProfileMenu();
    }
}

function mpBindProfileMenu(slot) {
    const trigger = slot.querySelector('#mpAuthMenuBtn');
    if (trigger) {
        trigger.addEventListener('click', (event) => {
            event.stopPropagation();
            mpToggleProfileMenu();
        });
    }
    slot.querySelectorAll('[data-mp-account]').forEach((btn) => {
        btn.addEventListener('click', () => {
            if (!mpRequireAuth('login')) return;
            mpCloseProfileMenu();
            if (typeof mpOpenAccount === 'function') mpOpenAccount(btn.getAttribute('data-mp-account'));
        });
    });
    slot.querySelectorAll('[data-mp-dashboard]').forEach((btn) => {
        btn.addEventListener('click', (event) => {
            event.preventDefault();
            event.stopPropagation();
            mpOpenDashboard();
        });
    });
    slot.querySelectorAll('[data-mp-go]').forEach((link) => {
        link.addEventListener('click', (event) => {
            event.preventDefault();
            event.stopPropagation();
            const href = link.getAttribute('data-mp-go') || link.getAttribute('href') || '';
            const openRegister = href.indexOf('/register-shop') === 0;
            if (!openRegister && !mpRequireAuth('login')) return;
            if (openRegister && !mpRequireAuth('register')) return;
            mpCloseProfileMenu();
            mpVendorGo(href);
        });
    });
    const lang = slot.querySelector('[data-mp-lang]');
    if (lang) lang.addEventListener('click', () => mpCloseProfileMenu());
    const legacy = slot.querySelector('[data-mp-vendor-entry]');
    if (legacy) legacy.addEventListener('click', mpOpenVendorEntry);
    const out = slot.querySelector('#mpLogout');
    if (out) out.addEventListener('click', mpLogoutBuyer);
}

function mpPaintAuth() {
    const slot = document.getElementById('mpAuthSlot');
    if (!slot) return;
    if (typeof mpLoadVendor === 'function' && !mpVendor && typeof mpReadStoredVendor === 'function') {
        const stored = mpReadStoredVendor();
        if (stored) mpVendor = stored;
    }
    const sessionUser = typeof mpMenuSessionUser === 'function' ? mpMenuSessionUser() : mpBuyer;
    if (!sessionUser) {
        slot.innerHTML = mpGuestPillMarkup();
        const open = slot.querySelector('#mpAuthOpen');
        if (open) open.addEventListener('click', () => mpOpenAuth('login'));
        if (typeof sfWireShopBadgeAuth === 'function') sfWireShopBadgeAuth();
        return;
    }
    slot.innerHTML = mpProfileMenuMarkup(sessionUser);
    mpBindProfileMenu(slot);
    if (typeof sfWireShopBadgeAuth === 'function') sfWireShopBadgeAuth();
}

function mpEnsureAuthShell() {
    if (document.getElementById('mpAuthModal')) return;
    document.body.insertAdjacentHTML('beforeend', mpAuthModalMarkup() + mpAccountDrawerMarkup());
    mpBindAuthModal();
    mpBindAccountDrawer();
    if (typeof bindPasswordToggles === 'function') bindPasswordToggles(document.getElementById('mpAuthModal'));
}

function mpSetAuthError(message) {
    const el = document.getElementById('mpAuthError');
    if (!el) return;
    el.hidden = !message;
    el.textContent = message || '';
}

function mpPaintAuthForm() {
    const mode = document.getElementById('mpAuthForm').dataset.mode || 'login';
    const register = mode === 'register';
    document.getElementById('mpAuthTitle').textContent = register ? 'Create account' : 'Sign In';
    document.getElementById('mpAuthNameWrap').hidden = !register;
    document.getElementById('mpAuthSubmit').textContent = register ? 'Register' : 'Sign In';
    const pass = document.getElementById('mpAuthPass');
    if (pass) pass.autocomplete = register ? 'new-password' : 'current-password';
    const links = document.getElementById('mpAuthLinks');
    if (links) {
        links.innerHTML = register
            ? '<button type="button" class="mp-auth-text" data-mp-mode="login">Sign In</button> · <a href="/">Marketplace</a>'
            : '<a href="/forgot-password">Forgot password</a> · <button type="button" class="mp-auth-text" data-mp-mode="register">Create account</button> · <a href="/">Marketplace</a>';
        links.querySelectorAll('[data-mp-mode]').forEach((btn) => {
            btn.addEventListener('click', () => mpOpenAuth(btn.getAttribute('data-mp-mode')));
        });
    }
    if (typeof mpRenderGoogleButton === 'function') mpRenderGoogleButton();
}

function mpOpenAuth(mode) {
    mpEnsureAuthShell();
    const form = document.getElementById('mpAuthForm');
    form.dataset.mode = mode || 'login';
    mpSetAuthError('');
    mpPaintAuthForm();
    document.getElementById('mpAuthModal').hidden = false;
}

function mpCloseAuth() {
    const modal = document.getElementById('mpAuthModal');
    if (modal) modal.hidden = true;
}

function mpNameFromEmail(email) {
    const prefix = String(email || '').split('@')[0]
        .replace(/[._+\-]+/g, ' ')
        .replace(/\d+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    const words = prefix.split(' ').filter(Boolean).map((word) =>
        word.charAt(0).toUpperCase() + word.slice(1).toLowerCase());
    const name = words.join(' ').trim();
    return name.length >= 2 ? name : 'Customer';
}

async function mpSubmitAuth(event) {
    event.preventDefault();
    const mode = document.getElementById('mpAuthForm').dataset.mode || 'login';
    const email = document.getElementById('mpAuthEmail').value;
    const typed = String(document.getElementById('mpAuthName').value || '').trim();
    const body = {
        channel: 'email',
        name: typed.length >= 2 ? typed : mpNameFromEmail(email),
        email,
        password: document.getElementById('mpAuthPass').value,
        referralCode: typeof mtReferralCode === 'function' ? mtReferralCode() : '',
        sourceShopId: typeof mtSourceShopId === 'function' ? mtSourceShopId() : 0
    };
    try {
        if (mode === 'register') {
            const data = await mpBuyerFetch('/register', {
                method: 'POST',
                body: JSON.stringify(body)
            });
            mpApplyBuyerSession(data);
            return;
        }
        const loginUrl = typeof apiUrl === 'function' ? apiUrl('/api/auth/login') : '/api/auth/login';
        const response = await fetch(loginUrl, {
            method: 'POST',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                email: body.email,
                password: body.password,
                referralCode: body.referralCode,
                sourceShopId: body.sourceShopId
            })
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.message || 'Could not sign in.');
        mpApplyBuyerSession(data);
    } catch (error) {
        const msg = String((error && error.message) || '');
        if (/failed to fetch|networkerror|load failed|network request failed/i.test(msg)) {
            mpSetAuthError('Could not reach the MarkiThon API (api.markithon.com). The live server is down or sleeping. This is not a wrong password.');
            return;
        }
        mpSetAuthError(msg || 'Could not sign in.');
    }
}

function mpBindAuthModal() {
    const form = document.getElementById('mpAuthForm');
    form.dataset.mode = 'login';
    form.addEventListener('submit', mpSubmitAuth);
    document.getElementById('mpAuthClose').addEventListener('click', mpCloseAuth);
    document.getElementById('mpAuthModal').addEventListener('click', (event) => {
        if (event.target.id === 'mpAuthModal') mpCloseAuth();
    });
}

function mpLogoutBuyer() {
    localStorage.removeItem(MP_BUYER_KEY);
    localStorage.removeItem(MP_BUYER_USER_KEY);
    localStorage.removeItem('mtAuthToken:vendor');
    localStorage.removeItem('mtAuthToken');
    localStorage.removeItem('mtAuthToken:admin');
    localStorage.removeItem('vendor');
    localStorage.removeItem('mtVendorUser');
    mpBuyer = null;
    mpVendor = null;
    mpAdmin = null;
    mpCloseProfileMenu();
    mpPaintAuth();
    if (typeof mpCloseAccount === 'function') mpCloseAccount();
    if (typeof mpPaintHearts === 'function') mpPaintHearts(document);
    if (location.pathname.indexOf('/profile/orders') === 0 && typeof mpMountOrders === 'function') mpMountOrders('');
}

async function mpBindAuth() {
    mpEnsureAuthShell();
    if (!window.mpAuthDocBound) {
        window.mpAuthDocBound = true;
        document.addEventListener('click', (event) => {
            if (event.target.closest('#mpAuthSlot, #sfShopBadge, #mpAuthMenu')) return;
            mpCloseProfileMenu();
        });
    }
    if (typeof mpHydrateSessions === 'function') mpHydrateSessions();
    mpPaintAuth();
    const loads = [mpLoadBuyer(), mpLoadVendor()];
    if (typeof mpLoadAdmin === 'function') loads.push(mpLoadAdmin());
    await Promise.all(loads);
    mpPaintAuth();
    if (typeof mpMaybeRedirectShopkeeper === 'function' && mpMaybeRedirectShopkeeper()) return;
    if (!mpBuyer && !mpVendor && !mpAdmin && typeof mpPromptGoogleOneTap === 'function') {
        mpPromptGoogleOneTap();
    }
}

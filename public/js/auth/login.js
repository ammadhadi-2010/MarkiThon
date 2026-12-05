function authLoginRedirect(data) {
    const role = data.role === 'shopkeeper' ? 'vendor' : data.role;
    if (data.token) authSaveToken(role || 'customer', data.token);
    if (data.role === 'shopkeeper' && data.user) {
        localStorage.setItem('vendor', JSON.stringify(data.user));
        localStorage.setItem('mtVendorUser', JSON.stringify(data.user));
        if (data.shopId || data.user.shopId) {
            localStorage.setItem('mtShopId', String(data.shopId || data.user.shopId));
        }
    }
    if (data.role === 'customer' && data.token) {
        localStorage.setItem('mpBuyerToken', data.token);
    }
    const params = new URLSearchParams(location.search);
    const next = params.get('next');
    if (next && data.role === 'admin' && next.indexOf('/admin') === 0) {
        location.replace(next);
        return;
    }
    const shopPending = data.role === 'shopkeeper' && (data.pending
        || (data.user && data.user.opsUnlocked !== true));
    if (shopPending) {
        location.replace('/settings');
        return;
    }
    if (next && (next === '/settings' || next.indexOf('/settings/') === 0)
        && (data.role === 'shopkeeper' || data.role === 'customer')) {
        location.replace(next);
        return;
    }
    location.replace(data.redirect || (data.role === 'admin' ? '/admin' : data.role === 'shopkeeper' ? '/dashboard' : '/'));
}

function authShowUnauthorized() {
    const params = new URLSearchParams(location.search);
    const reason = params.get('reason');
    if (reason === 'pending') {
        authShow('authError', 'You remain a visitor until you submit your shopkeeper profile and an admin approves it. Sign in to open Profile Settings.');
        return;
    }
    if (reason !== 'unauthorized') return;
    authShow('authError', 'Unauthorized. Sign in with a Super Admin account to open the Admin Dashboard.');
}

authShowUnauthorized();

authBindForm('authForm', async (form) => {
    const data = await authPost('/login', {
        email: form.authEmail.value,
        password: form.authPassword.value,
        referralCode: typeof mtReferralCode === 'function' ? mtReferralCode() : '',
        sourceShopId: typeof mtSourceShopId === 'function' ? mtSourceShopId() : 0
    });
    authLoginRedirect(data);
});

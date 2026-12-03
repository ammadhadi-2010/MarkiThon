function mpSetAuthError(message) {
    if (typeof authShow === 'function') authShow('authError', message || '');
}

function mpApplyBuyerSession(data) {
    if (data && data.pending) {
        if (typeof authShow === 'function') {
            authShow('authOk', data.message || 'Your account is Pending Admin Approval.', 'ok');
        }
        return;
    }
    if (typeof authLoginRedirect !== 'function') return;
    authLoginRedirect({
        token: data.token,
        role: data.role || (data.buyer ? 'customer' : 'customer'),
        user: data.user || data.buyer,
        buyer: data.buyer,
        redirect: data.redirect,
        shopId: data.shopId
    });
}

document.addEventListener('DOMContentLoaded', () => {
    if (typeof mpRenderGoogleButton === 'function') mpRenderGoogleButton();
});

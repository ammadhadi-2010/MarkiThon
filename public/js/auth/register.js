function authRememberCustomer(token) {
    authSaveToken('customer', token);
    localStorage.setItem('mpBuyerToken', token);
}

function authNameFromEmail(email) {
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

authBindForm('authForm', async (form) => {
    const email = form.authEmail.value;
    const typed = String(form.authName.value || '').trim();
    const data = await authPost('/customer/register', {
        name: typed.length >= 2 ? typed : authNameFromEmail(email),
        email,
        password: form.authPassword.value,
        referralCode: typeof mtReferralCode === 'function' ? mtReferralCode() : '',
        sourceShopId: typeof mtSourceShopId === 'function' ? mtSourceShopId() : 0
    });
    authRememberCustomer(data.token);
    location.assign('/');
});

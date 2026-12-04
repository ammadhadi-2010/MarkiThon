function authRememberCustomer(token) {
    authSaveToken('customer', token);
    localStorage.setItem('mpBuyerToken', token);
}

authBindForm('authForm', async (form) => {
    const data = await authPost('/customer/login', {
        email: form.authEmail.value,
        password: form.authPassword.value,
        referralCode: typeof mtReferralCode === 'function' ? mtReferralCode() : '',
        sourceShopId: typeof mtSourceShopId === 'function' ? mtSourceShopId() : 0
    });
    authRememberCustomer(data.token);
    location.assign('/');
});

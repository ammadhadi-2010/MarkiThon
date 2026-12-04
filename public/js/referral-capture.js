(function captureReferral() {
    try {
        const params = new URLSearchParams(location.search);
        const code = String(params.get('ref') || params.get('referral') || '').trim();
        if (code) localStorage.setItem('mtReferralCode', code.slice(0, 40));
        const shopId = Number(params.get('shopId') || params.get('shop') || 0);
        if (shopId > 0) localStorage.setItem('mtSourceShopId', String(shopId));
    } catch (error) {
        /* ignore */
    }
}());

function mtReferralCode() {
    try {
        return String(localStorage.getItem('mtReferralCode') || '').trim();
    } catch (error) {
        return '';
    }
}

function mtSourceShopId() {
    try {
        return Number(localStorage.getItem('mtSourceShopId') || 0) || 0;
    } catch (error) {
        return 0;
    }
}

function mtAuthTrack() {
    return { referralCode: mtReferralCode(), sourceShopId: mtSourceShopId() };
}

function mtRememberSourceShop(shop) {
    const id = Number(shop && (shop.shopId || shop.ShopId)) || 0;
    if (id <= 0) return;
    try {
        localStorage.setItem('mtSourceShopId', String(id));
    } catch (error) {
        /* ignore */
    }
}

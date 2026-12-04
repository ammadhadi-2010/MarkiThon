(function captureReferral() {
    try {
        const params = new URLSearchParams(location.search);
        const code = String(params.get('ref') || params.get('referral') || '').trim();
        if (code) localStorage.setItem('mtReferralCode', code.slice(0, 40));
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

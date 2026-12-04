function dashReferralLink(code) {
    const origin = String(location.origin || '').replace(/\/$/, '');
    return origin + '/?ref=' + encodeURIComponent(code);
}

function paintDashReferral(user) {
    const host = document.getElementById('dashReferral');
    if (!host) return;
    const approved = user && (user.opsUnlocked === true
        || ((user.status === 'Active' || user.isApproved === true) && user.isSetupCompleted === true));
    const code = user && (user.referralCode || user.shopkeeperId);
    if (!approved || !code) {
        host.hidden = true;
        host.innerHTML = '';
        return;
    }
    const link = dashReferralLink(code);
    host.hidden = false;
    host.innerHTML = `
        <section class="dash-referral">
            <h3>Referral link</h3>
            <p>Share this link. Customer logins from it are attributed to ${escapeHtml(user.shopName || 'your shop')}.</p>
            <div class="dash-referral-row">
                <input id="dashRefLink" type="text" readonly value="${escapeHtml(link)}">
                <button type="button" id="dashRefCopy">Copy</button>
            </div>
            <p class="dash-referral-code">Code: <strong>${escapeHtml(code)}</strong></p>
        </section>`;
    const btn = document.getElementById('dashRefCopy');
    if (btn) {
        btn.addEventListener('click', async () => {
            try {
                await navigator.clipboard.writeText(link);
                if (typeof showToast === 'function') showToast('Referral link copied.');
            } catch (error) {
                const box = document.getElementById('dashRefLink');
                if (box) box.select();
            }
        });
    }
}

document.addEventListener('DOMContentLoaded', () => {
    try {
        const user = JSON.parse(localStorage.getItem('mtVendorUser') || localStorage.getItem('vendor') || '{}');
        paintDashReferral(user);
    } catch (error) {
        paintDashReferral(null);
    }
});

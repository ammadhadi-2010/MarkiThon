function vpEsc(value) {
    return String(value || '').replace(/[&<>"']/g, (ch) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));
}

function vendorProfileMarkup() {
    return `
    <section class="vp-wrap" id="vpRoot">
        <div class="vp-head">
            <div>
                <h2>Shopkeeper Profile</h2>
                <p>Account photo, shopkeeper ID, and thumb scan. Shop details and password are in the setup steps below.</p>
            </div>
            <button class="vp-btn ghost" type="button" id="vpSignOut" hidden>Sign Out</button>
        </div>
        <div class="vp-gate" id="vpGate">
            <p>Sign in to set up your shop. Google accounts can continue without a shopkeeper password.</p>
            <a class="vp-btn" href="/login?next=/settings">Sign In</a>
        </div>
        <p class="vp-alt" id="vpAltLogin" hidden>Already a shopkeeper with a password?
            <a href="/vendor/login?next=/settings">Shopkeeper Login</a>
        </p>
        <div class="vp-grid" id="vpPanels" hidden>
            <form class="vp-card" id="vpAccountForm" autocomplete="off">
                <h3>Account</h3>
                <div class="vp-avatar-row">
                    <div class="vp-avatar" id="vpAvatarPreview">SK</div>
                    <div>
                        <label class="vp-file">Upload Profile Image
                            <input id="vpImageFile" type="file" accept="image/png,image/jpeg,image/webp" autocomplete="off">
                        </label>
                        <input id="vpImageUrl" type="hidden" value="">
                        <p class="vp-hint">PNG, JPG, or WebP up to 2 MB.</p>
                    </div>
                </div>
                <label>Shopkeeper ID Number
                    <input id="vpShopkeeperId" name="vpShopkeeperId" autocomplete="off" readonly>
                </label>
                <p class="vp-note" id="vpProfileNote"></p>
            </form>
            <section class="vp-card" id="vpBioCard">
                <h3>Thumb Scan Login</h3>
                <p class="vp-hint">Enable Thumb Scan Login / Quick Access with your phone fingerprint or device biometrics (WebAuthn).</p>
                <label class="vp-switch">Enable Thumb Scan Login / Quick Access
                    <input id="vpBioToggle" type="checkbox" autocomplete="off">
                    <span></span>
                </label>
                <p class="vp-note" id="vpBioNote"></p>
                <button class="vp-btn ghost" type="button" id="vpBioRegister">Register Thumb Scan</button>
            </section>
        </div>
    </section>`;
}

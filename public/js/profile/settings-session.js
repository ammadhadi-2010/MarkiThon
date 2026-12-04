function isShopAccessError(error) {
    const status = Number(error && error.status || 0);
    const message = String(error && error.message || '');
    return status === 401 || status === 403
        || /sign in|access to this area|shopkeeper to continue|unauthorized/i.test(message);
}

function hasActiveSession() {
    if (typeof sessionToken === 'function' && sessionToken()) return true;
    if (typeof shopkeeperToken === 'function' && shopkeeperToken()) return true;
    return false;
}

function setShopkeeperSettingsGate(locked) {
    const signedIn = hasActiveSession();
    const gate = document.getElementById('vpGate');
    const panels = document.getElementById('vpPanels');
    const out = document.getElementById('vpSignOut');
    const alt = document.getElementById('vpAltLogin');
    if (gate) gate.hidden = signedIn || !locked;
    if (panels) panels.hidden = !signedIn;
    if (out) out.hidden = !signedIn;
    if (alt) alt.hidden = !signedIn || Boolean(typeof shopkeeperToken === 'function' && shopkeeperToken());
    const card = document.getElementById('obCard');
    if (card) card.hidden = false;
}

function noteShopAccessError(error) {
    if (isShopAccessError(error)) {
        setShopkeeperSettingsGate(true);
        if (typeof showObStep === 'function') showObStep(1);
        return;
    }
    if (typeof showToast === 'function') showToast(error.message);
}

async function loadSettings() {
    try {
        await loadOnboardingStep1();
        if (typeof showObStep === 'function') showObStep(1);
        setShopkeeperSettingsGate(false);
        if (typeof loadShopProfile === 'function') await loadShopProfile();
    } catch (error) {
        noteShopAccessError(error);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const root = document.getElementById('view-settings');
    if (!root) return;
    root.innerHTML = onboardingMarkup();
    bindOnboarding();
    if (hasActiveSession()) setShopkeeperSettingsGate(false);
    loadOnboardingStep1()
        .then(async () => {
            setShopkeeperSettingsGate(false);
            if (typeof loadShopProfile === 'function') await loadShopProfile();
        })
        .catch(noteShopAccessError);
});

function isShopAccessError(error) {
    const status = Number(error && error.status || 0);
    const message = String(error && error.message || '');
    return status === 401 || status === 403
        || /sign in|access to this area|shopkeeper to continue|unauthorized/i.test(message);
}

function setShopkeeperSettingsGate(locked) {
    const gate = document.getElementById('vpGate');
    const panels = document.getElementById('vpPanels');
    const card = document.getElementById('obCard');
    const out = document.getElementById('vpSignOut');
    if (gate) gate.hidden = !locked;
    if (panels) panels.hidden = locked;
    if (card) card.hidden = locked;
    if (out) out.hidden = locked;
}

function noteShopAccessError(error) {
    if (isShopAccessError(error)) {
        setShopkeeperSettingsGate(true);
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
    loadOnboardingStep1()
        .then(async () => {
            setShopkeeperSettingsGate(false);
            if (typeof loadShopProfile === 'function') await loadShopProfile();
        })
        .catch(noteShopAccessError);
});

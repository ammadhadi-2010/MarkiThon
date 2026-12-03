let obShopType = 'Clothing & Fashion';
let obBusinessType = 'Both';
let obProductTypes = [];
let obStep = 1;
let obSetupCompleted = false;
let obMaxWizard = 0;
const obPassDraft = { current: '', next: '', confirm: '' };

function setObChoice(rootId, attr, value) {
    document.querySelectorAll('#' + rootId + ' .ob-chip').forEach((btn) => {
        btn.classList.toggle('on', btn.getAttribute(attr) === value);
    });
}

function obCanJumpSteps() {
    return Boolean(obSetupCompleted);
}

function obCanOpenStep(step) {
    if (obSetupCompleted) return true;
    return obWizardIndex(step) <= obMaxWizard;
}

function stashObPassDraft() {
    ['obCurrentPass', 'obNewPass', 'obConfirmPass'].forEach((id, i) => {
        const el = document.getElementById(id);
        const key = ['current', 'next', 'confirm'][i];
        if (el) obPassDraft[key] = el.value;
    });
}

function restoreObPassDraft() {
    const map = { obCurrentPass: 'current', obNewPass: 'next', obConfirmPass: 'confirm' };
    Object.keys(map).forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.value = obPassDraft[map[id]];
    });
}

function clearObPassDraft() {
    obPassDraft.current = '';
    obPassDraft.next = '';
    obPassDraft.confirm = '';
}

function showObStep(step, fromJump) {
    if (Number(step) === 3) step = 4;
    if (fromJump && !obCanOpenStep(step)) {
        showToast('Complete earlier steps first, or finish setup once to unlock free navigation.');
        return;
    }
    stashObPassDraft();
    obStep = step;
    const idx = obWizardIndex(step);
    if (idx > obMaxWizard) obMaxWizard = idx;
    document.getElementById('obHead').innerHTML = onboardingHeaderMarkup(step);
    document.querySelectorAll('.ob-panel').forEach((panel) => {
        panel.hidden = Number(panel.dataset.obstep) !== step;
    });
    const passCard = document.getElementById('obPassCard');
    if (passCard) passCard.hidden = Number(step) !== 7;
    if (step === 2 && typeof loadObCategoriesForShopType === 'function') {
        loadObCategoriesForShopType(obShopType).catch((err) => showToast(err.message));
    }
    if (step === 6 && typeof paintSetupSummary === 'function') paintSetupSummary();
    if (step === 6 && typeof updateObEmbedMap === 'function') updateObEmbedMap();
    if (step === 7 && typeof paintVerifyStep === 'function') paintVerifyStep();
    if (Number(step) === 7) restoreObPassDraft();
}

function obVal(id) {
    const el = document.getElementById(id);
    return el ? el.value : '';
}

function obHeroUrls() {
    return [0, 1, 2].map((i) => obVal('obBan' + i + 'Url'));
}

function obPayload() {
    const heroBanners = obHeroUrls();
    return {
        shopName: obVal('obShopName'),
        ownerName: obVal('obOwnerName'),
        ownerCnic: obVal('obOwnerCnic'),
        shopSku: obVal('obShopSku'),
        phoneNumber: obVal('obPhoneNumber'),
        emailAddress: obVal('obEmailAddress'),
        marketName: obVal('obMarketName'),
        shopNumber: obVal('obShopNumber'),
        shopAddress: obVal('obShopAddress'),
        billLogoUrl: obVal('obBillLogoUrl'),
        billFooterText: obVal('obBillFooter'),
        heroBanners,
        coverBanner: heroBanners.find(Boolean) || '',
        whatsappNumber: obVal('obOrderWhatsapp'),
        shopDescription: obVal('obShopBio'),
        shopType: obShopType,
        businessType: obBusinessType
    };
}

function fillOnboarding(row) {
    if (!row) return;
    document.getElementById('obShopName').value = row.shopName || '';
    document.getElementById('obOwnerName').value = row.ownerName || '';
    const cnic = document.getElementById('obOwnerCnic');
    if (cnic) cnic.value = row.ownerCnic || '';
    const sku = document.getElementById('obShopSku');
    if (sku) sku.value = row.shopSku || '';
    document.getElementById('obPhoneNumber').value = row.phoneNumber || '';
    document.getElementById('obEmailAddress').value = row.emailAddress || '';
    document.getElementById('obMarketName').value = row.marketName || '';
    document.getElementById('obShopNumber').value = row.shopNumber || '';
    document.getElementById('obShopAddress').value = row.shopAddress || '';
    const wa = document.getElementById('obOrderWhatsapp');
    if (wa && Object.prototype.hasOwnProperty.call(row, 'whatsappNumber')) {
        wa.value = typeof formatObWhatsapp === 'function'
            ? formatObWhatsapp(row.whatsappNumber || '')
            : (row.whatsappNumber || '');
    }
    const bio = document.getElementById('obShopBio');
    if (bio && Object.prototype.hasOwnProperty.call(row, 'shopDescription')) {
        bio.value = row.shopDescription || '';
    }
    obShopType = typeof normalizeObShopType === 'function'
        ? normalizeObShopType(row.shopType)
        : (row.shopType || 'Clothing & Fashion');
    obBusinessType = row.businessType || 'Both';
    obProductTypes = Array.isArray(row.productTypes) ? row.productTypes.slice() : [];
    const typeRoot = document.getElementById('obShopType');
    if (typeRoot && typeof obShopTypeMarkup === 'function') {
        typeRoot.innerHTML = obShopTypeMarkup(obShopType);
    } else {
        setObChoice('obShopType', 'data-shoptype', obShopType);
    }
    setObChoice('obBusinessType', 'data-bustype', obBusinessType);
    if (typeof paintObMedia === 'function') {
        let banners;
        const stored = Array.isArray(row.heroBanners) ? row.heroBanners : [];
        if (stored.some(Boolean)) banners = stored;
        else if (Object.prototype.hasOwnProperty.call(row, 'coverBanner')) {
            banners = [row.coverBanner || '', '', ''];
        } else banners = obHeroUrls();
        paintObMedia(banners);
    }
    if (typeof fillObBillBrand === 'function') fillObBillBrand(row);
    if (typeof loadObCategoriesForShopType === 'function') {
        loadObCategoriesForShopType(obShopType).catch(() => renderProductTypes());
    } else {
        renderProductTypes();
    }
    if (typeof loadStaffStep === 'function') loadStaffStep().catch(() => {});
    if (typeof fillPackage === 'function') fillPackage(row);
    if (typeof fillDigital === 'function') fillDigital(row);
    obSetupCompleted = Boolean(row.isSetupCompleted || row.isApproved);
    if (obSetupCompleted) obMaxWizard = OB_WIZARD.length - 1;
    if (typeof applyShopProfile === 'function') {
        applyShopProfile({ shopName: row.shopName, ownerName: row.ownerName });
    }
}

async function loadOnboardingStep1() {
    fillOnboarding(await api.get('/api/settings/shop-profile'));
}

async function loadSettings() {
    await loadOnboardingStep1();
    showObStep(1);
}

async function saveOnboardingStep1(event) {
    event.preventDefault();
    const data = await api.put('/api/settings/shop-profile', obPayload());
    showToast(data.message);
    fillOnboarding(data.profile);
    showObStep(2);
}

async function saveOnboardingStep2(event) {
    event.preventDefault();
    const data = await api.post('/api/onboarding/step-2', { productTypes: obProductTypes });
    showToast(data.message);
    fillOnboarding(data.profile);
    showObStep(4);
}

function bindOnboarding() {
    const root = document.getElementById('view-settings');
    const card = document.getElementById('obCard');
    if (card && !card.dataset.jumpBound) {
        card.dataset.jumpBound = '1';
        card.addEventListener('click', (event) => {
            const jump = event.target.closest('[data-objump]');
            if (!jump || jump.disabled) return;
            event.preventDefault();
            showObStep(Number(jump.getAttribute('data-objump')), true);
        });
    }
    document.getElementById('obShopType').addEventListener('click', (e) => {
        const btn = e.target.closest('[data-shoptype]');
        if (!btn) return;
        if (btn.dataset.shoptype !== obShopType) {
            obShopType = btn.dataset.shoptype;
            obProductTypes = [];
            if (typeof loadObCategoriesForShopType === 'function') {
                loadObCategoriesForShopType(obShopType).catch((err) => showToast(err.message));
            }
        }
        setObChoice('obShopType', 'data-shoptype', obShopType);
    });
    document.getElementById('obBusinessType').addEventListener('click', (e) => {
        const btn = e.target.closest('[data-bustype]');
        if (!btn) return;
        obBusinessType = btn.dataset.bustype;
        setObChoice('obBusinessType', 'data-bustype', obBusinessType);
    });
    if (typeof bindObMedia === 'function') bindObMedia();
    document.getElementById('obCancel').addEventListener('click', () => {
        loadOnboardingStep1().catch((err) => showToast(err.message));
    });
    document.getElementById('obForm').addEventListener('submit', (event) => {
        saveOnboardingStep1(event).catch((err) => showToast(err.message));
    });
    document.getElementById('obTypeGrid').addEventListener('click', (e) => {
        const card = e.target.closest('[data-ptype]');
        if (card) toggleProductType(card.dataset.ptype);
    });
    document.getElementById('obTags').addEventListener('click', (e) => {
        const btn = e.target.closest('[data-unpick]');
        if (btn) toggleProductType(btn.dataset.unpick);
    });
    document.getElementById('obBack').addEventListener('click', () => showObStep(1));
    document.getElementById('obCancel2').addEventListener('click', () => {
        loadOnboardingStep1().catch((err) => showToast(err.message));
    });
    document.getElementById('obForm2').addEventListener('submit', (event) => {
        saveOnboardingStep2(event).catch((err) => showToast(err.message));
    });
    if (typeof bindOnboardingStep4 === 'function') bindOnboardingStep4();
    if (typeof bindOnboardingStep5 === 'function') bindOnboardingStep5();
    if (typeof bindOnboardingStep6 === 'function') bindOnboardingStep6();
    if (typeof bindOnboardingStep7 === 'function') bindOnboardingStep7();
    if (typeof bindVendorProfile === 'function') bindVendorProfile();
    disableAutofill(root);
}

document.addEventListener('DOMContentLoaded', () => {
    const root = document.getElementById('view-settings');
    root.innerHTML = onboardingMarkup();
    bindOnboarding();
    loadOnboardingStep1().catch((err) => showToast(err.message));
});

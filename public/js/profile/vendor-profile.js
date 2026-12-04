const VP_TOKEN_KEY = 'mtAuthToken:vendor';
let vpLast = {};

function vpToken() {
    if (typeof sessionToken === 'function' && sessionToken()) return sessionToken();
    if (typeof shopkeeperToken === 'function') return shopkeeperToken();
    return localStorage.getItem(VP_TOKEN_KEY) || '';
}

function vpHeaders() {
    const headers = { 'Content-Type': 'application/json' };
    const token = vpToken();
    if (token) headers.Authorization = 'Bearer ' + token;
    return headers;
}

async function vpFetch(path, options) {
    const response = await fetch('/api/vendor' + path, Object.assign({
        credentials: 'include',
        headers: vpHeaders()
    }, options || {}));
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
        const error = new Error(data.message || 'Request failed.');
        error.status = response.status;
        throw error;
    }
    return data;
}

function vpNote(id, message, bad) {
    const el = document.getElementById(id);
    if (!el) return;
    el.textContent = message || '';
    el.classList.toggle('is-bad', Boolean(bad));
}

function vpPaintAvatar(profile) {
    const box = document.getElementById('vpAvatarPreview');
    if (!box) return;
    const image = profile.imageUrl || '';
    if (image) {
        box.style.backgroundImage = 'url("' + image.replace(/"/g, '') + '")';
        box.textContent = '';
        return;
    }
    box.style.backgroundImage = '';
    box.textContent = String(profile.ownerName || 'SK').trim().charAt(0).toUpperCase() || 'SK';
}

function vpFillProfile(profile) {
    vpLast = profile || {};
    const id = document.getElementById('vpShopkeeperId');
    if (id) id.value = profile.shopkeeperId || '';
    const image = document.getElementById('vpImageUrl');
    if (image) image.value = profile.imageUrl || '';
    const bio = document.getElementById('vpBioToggle');
    if (bio) bio.checked = Boolean(profile.biometricEnabled);
    vpPaintAvatar(profile);
    if (typeof applyShopProfile === 'function') {
        applyShopProfile({
            shopName: profile.shopName,
            ownerName: profile.ownerName,
            imageUrl: profile.imageUrl || ''
        });
    }
}

async function vpLoadProfile() {
    const gate = document.getElementById('vpGate');
    const panels = document.getElementById('vpPanels');
    const out = document.getElementById('vpSignOut');
    try {
        const data = await vpFetch('/profile');
        if (typeof setShopkeeperSettingsGate === 'function') setShopkeeperSettingsGate(false);
        else {
            if (gate) gate.hidden = true;
            if (panels) panels.hidden = false;
            if (out) out.hidden = false;
        }
        vpFillProfile(data.profile);
    } catch (error) {
        if (typeof noteShopAccessError === 'function') noteShopAccessError(error);
        else {
            if (gate) gate.hidden = false;
            if (panels) panels.hidden = true;
            if (out) out.hidden = true;
        }
    }
}

function vpReadFile(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error('Could not read the image.'));
        reader.readAsDataURL(file);
    });
}

function vpB64ToBuf(value) {
    const text = String(value || '').replace(/-/g, '+').replace(/_/g, '/');
    const pad = '='.repeat((4 - (text.length % 4)) % 4);
    const raw = atob(text + pad);
    const out = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i += 1) out[i] = raw.charCodeAt(i);
    return out.buffer;
}

function vpBufToB64(buffer) {
    const bytes = new Uint8Array(buffer);
    let text = '';
    bytes.forEach((item) => { text += String.fromCharCode(item); });
    return btoa(text).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

async function vpSaveImage(dataUrl) {
    const data = await vpFetch('/profile', {
        method: 'PUT',
        body: JSON.stringify({
            ownerName: vpLast.ownerName || '',
            shopName: vpLast.shopName || '',
            phone: vpLast.phone || '',
            address: vpLast.address || '',
            imageUrl: dataUrl
        })
    });
    vpFillProfile(data.profile);
    vpNote('vpProfileNote', data.message || 'Profile image saved.');
}

async function vpRegisterBio() {
    if (!window.PublicKeyCredential) throw new Error('This device does not support thumb scan login.');
    const begin = await vpFetch('/security/webauthn/begin', { method: 'POST', body: '{}' });
    const credential = await navigator.credentials.create({
        publicKey: {
            challenge: vpB64ToBuf(begin.challenge),
            rp: begin.rp,
            user: {
                id: vpB64ToBuf(begin.user.id),
                name: begin.user.name,
                displayName: begin.user.displayName
            },
            pubKeyCredParams: begin.pubKeyCredParams,
            authenticatorSelection: begin.authenticatorSelection,
            timeout: begin.timeout
        }
    });
    const payload = {
        id: credential.id,
        rawId: vpBufToB64(credential.rawId),
        type: credential.type,
        response: {
            clientDataJSON: vpBufToB64(credential.response.clientDataJSON),
            attestationObject: vpBufToB64(credential.response.attestationObject)
        }
    };
    const data = await vpFetch('/security/webauthn/finish', {
        method: 'POST',
        body: JSON.stringify(payload)
    });
    vpFillProfile(data.profile);
    vpNote('vpBioNote', data.message || 'Thumb scan login enabled.');
}

function bindVendorProfile() {
    const root = document.getElementById('vpRoot');
    if (!root || root.dataset.bound) return;
    root.dataset.bound = '1';
    const file = document.getElementById('vpImageFile');
    if (file) {
        file.addEventListener('change', async (event) => {
            const picked = event.target.files && event.target.files[0];
            if (!picked) return;
            try {
                const dataUrl = await vpReadFile(picked);
                document.getElementById('vpImageUrl').value = dataUrl;
                vpPaintAvatar({ imageUrl: dataUrl, ownerName: vpLast.ownerName });
                await vpSaveImage(dataUrl);
            } catch (error) {
                vpNote('vpProfileNote', error.message, true);
            }
        });
    }
    const bioReg = document.getElementById('vpBioRegister');
    if (bioReg) {
        bioReg.addEventListener('click', () => {
            vpRegisterBio().catch((error) => vpNote('vpBioNote', error.message, true));
        });
    }
    const bioToggle = document.getElementById('vpBioToggle');
    if (bioToggle) {
        bioToggle.addEventListener('change', async (event) => {
            try {
                const data = await vpFetch('/security', {
                    method: 'PUT',
                    body: JSON.stringify({ biometricEnabled: event.target.checked })
                });
                vpFillProfile(data.profile);
                vpNote('vpBioNote', data.message || 'Security settings updated.');
            } catch (error) {
                event.target.checked = !event.target.checked;
                vpNote('vpBioNote', error.message, true);
            }
        });
    }
    const out = document.getElementById('vpSignOut');
    if (out) {
        out.addEventListener('click', async () => {
            try {
                await fetch('/api/auth/logout', { method: 'POST', credentials: 'include', body: '{}' });
            } catch (error) {
                /* Clear local token anyway. */
            }
            if (typeof authClearAllSessions === 'function') authClearAllSessions();
            else {
                localStorage.removeItem(VP_TOKEN_KEY);
                localStorage.removeItem('mtAuthToken');
            }
            location.assign('/vendor/login');
        });
    }
    if (typeof disableAutofill === 'function') disableAutofill(root);
    vpLoadProfile();
}

async function loadVendorProfileSettings() {
    bindVendorProfile();
    await vpLoadProfile();
}

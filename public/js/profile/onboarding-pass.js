let obHasLocalPassword = true;

function obPassToken() {
    if (typeof sessionToken === 'function' && sessionToken()) return sessionToken();
    if (typeof shopkeeperToken === 'function') return shopkeeperToken();
    return localStorage.getItem('mtAuthToken:vendor') || '';
}

function obGoogleSession() {
    const token = obPassToken();
    const payload = typeof jwtPayload === 'function' ? jwtPayload(token) : null;
    return Boolean(payload && (payload.provider === 'google' || payload.role === 'customer'));
}

function paintObPasswordMode(row) {
    if (row && typeof row.hasLocalPassword === 'boolean') {
        obHasLocalPassword = row.hasLocalPassword;
    } else if (row && row.authProvider === 'google') {
        obHasLocalPassword = false;
    } else if (!row) {
        obHasLocalPassword = !obGoogleSession();
    }
    const wrap = document.getElementById('obCurrentPassWrap');
    const label = document.getElementById('obCurrentPassLabel');
    const input = document.getElementById('obCurrentPass');
    if (!wrap) return;
    wrap.hidden = false;
    wrap.classList.toggle('is-set-pass', !obHasLocalPassword);
    if (label) {
        label.textContent = obHasLocalPassword
            ? 'Current Password'
            : 'Set Password for Email Login';
    }
    if (input) {
        input.required = obHasLocalPassword;
        input.placeholder = obHasLocalPassword
            ? ''
            : 'Optional — leave blank to set a new password';
        input.setAttribute('autocomplete', obHasLocalPassword ? 'current-password' : 'new-password');
    }
}

function obPassNote(message, bad) {
    const el = document.getElementById('obPassNote');
    if (!el) return;
    el.textContent = message || '';
    el.classList.toggle('is-bad', Boolean(bad));
}

function obPassBanner(message, bad) {
    const bar = document.getElementById('obPassBanner');
    if (!bar) {
        obPassNote(message, bad);
        return;
    }
    bar.hidden = !message;
    bar.textContent = message || '';
    bar.classList.toggle('is-bad', Boolean(bad));
    obPassNote(bad ? message : '', bad);
}

async function obChangePassword(body) {
    const headers = { 'Content-Type': 'application/json' };
    const token = obPassToken();
    if (token) headers.Authorization = 'Bearer ' + token;
    const response = await fetch('/api/vendor/change-password', {
        method: 'POST',
        credentials: 'include',
        headers,
        body: JSON.stringify(body)
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.message || 'Could not update the password.');
    return data;
}

function bindObPassword() {
    const save = document.getElementById('obPassSave');
    const box = document.getElementById('obPassForm');
    if (!save || !box || save.dataset.bound) return;
    save.dataset.bound = '1';
    if (typeof bindPasswordToggles === 'function') bindPasswordToggles(box);
    paintObPasswordMode();
    save.addEventListener('click', async () => {
        paintObPasswordMode();
        const currentPassword = String(document.getElementById('obCurrentPass').value || '').trim();
        const newPassword = String(document.getElementById('obNewPass').value || '').trim();
        const confirmPassword = String(document.getElementById('obConfirmPass').value || '').trim();
        if (obHasLocalPassword && !currentPassword) {
            obPassBanner('Enter your current password.', true);
            return;
        }
        if (!newPassword || !confirmPassword) {
            obPassBanner('Enter and confirm the new password.', true);
            return;
        }
        if (newPassword.length < 6) {
            obPassBanner('Use a new password of at least 6 characters.', true);
            return;
        }
        if (newPassword !== confirmPassword) {
            obPassBanner('New password and confirmation do not match.', true);
            return;
        }
        try {
            const data = await obChangePassword({ currentPassword, newPassword, confirmPassword });
            obHasLocalPassword = true;
            if (data.profile && typeof data.profile.hasLocalPassword === 'boolean') {
                obHasLocalPassword = data.profile.hasLocalPassword;
            }
            paintObPasswordMode({ hasLocalPassword: obHasLocalPassword });
            if (typeof clearObPassDraft === 'function') clearObPassDraft();
            if (typeof resetPasswordFields === 'function') resetPasswordFields(box);
            else {
                document.getElementById('obCurrentPass').value = '';
                document.getElementById('obNewPass').value = '';
                document.getElementById('obConfirmPass').value = '';
            }
            const saved = data.message
                || 'Password updated — you can now sign in with Email & Password or Google';
            obPassBanner(saved, false);
            if (typeof showToast === 'function') showToast(saved);
        } catch (error) {
            obPassBanner(error.message, true);
            if (typeof showToast === 'function') showToast(error.message);
        }
    });
    if (typeof disableAutofill === 'function') disableAutofill(box);
}

window.paintObPasswordMode = paintObPasswordMode;

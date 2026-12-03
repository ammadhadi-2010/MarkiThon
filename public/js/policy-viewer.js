function policySlugFromQuery() {
    const params = new URLSearchParams(location.search);
    return String(params.get('slug') || 'terms_conditions').trim();
}

function policyEscape(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, (ch) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));
}

function policyDate(value) {
    if (!value) return 'Not set';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return 'Not set';
    return date.toLocaleDateString('en-PK', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
}

function policyHtml(content) {
    const blocks = String(content || '').split(/\n{2,}/).map((part) => part.trim()).filter(Boolean);
    if (!blocks.length) return '<p>This policy has no published content yet.</p>';
    return blocks.map((part) => '<p>' + policyEscape(part).replace(/\n/g, '<br>') + '</p>').join('');
}

async function loadPublicPolicy() {
    const slug = policySlugFromQuery();
    const titleEl = document.getElementById('policyTitle');
    const metaEl = document.getElementById('policyMeta');
    const bodyEl = document.getElementById('policyBody');
    try {
        const url = (typeof apiUrl === 'function' ? apiUrl('/api/policies/public/' + encodeURIComponent(slug))
            : '/api/policies/public/' + encodeURIComponent(slug));
        const response = await fetch(url, { credentials: 'include' });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
            titleEl.textContent = 'Policy unavailable';
            bodyEl.innerHTML = '<p class="policy-error">' + policyEscape(data.message || 'Policy not found.') + '</p>';
            return;
        }
        document.title = (data.title || 'Policy') + ' · MarkiThon';
        titleEl.textContent = data.title || 'Policy';
        metaEl.innerHTML = [
            '<span class="policy-badge">Version ' + policyEscape(data.version || '1.0') + '</span>',
            '<span class="policy-badge">Effective ' + policyEscape(policyDate(data.effectiveDate)) + '</span>'
        ].join('');
        bodyEl.innerHTML = policyHtml(data.content);
    } catch (error) {
        titleEl.textContent = 'Policy unavailable';
        bodyEl.innerHTML = '<p class="policy-error">Could not load this policy.</p>';
    }
}

document.addEventListener('DOMContentLoaded', () => {
    loadPublicPolicy();
});

function apiSetupPath(url) {
    const path = String(url || '');
    return /\/api\/(settings|onboarding)(\/|$|\?)/.test(path)
        || /\/api\/vendor\/(profile|security|change-password)/.test(path)
        || /\/api\/profile(\/|$|\?)/.test(path);
}

function apiAuthHeaders(url) {
    const vendor = typeof shopkeeperToken === 'function' ? shopkeeperToken() : '';
    const session = typeof sessionToken === 'function' ? sessionToken() : '';
    const token = apiSetupPath(url) ? (vendor || session) : vendor;
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = 'Bearer ' + token;
    return headers;
}

async function apiRequest(url, options = {}) {
    const target = typeof apiUrl === 'function' ? apiUrl(url) : url;
    const res = await fetch(target, {
        credentials: 'include',
        headers: { ...apiAuthHeaders(url), ...(options.headers || {}) },
        ...options
    }).catch(() => {
        throw new Error('OFFLINE');
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
        const error = new Error(data.message || 'Request failed');
        error.status = res.status;
        throw error;
    }
    return data;
}

const api = {
    get: (url) => apiRequest(url),
    post: (url, body) => apiRequest(url, { method: 'POST', body: JSON.stringify(body) }),
    put: (url, body) => apiRequest(url, { method: 'PUT', body: body ? JSON.stringify(body) : undefined }),
    del: (url) => apiRequest(url, { method: 'DELETE' })
};

function apiAuthHeaders() {
    const token = typeof shopkeeperToken === 'function'
        ? shopkeeperToken()
        : (localStorage.getItem('mtAuthToken:vendor') || '');
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = 'Bearer ' + token;
    return headers;
}

async function apiRequest(url, options = {}) {
    const target = typeof apiUrl === 'function' ? apiUrl(url) : url;
    const res = await fetch(target, {
        credentials: 'include',
        headers: { ...apiAuthHeaders(), ...(options.headers || {}) },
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

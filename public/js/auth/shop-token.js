function jwtPayload(token) {
    try {
        const raw = String(token || '');
        if (!raw || raw.indexOf('.') < 0) return null;
        const json = raw.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
        return JSON.parse(atob(json));
    } catch (error) {
        return null;
    }
}

function isShopkeeperRole(role) {
    return role === 'vendor' || role === 'shopkeeper';
}

function shopkeeperToken() {
    const keys = ['mtAuthToken:vendor', 'mtAuthToken:shopkeeper', 'mtAuthToken'];
    for (let i = 0; i < keys.length; i += 1) {
        const token = localStorage.getItem(keys[i]) || '';
        const payload = jwtPayload(token);
        if (payload && payload.sub && isShopkeeperRole(payload.role)) return token;
    }
    return '';
}

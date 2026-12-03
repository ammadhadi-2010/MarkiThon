function dashImageUrl(row) {
    return String((row && (row.imageurl || row.imageUrl || row.image)) || '').trim();
}

function dashImgTag(row, cls) {
    const src = dashImageUrl(row);
    const safe = typeof escapeHtml === 'function' ? escapeHtml(src) : src;
    return `<img class="${cls}" src="${safe}" alt="" onerror="this.classList.add('dash-img-fallback')">`;
}

function dashStatusTone(status) {
    const s = String(status || '').toLowerCase();
    if (s === 'completed' || s === 'delivered') return { cls: 'st-delivered', label: 'Delivered' };
    if (s === 'confirmed') return { cls: 'st-confirmed', label: 'Confirmed' };
    if (s === 'processing' || s === 'dispatched') return { cls: 'st-processing', label: 'Processing' };
    if (s === 'cancelled') return { cls: 'st-pending', label: 'Cancelled' };
    if (s === 'new') return { cls: 'st-pending', label: 'Pending' };
    return { cls: 'st-pending', label: status || 'Pending' };
}

function dashWhen(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleString('en-GB', {
        day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit'
    });
}

function paintDashOrders(rows) {
    const root = document.getElementById('dashOrderList');
    if (!root) return;
    const list = (Array.isArray(rows) ? rows : []).slice(0, 3);
    if (!list.length) {
        root.innerHTML = '<p class="dash-empty">No recent orders yet.</p>';
        return;
    }
    root.innerHTML = list.map((row) => {
        const tone = dashStatusTone(row.status);
        const title = typeof escapeHtml === 'function' ? escapeHtml(row.title || 'Order') : row.title;
        const num = typeof escapeHtml === 'function' ? escapeHtml(row.orderNumber || '') : row.orderNumber;
        return `<article class="dash-order" data-dashorder="${row.id || ''}" data-dashkind="${row.kind || ''}">
            ${dashImgTag(row, 'dash-thumb')}
            <div>
                <strong>${title}</strong>
                <span>#${num} · ${dashWhen(row.createdAt)}</span>
            </div>
            <em class="dash-badge ${tone.cls}">${tone.label}</em>
        </article>`;
    }).join('');
}

function paintDashTop(rows) {
    const root = document.getElementById('dashTopGrid');
    if (!root) return;
    const list = (Array.isArray(rows) ? rows : []).slice(0, 3);
    if (!list.length) {
        root.innerHTML = '<p class="dash-empty">No sales yet.</p>';
        return;
    }
    root.innerHTML = list.map((row) => {
        const title = typeof escapeHtml === 'function' ? escapeHtml(row.title || 'Product') : row.title;
        const qty = Number(row.qty) || 0;
        return `<article class="dash-top-item">
            ${dashImgTag(row, 'dash-top-photo')}
            <strong>${title}</strong>
            <span>${qty} Sales</span>
        </article>`;
    }).join('');
}

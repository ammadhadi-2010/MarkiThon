function saBlank(value) {
    const text = String(value == null ? '' : value).trim();
    return text ? saText(text) : 'Not set';
}

function saProWhen(value) {
    if (!value) return 'Not set';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return saBlank(value);
    return date.toLocaleString();
}

function saProRow(label, value) {
    return `<div class="sa-pro-row"><span>${label}</span><strong>${saBlank(value)}</strong></div>`;
}

function saProBlock(label, value) {
    return `<div class="sa-pro-row is-block"><span>${label}</span><p>${saBlank(value)}</p></div>`;
}

function saProLink(label, href, text) {
    const show = text || href;
    if (!href) return saProRow(label, show);
    return `<div class="sa-pro-row"><span>${label}</span><strong><a href="${saText(href)}" target="_blank" rel="noopener">${saBlank(show)}</a></strong></div>`;
}

function saProTags(label, items) {
    const list = Array.isArray(items) ? items.filter(Boolean) : [];
    if (!list.length) return saProRow(label, '');
    return `<div class="sa-pro-row is-block"><span>${label}</span><div class="sa-pro-tags">${
        list.map((item) => `<em>${saText(item)}</em>`).join('')
    }</div></div>`;
}

function saIsCrockeryShop(profile) {
    return String((profile && profile.shopType) || '').trim().toLowerCase() === 'crockery';
}

function saProShopTypeTags(profile) {
    const list = Array.isArray(profile.productTypes) ? profile.productTypes.filter(Boolean) : [];
    if (saIsCrockeryShop(profile)) return saProTags('Product Types / Categories', list);
    const skip = ['crockery', 'steel bartan', 'kitchen ware'];
    const filtered = list.filter((name) => skip.indexOf(String(name).toLowerCase()) === -1);
    return saProTags('Product Types / Categories', filtered);
}

function saProCrockery(profile) {
    if (!saIsCrockeryShop(profile)) return '';
    const block = profile.crockery || {};
    const lines = Array.isArray(block.lines) && block.lines.length
        ? block.lines
        : ['Crockery', 'Steel Bartan', 'Kitchen Ware'];
    const selected = Array.isArray(block.selected) ? block.selected : [];
    const isOn = (name) => selected.some((item) =>
        String(item).toLowerCase() === String(name).toLowerCase());
    const tags = lines.map((name) =>
        `<em class="${isOn(name) ? 'is-on' : ''}">${saText(name)}</em>`).join('');
    const extra = [];
    (block.categories || []).forEach((cat) => {
        (cat.subs || []).forEach((sub) => {
            if (isOn(sub) && extra.indexOf(sub) === -1) extra.push(sub);
        });
    });
    const extraHtml = extra.length
        ? `<p class="sa-muted">${extra.map((name) => saText(name)).join(' · ')}</p>`
        : '';
    return `<div class="sa-pro-row is-block"><span>Crockery / Steel Bartan / Kitchen Ware</span>
        <div class="sa-pro-tags">${tags}</div>${extraHtml}</div>`;
}

function saProPhoto(src, label) {
    if (!src) return '';
    return `<figure class="sa-pro-photo"><img src="${saText(src)}" alt="${saText(label || 'Shop image')}"><figcaption>${saText(label || '')}</figcaption></figure>`;
}

function saProMap(profile) {
    if (profile.latitude && profile.longitude) {
        const query = encodeURIComponent(profile.latitude + ',' + profile.longitude);
        return `<iframe class="sa-map" title="Shop location map" src="https://maps.google.com/maps?q=${query}&z=15&output=embed"></iframe>`;
    }
    if (profile.map) return `<p><a href="${saText(profile.map)}" target="_blank" rel="noopener">Open location map</a></p>`;
    return '<p class="sa-muted">Map is not set.</p>';
}

function saProWhatsapp(shop, profile) {
    const raw = String(profile.whatsapp || shop.phone || '');
    let digits = raw.replace(/\D/g, '');
    if (!digits || digits.length < 10 || /^0+$/.test(digits) || digits === '03000000000') return 'Not set';
    if (digits.startsWith('0')) digits = '92' + digits.slice(1);
    return `<a href="https://wa.me/${digits}" target="_blank" rel="noopener">${saBlank(raw)}</a>`;
}

function saProPackLabel(shop, profile) {
    const sub = profile.subscription || {};
    const pack = shop.package || sub.selectedPackage || 'Not assigned';
    if (pack === 'Not assigned') return 'Not assigned';
    const cycle = sub.billingCycle || 'monthly';
    const pay = sub.paymentStatus ? ' · ' + sub.paymentStatus : '';
    return pack + ' / ' + cycle + pay;
}

function saProLogo(shop, profile) {
    const name = profile.storeName || shop.name || 'S';
    const src = profile.imageUrl || shop.imageUrl || '';
    const color = (typeof SA_SHOP_COLORS !== 'undefined' ? SA_SHOP_COLORS : ['#2563eb'])[0];
    const initials = typeof saShopInitials === 'function'
        ? saShopInitials(name)
        : String(name).slice(0, 2).toUpperCase();
    if (src) return `<span class="sa-shop-logo sa-pro-logo"><img src="${saText(src)}" alt=""></span>`;
    return `<span class="sa-shop-logo sa-pro-logo" style="background:${color}">${saText(initials)}</span>`;
}

function saExDateInput(value) {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    return date.toISOString().slice(0, 10);
}

function saExDaysLeft(value) {
    if (!value) return 'Not set';
    const end = new Date(value).getTime();
    if (Number.isNaN(end)) return 'Not set';
    const days = Math.ceil((end - Date.now()) / 86400000);
    if (days < 0) return 'Expired (' + Math.abs(days) + ' days ago)';
    return String(days);
}

function saProMoney(value) {
    if (value == null || value === '') return 'Not set';
    return typeof saMoney === 'function' ? saMoney(value) : 'Rs. ' + Number(value || 0).toLocaleString();
}

function saProHighlights(raw) {
    let items = raw;
    if (typeof raw === 'string') {
        try { items = JSON.parse(raw); } catch (error) { return saProBlock('Highlights / Key Points', raw); }
    }
    if (!Array.isArray(items) || !items.length) return saProBlock('Highlights / Key Points', '');
    return `<div class="sa-pro-row is-block"><span>Highlights / Key Points</span><ul class="sa-pro-list">${
        items.map((item) => `<li><strong>${saText(item.title || '')}</strong> ${saBlank(item.detail)}</li>`).join('')
    }</ul></div>`;
}

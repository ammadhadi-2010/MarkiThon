function shopDisplayLabel(row) {
    if (!row) return '';
    return String(row.shopName || row.fullName || row.ownerName || row.name || '').trim();
}

function applyShopProfile(row) {
    if (!row) return;
    const label = shopDisplayLabel(row);
    const shop = document.getElementById('shopName');
    if (shop && (row.shopName || label)) shop.textContent = row.shopName || label;
    const owner = document.querySelector('.profile strong');
    if (owner && label) owner.textContent = label;
    const role = document.querySelector('#topProfile span, .profile span');
    if (role) {
        role.textContent = typeof shopRoleLabel === 'function'
            ? shopRoleLabel(row)
            : (row.opsUnlocked ? 'Shopkeeper' : (row.isSetupCompleted ? 'Pending Approval' : 'Visitor'));
    }
    const url = String(row.imageUrl || row.avatarUrl || row.avatar || row.profileImage || '').trim();
    const hasPhotoField = row.imageUrl !== undefined
        || row.avatarUrl !== undefined
        || row.avatar !== undefined
        || row.profileImage !== undefined;
    const keepPhoto = !url && !hasPhotoField
        && document.querySelector('#topProfile .avatar img, .profile .avatar img');
    if (keepPhoto) {
        /* Keep the shopkeeper photo already shown in the top bar. */
    } else if (typeof topbarPaintAvatar === 'function') {
        topbarPaintAvatar(row);
    } else {
        const avatar = document.querySelector('.profile .avatar');
        if (avatar && url) {
            avatar.innerHTML = `<img class="avatar-img" src="${url.replace(/"/g, '&quot;')}" alt="">`;
        } else if (avatar && label) {
            avatar.textContent = label.charAt(0).toUpperCase();
        }
    }
    const title = document.querySelector('title');
    if (title && (row.shopName || label)) title.textContent = 'MarkiThon — ' + (row.shopName || label);
}

async function loadShopProfile() {
    const row = await api.get('/api/profile');
    applyShopProfile(row);
    return row;
}

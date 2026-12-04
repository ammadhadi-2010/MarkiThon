const fs = require('fs');
const path = require('path');

function slugFromName(name) {
    const slug = String(name || '')
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
    return slug || 'category';
}

function presentExploreCategory(row, extra) {
    const item = row && row.toJSON ? row.toJSON() : (row || {});
    return Object.assign({
        id: item.id,
        name: item.name,
        slug: item.slug,
        imageurl: item.imageurl || item.imageUrl || '',
        sortOrder: Number(item.sortOrder) || 0,
        isFeaturedOnHome: item.isFeaturedOnHome !== false,
        isActive: item.isActive !== false,
        sourceType: item.sourceType || 'custom',
        categoryId: item.categoryId || '',
        subcategoryId: item.subcategoryId || '',
        parentPath: item.parentPath || ''
    }, extra || {});
}

function writeExploreImage(body) {
    const parsed = require('./safeUpload').parseDataImage(body.data || body.dataUrl);
    if (!parsed) return '';
    const { buffer, ext } = parsed;
    const dir = path.join(__dirname, '../public/uploads/explore');
    const name = 'cat-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.' + ext;
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, name), buffer);
    return '/uploads/explore/' + name;
}

function cleanImageurl(value) {
    const url = String(value || '').trim();
    if (!url) return '';
    if (/^\/uploads\/explore\/[a-z0-9._-]+$/i.test(url)) return url;
    if (/^https?:\/\//i.test(url)) return url.slice(0, 500);
    if (/^data:image\/(png|jpeg|jpg|webp);base64,/i.test(url)) {
        return writeExploreImage({ data: url }) || '';
    }
    return '';
}

function parseFlags(body) {
    const featured = body.isFeaturedOnHome;
    const active = body.isActive;
    return {
        sortOrder: Number.isFinite(Number(body.sortOrder)) ? Math.round(Number(body.sortOrder)) : 0,
        isFeaturedOnHome: featured === false || featured === 'false' || featured === 0 ? false : true,
        isActive: active === false || active === 'false' || active === 0 ? false : true
    };
}

module.exports = {
    slugFromName,
    presentExploreCategory,
    writeExploreImage,
    cleanImageurl,
    parseFlags
};

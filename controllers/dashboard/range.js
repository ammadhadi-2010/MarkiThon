function startOfDay(date) {
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);
    return d;
}

function endOfDay(date) {
    const d = new Date(date);
    d.setHours(23, 59, 59, 999);
    return d;
}

function weekdayLabel(date) {
    return date.toLocaleDateString('en-US', { weekday: 'short' });
}

function currentWeekRange(now) {
    const today = startOfDay(now || new Date());
    const day = today.getDay();
    const mondayOffset = day === 0 ? -6 : 1 - day;
    const from = new Date(today);
    from.setDate(today.getDate() + mondayOffset);
    const to = endOfDay(new Date(from.getFullYear(), from.getMonth(), from.getDate() + 6));
    return { from, to };
}

function grainRange(grain) {
    const now = new Date();
    if (grain === 'month') {
        const from = startOfDay(new Date(now.getFullYear(), now.getMonth(), 1));
        return { from, to: endOfDay(now) };
    }
    if (grain === 'week') {
        const from = startOfDay(now);
        from.setDate(now.getDate() - 6);
        return { from, to: endOfDay(now) };
    }
    return currentWeekRange(now);
}

function shopSlug(name) {
    return String(name || 'Ammad Hadi Stor').toLowerCase().replace(/[^a-z0-9]+/g, '')
        || 'ammadhadistor';
}

function localIso(date) {
    const d = new Date(date);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function fillLocalDays(from, to, totals) {
    const map = totals && typeof totals === 'object' ? totals : {};
    const rows = [];
    const cursor = startOfDay(from);
    const end = startOfDay(to);
    while (cursor <= end) {
        const label = localIso(cursor);
        rows.push({ label, total: map[label] || 0 });
        cursor.setDate(cursor.getDate() + 1);
    }
    return rows;
}

module.exports = {
    startOfDay, endOfDay, weekdayLabel, currentWeekRange, grainRange, shopSlug, localIso, fillLocalDays
};

function saVisitorStrip(visitors) {
    const row = visitors || {};
    if (!saIcon || !saStat) return '';
    const people = saIcon('<circle cx="12" cy="8" r="3"/><path d="M5 19c1.4-3 3.4-4.5 7-4.5S17.6 16 19 19"/>');
    const shop = saIcon('<path d="M4 20V9l8-5 8 5v11"/><path d="M9 20v-6h6v6"/>');
    const clock = saIcon('<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>');
    const link = saIcon('<path d="M10 13a5 5 0 0 0 7 0l1-1a5 5 0 0 0-7-7l-1 1"/><path d="M14 11a5 5 0 0 0-7 0l-1 1a5 5 0 1 0 7 7l1-1"/>');
    return `<div class="sa-stats sa-visitor-strip">
        ${saStat('cyan', people, 'Customer logins', saCount(row.customerLogins), 0, saCount(row.recentCustomers) + ' active this week')}
        ${saStat('blue', shop, 'Shopkeepers', saCount(row.shopkeepers), 0, saCount(row.customers) + ' customers / visitors')}
        ${saStat('green', clock, 'Logins (7 days)', saCount(row.loginsWeek), 0, saCount(row.recentVisitors) + ' recent visitors')}
        ${saStat('orange', link, 'Referral sign-ins', saCount(row.referredCustomers), 0, 'Attributed to shopkeepers')}
    </div>`;
}

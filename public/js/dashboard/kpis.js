function dashTrendClass(value) {
    return Number(value) >= 0 ? 'kpi-trend up' : 'kpi-trend down';
}

function dashPct(value) {
    const n = Number(value) || 0;
    const sign = n >= 0 ? '+' : '';
    return `${sign}${n}%`;
}

function paintDashHeader(data) {
    const name = (data && data.shopName) || 'Ammad Hadi Stor';
    const hello = document.getElementById('dashHello');
    if (hello) hello.textContent = `Welcome Back, ${name}!`;
    const online = document.getElementById('dashOnline');
    if (online) {
        const live = Boolean(data && data.storeOnline);
        online.classList.toggle('off', !live);
        online.innerHTML = live
            ? '<i></i> Your Store is Online'
            : '<i></i> Your Store is Offline';
    }
    const link = document.getElementById('dashViewStore');
    if (link) {
        const href = (data && data.storeUrl) || '/ammadhadistor';
        link.setAttribute('href', href);
    }
}

function paintDashKpis(data) {
    const row = data || {};
    const sales = document.getElementById('dashTodaySales');
    if (sales) sales.textContent = typeof money === 'function' ? money(row.todaySales) : `Rs. ${row.todaySales || 0}`;
    const sTrend = document.getElementById('dashSalesTrend');
    if (sTrend) {
        sTrend.textContent = dashPct(row.salesGrowth);
        sTrend.className = dashTrendClass(row.salesGrowth);
    }
    const orders = document.getElementById('dashOrderCount');
    if (orders) orders.textContent = String(row.totalOrders || 0);
    const oTrend = document.getElementById('dashOrderTrend');
    if (oTrend) {
        oTrend.textContent = dashPct(row.ordersGrowth);
        oTrend.className = dashTrendClass(row.ordersGrowth);
    }
    const products = document.getElementById('dashProductCount');
    if (products) products.textContent = String(row.totalProducts || 0);
    const low = document.getElementById('dashLowStock');
    if (low) low.textContent = String(row.lowStock || 0);
}

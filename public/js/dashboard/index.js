let dashGrain = 'today';
let dashCache = null;

function emptyDashHome() {
    return {
        shopName: 'Ammad Hadi Stor',
        storeUrl: '/ammadhadistor',
        storeOnline: false,
        todaySales: 0,
        salesGrowth: 0,
        totalOrders: 0,
        ordersGrowth: 0,
        totalProducts: 0,
        lowStock: 0,
        grain: dashGrain,
        highlightDate: '',
        points: [],
        recentOrders: [],
        topSelling: []
    };
}

function paintDashboard(data) {
    const row = data || emptyDashHome();
    paintDashHeader(row);
    paintDashKpis(row);
    paintDashOrders(row.recentOrders);
    paintDashTop(row.topSelling);
    const canvas = document.getElementById('dashBars');
    if (canvas) drawDashBars(canvas, row.points || [], row.highlightDate);
}

async function refreshDashboard() {
    const canvas = document.getElementById('dashBars');
    if (canvas) showChartStatus(canvas, 'Loading sales overview...');
    try {
        dashCache = await api.get(`/api/reports/sales/home?grain=${encodeURIComponent(dashGrain)}`);
        paintDashboard(dashCache);
    } catch (error) {
        if (dashCache) paintDashboard(dashCache);
        showToast(error.message || 'Could not load dashboard.');
    }
}

function dashGoLowStock() {
    showView('reports');
    if (typeof openReport === 'function') {
        openReport('low-stock').catch((err) => showToast(err.message));
    }
}

function dashQuickAction(name) {
    if (name === 'product') {
        showView('inventory', { invMode: 'product' });
        if (typeof resetInvForm === 'function') resetInvForm();
        return;
    }
    if (name === 'stock') {
        showView('stock');
        if (typeof setStockTab === 'function') setStockTab('in');
        return;
    }
    if (name === 'order') return showView('billing');
    if (name === 'reports') return showView('reports');
}

function bindDashboard() {
    const root = document.getElementById('view-dashboard');
    root.querySelectorAll('[data-dashgrain]').forEach((btn) => btn.addEventListener('click', () => {
        dashGrain = btn.dataset.dashgrain;
        root.querySelectorAll('[data-dashgrain]').forEach((b) => b.classList.toggle('active', b === btn));
        refreshDashboard().catch((e) => showToast(e.message));
    }));
    document.getElementById('dashLowView').addEventListener('click', dashGoLowStock);
    document.getElementById('dashOrdersAll').addEventListener('click', () => {
        showView('store', { storeSec: 'orders' });
    });
    document.getElementById('dashTopAll').addEventListener('click', () => showView('inventory'));
    root.querySelector('.dash-quick-grid').addEventListener('click', (event) => {
        const btn = event.target.closest('[data-dashact]');
        if (btn) dashQuickAction(btn.dataset.dashact);
    });
    document.getElementById('dashOrderList').addEventListener('click', (event) => {
        const row = event.target.closest('[data-dashorder]');
        if (!row || !row.dataset.dashorder) return;
        if (row.dataset.dashkind === 'store') {
            showView('store', { storeSec: 'orders' });
            if (typeof osOrdDrawerOpen === 'function') osOrdDrawerOpen(row.dataset.dashorder);
            return;
        }
        showView('billing');
    });
    window.addEventListener('resize', () => {
        if (!root.classList.contains('active') || !dashCache) return;
        const canvas = document.getElementById('dashBars');
        if (canvas) drawDashBars(canvas, dashCache.points || [], dashCache.highlightDate);
    });
}

document.addEventListener('DOMContentLoaded', () => {
    const root = document.getElementById('view-dashboard');
    if (!root) return;
    root.innerHTML = dashboardMarkup();
    disableAutofill(root);
    bindDashboard();
    if (typeof shopOpsUnlocked === 'function' && !shopOpsUnlocked()) return;
    refreshDashboard().catch((e) => showToast(e.message));
});

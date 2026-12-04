function dashboardMarkup() {
    return `
    <div class="dash-home">
        <header class="dash-hero">
            <div class="dash-hero-copy">
                <span class="dash-hero-icon" aria-hidden="true">🏪</span>
                <div>
                    <h2 id="dashHello">Welcome Back, Ammad Hadi Stor!</h2>
                    <p>Here is what is happening with your shop today.</p>
                </div>
            </div>
            <div class="dash-hero-actions">
                <span class="dash-online" id="dashOnline"><i></i> Your Store is Online</span>
                <a class="dash-view-store" id="dashViewStore" href="/" target="_blank" rel="noopener">View Store →</a>
            </div>
        </header>
        <div id="dashReferral" class="dash-referral-host" hidden></div>
        <section class="dash-kpis">
            <article class="dash-kpi kpi-sales">
                <span class="kpi-ico">🛒</span>
                <strong id="dashTodaySales">Rs. 0</strong>
                <span>Today's Sales</span>
                <em class="kpi-trend up" id="dashSalesTrend">+0%</em>
            </article>
            <article class="dash-kpi kpi-orders">
                <span class="kpi-ico">🛍️</span>
                <strong id="dashOrderCount">0</strong>
                <span>Total Orders</span>
                <em class="kpi-trend up" id="dashOrderTrend">+0%</em>
            </article>
            <article class="dash-kpi kpi-products">
                <span class="kpi-ico">📦</span>
                <strong id="dashProductCount">0</strong>
                <span>Total Products</span>
            </article>
            <article class="dash-kpi kpi-low">
                <span class="kpi-ico">⚠️</span>
                <strong id="dashLowStock">0</strong>
                <span>Low Stock</span>
                <button type="button" class="kpi-link" id="dashLowView">View →</button>
            </article>
        </section>
        <div class="dash-mid">
            <section class="card dash-chart-card">
                <div class="card-title">
                    <span>Sales Overview</span>
                    <div class="seg dash-grain">
                        <button type="button" class="active" data-dashgrain="today">Today</button>
                        <button type="button" data-dashgrain="week">This Week</button>
                        <button type="button" data-dashgrain="month">This Month</button>
                    </div>
                </div>
                <div class="chart-box dash-bar-box">
                    <div class="chart-tip" hidden></div>
                    <canvas id="dashBars" width="640" height="240" aria-label="Sales overview chart"></canvas>
                </div>
            </section>
            <section class="card dash-orders-card">
                <div class="card-title">
                    <span>Recent Orders</span>
                    <button type="button" class="dash-text-link" id="dashOrdersAll">View All →</button>
                </div>
                <div class="dash-order-list" id="dashOrderList"></div>
            </section>
        </div>
        <div class="dash-bot">
            <section class="card dash-top-card">
                <div class="card-title">
                    <span>Top Selling Products</span>
                    <button type="button" class="dash-text-link" id="dashTopAll">View All →</button>
                </div>
                <div class="dash-top-grid" id="dashTopGrid"></div>
            </section>
            <section class="card dash-quick-card">
                <div class="card-title">Quick Actions</div>
                <div class="dash-quick-grid">
                    <button type="button" class="dash-quick q-blue" data-dashact="product">Add Product</button>
                    <button type="button" class="dash-quick q-green" data-dashact="stock">Update Stock</button>
                    <button type="button" class="dash-quick q-violet" data-dashact="order">New Order</button>
                    <button type="button" class="dash-quick q-amber" data-dashact="reports">View Reports</button>
                </div>
            </section>
        </div>
    </div>`;
}

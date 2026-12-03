function moneyRs(n) {
    return 'Rs. ' + Number(n || 0).toLocaleString();
}

function paintSalesOverview(data) {
    const wrap = document.getElementById('rpOverview');
    if (!wrap) return;
    wrap.hidden = false;
    document.getElementById('rpRev').textContent = moneyRs(data.totalSalesRevenue);
    document.getElementById('rpExp').textContent = moneyRs(data.totalExpenses);
    const net = document.getElementById('rpNet');
    const profit = Number(data.estimatedNetProfit || 0);
    net.textContent = moneyRs(profit);
    net.classList.toggle('sup-due', profit < 0);
}

function paintSalesReport(data) {
    paintSalesOverview(data || {});
    paintLabeledTable(data, { keepOverview: true });
}

function hideSalesOverview() {
    const wrap = document.getElementById('rpOverview');
    if (wrap) wrap.hidden = true;
}

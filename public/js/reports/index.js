let activeReport = 'sales';

function localIso(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

function rangeQuery() {
    const from = document.getElementById('rpFrom').value;
    const to = document.getElementById('rpTo').value;
    const params = new URLSearchParams();
    if (from) {
        params.set('from', from);
        params.set('startDate', from);
    }
    if (to) {
        params.set('to', to);
        params.set('endDate', to);
    }
    return params.toString();
}

function setDefaultDates() {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    document.getElementById('rpFrom').value = localIso(start);
    document.getElementById('rpTo').value = localIso(now);
}

function renderReportCards() {
    document.getElementById('rpGrid').innerHTML = REPORT_CARDS.map((card) => `
        <button type="button" class="report-card" data-report="${card[0]}">
            <div class="icon-badge ${card[3]}">${card[4]}</div>
            <h3>${card[1]}</h3>
            <p>${card[2]}</p>
        </button>
    `).join('');
}

function setHidden(id, hidden) {
    const el = document.getElementById(id);
    if (el) el.hidden = hidden;
}

function showReportPage(open) {
    const root = document.getElementById('view-reports');
    if (root) root.classList.toggle('rp-open', !!open);
    setHidden('rpGrid', !!open);
    setHidden('rpModal', !open);
    setHidden('rpClose', !open);
    setHidden('rpHomeTitle', !!open);
    setHidden('rpModalTitle', !open);
    setHidden('rpExport', !!open);
    setHidden('rpModalExport', !open);
    if (!open && typeof hideSalesOverview === 'function') hideSalesOverview();
}

function downloadBlob(blob, filename) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    URL.revokeObjectURL(a.href);
}

async function openReport(type) {
    activeReport = type;
    const card = REPORT_CARDS.find((c) => c[0] === type);
    document.getElementById('rpModalTitle').textContent = card ? card[1] : 'Report';
    const tools = document.getElementById('rpSupplierTools');
    if (type === 'suppliers') {
        bindSupplierReport();
        await openSupplierReport();
        return;
    }
    if (tools) tools.hidden = true;
    const qs = rangeQuery();
    const data = await api.get(`/api/reports/${type}${qs ? `?${qs}` : ''}`);
    if (type === 'sales') paintSalesReport(data);
    else paintLabeledTable(data);
    if (data.message && !(data.rows && data.rows.length)) showToast(data.message);
    showReportPage(true);
}

async function exportActive() {
    const qs = rangeQuery();
    const url = `/api/reports/export?type=${encodeURIComponent(activeReport)}${qs ? `&${qs}` : ''}`;
    const target = typeof apiUrl === 'function' ? apiUrl(url) : url;
    const res = await fetch(target, { credentials: 'include', headers: apiAuthHeaders() });
    if (!res.ok) throw new Error('Could not export this report.');
    downloadBlob(await res.blob(), `${activeReport}-report.csv`);
    const card = REPORT_CARDS.find((c) => c[0] === activeReport);
    api.post('/api/reports/sales/recent-downloads', {
        title: `${card ? card[1] : 'Report'}`,
        reportType: activeReport,
        rangeLabel: `${document.getElementById('rpFrom').value} - ${document.getElementById('rpTo').value}`
    }).catch(() => {});
}

function closeReportPage() {
    showReportPage(false);
    const tools = document.getElementById('rpSupplierTools');
    if (tools) tools.hidden = true;
    ['rpPayModal', 'rpLedModal'].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.hidden = true;
    });
}

document.addEventListener('DOMContentLoaded', () => {
    const root = document.getElementById('view-reports');
    root.innerHTML = reportsMarkup();
    disableAutofill(root);
    setDefaultDates();
    renderReportCards();
    document.getElementById('rpGrid').addEventListener('click', (e) => {
        const card = e.target.closest('[data-report]');
        if (card) openReport(card.dataset.report).catch((err) => showToast(err.message));
    });
    document.getElementById('rpClose').addEventListener('click', closeReportPage);
    document.getElementById('rpExport').addEventListener('click', () => {
        exportActive().catch((err) => showToast(err.message));
    });
    document.getElementById('rpFrom').addEventListener('change', () => {
        if (!document.getElementById('rpModal').hidden) {
            openReport(activeReport).catch((err) => showToast(err.message));
        }
    });
    document.getElementById('rpTo').addEventListener('change', () => {
        if (!document.getElementById('rpModal').hidden) {
            openReport(activeReport).catch((err) => showToast(err.message));
        }
    });
    document.getElementById('rpModalExport').addEventListener('click', () => {
        if (activeReport === 'suppliers') {
            exportSupplierReportCsv();
            return;
        }
        exportActive().catch((err) => showToast(err.message));
    });
});

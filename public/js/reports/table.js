function paintReportMeta(data) {
    const el = document.getElementById('rpSummary');
    if (!el) return;
    const text = data && data.summary ? data.summary : '';
    el.hidden = !text;
    el.textContent = text;
}

function paintLabeledTable(data, options) {
    const keepOverview = options && options.keepOverview;
    if (!keepOverview && typeof hideSalesOverview === 'function') hideSalesOverview();
    const columns = (data && data.columns) || [];
    const rows = (data && data.rows) || [];
    const head = document.getElementById('rpHead');
    const body = document.getElementById('rpBody');
    if (!columns.length) {
        head.innerHTML = '';
        body.innerHTML = '<tr><td class="empty">No records in this date range.</td></tr>';
        paintReportMeta(data);
        return;
    }
    head.innerHTML = `<tr>${columns.map((col) => `<th>${escapeHtml(col[1])}</th>`).join('')}</tr>`;
    if (!rows.length) {
        body.innerHTML = `<tr><td colspan="${columns.length}" class="empty">No records in this date range.</td></tr>`;
        paintReportMeta(data);
        return;
    }
    body.innerHTML = rows.map((row) =>
        `<tr>${columns.map((col) => {
            const value = row[col[0]] != null ? row[col[0]] : '-';
            return `<td>${escapeHtml(value)}</td>`;
        }).join('')}</tr>`
    ).join('');
    paintReportMeta(data);
}

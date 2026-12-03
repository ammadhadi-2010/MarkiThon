function designsMarkup() {
    return `
    <div class="card">
        <div class="rp-page-bar">
            <button type="button" class="ghost" id="designBack">Back to Inventory</button>
            <div class="card-title">Design Management</div>
            ${catalogPageActions('design')}
        </div>
        <p class="empty">Design names used on Stock In (floral, printed, check, and shop-specific designs).</p>
        <form id="designForm" class="grid-2" autocomplete="off" style="margin:14px 0">
            <div class="field"><label>Design Name</label>
                <input id="designName" name="designName" required placeholder="Floral Print" autocomplete="off"></div>
            <div class="actions" style="align-items:flex-end">
                <button type="submit" class="primary">Save Design</button>
            </div>
        </form>
        <div class="table-wrap">
            <table>
                <thead>
                    <tr><th>Design</th><th>Type</th><th>Actions</th></tr>
                </thead>
                <tbody id="designTable"></tbody>
            </table>
        </div>
    </div>`;
}

function returnsMarkup() {
    return `
    <div class="ret-page">
        <div class="card-title">Returns</div>
        <div class="ret-tabs" role="tablist">
            <button type="button" class="ret-tab active" data-rettab="new">New Return</button>
            <button type="button" class="ret-tab" data-rettab="list">Saved Vouchers</button>
            <button type="button" class="ret-tab" data-rettab="settings">Return Settings</button>
        </div>
        <section id="retPaneNew" class="ret-pane">
            <div class="card ret-card">
                <form id="retForm" class="ret-form" autocomplete="off">
                    <div class="grid-2">
                        <div class="field list-search">
                            <label>Original Bill</label>
                            <input id="retBillSearch" placeholder="Search bill no, customer or phone..." autocomplete="off">
                            <div id="retBillHits" class="search-hits" hidden></div>
                            <input type="hidden" id="retBillId">
                            <input type="hidden" id="retBillNo">
                        </div>
                        <div class="field">
                            <label>Return Date</label>
                            <input id="retDate" type="date" required>
                        </div>
                    </div>
                    <div class="grid-2">
                        <div class="field">
                            <label>Customer</label>
                            <input id="retCustomer" value="Walk-in Customer" autocomplete="off">
                        </div>
                        <div class="field">
                            <label>Phone</label>
                            <input id="retPhone" autocomplete="off">
                        </div>
                    </div>
                    <div class="grid-2">
                        <div class="field">
                            <label>Reason</label>
                            <select id="retReason"></select>
                        </div>
                        <div class="field">
                            <label>Refund Method</label>
                            <select id="retPay">
                                <option>Cash</option>
                                <option>JazzCash</option>
                                <option>EasyPaisa</option>
                                <option>Bank Transfer</option>
                            </select>
                        </div>
                    </div>
                    <div class="field list-search">
                        <label>Add Product</label>
                        <input id="retSearch" placeholder="Search product by name, SKU or barcode..." autocomplete="off">
                        <div id="retHits" class="search-hits" hidden></div>
                    </div>
                    <div id="retRows" class="ret-rows"></div>
                    <div class="field">
                        <label>Notes</label>
                        <textarea id="retNotes" placeholder="Optional note"></textarea>
                    </div>
                    <div class="ret-summary">
                        <span>Refund Total</span>
                        <strong id="retGrand">0</strong>
                    </div>
                    <div class="print-actions">
                        <button type="submit" class="btn-save">Save Return Voucher</button>
                        <button type="button" class="primary" id="retPrint">Print Voucher</button>
                    </div>
                </form>
            </div>
        </section>
        <section id="retPaneList" class="ret-pane" hidden>
            <div class="card ret-card">
                <div class="card-title">Saved Return Vouchers</div>
                <div class="table-wrap">
                    <table>
                        <thead>
                            <tr>
                                <th>Voucher</th>
                                <th>Date</th>
                                <th>Customer</th>
                                <th>Bill</th>
                                <th>Refund</th>
                                <th>Stock</th>
                            </tr>
                        </thead>
                        <tbody id="retTable"></tbody>
                    </table>
                </div>
            </div>
        </section>
        <section id="retPaneSettings" class="ret-pane" hidden>
            <div class="card ret-card">
                <div class="card-title">Return Settings</div>
                <form id="retSetForm" class="ret-form" autocomplete="off">
                    <label class="ret-check">
                        <input id="retSetRestock" type="checkbox" checked>
                        Restock returned goods into inventory
                    </label>
                    <label class="ret-check">
                        <input id="retSetBill" type="checkbox">
                        Require original bill number
                    </label>
                    <label class="ret-check">
                        <input id="retSetPrint" type="checkbox">
                        Print voucher after save
                    </label>
                    <div class="field">
                        <label>Default refund method</label>
                        <select id="retSetPay">
                            <option>Cash</option>
                            <option>JazzCash</option>
                            <option>EasyPaisa</option>
                            <option>Bank Transfer</option>
                        </select>
                    </div>
                    <div class="field">
                        <label>Return reasons (one per line)</label>
                        <textarea id="retSetReasons" rows="6"></textarea>
                    </div>
                    <div class="actions">
                        <button type="submit" class="primary">Save Settings</button>
                    </div>
                </form>
            </div>
        </section>
    </div>`;
}

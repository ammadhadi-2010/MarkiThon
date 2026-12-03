function receiveMarkup() {
    const invoice = typeof recvProofField === 'function' ? recvProofField(
        'recvInvoiceFile', 'recvInvoiceImage', 'recvInvoicePrev', 'recvInvoiceHint',
        'Invoice Bill Photo / Scan', 'Drag/drop or attach supplier paper invoice'
    ) : '';
    const slip = typeof recvProofField === 'function' ? recvProofField(
        'recvPayProofFile', 'recvPayProofImage', 'recvPayProofPrev', 'recvPayProofHint',
        'Payment Slip / Transfer Proof', 'Attach payment screenshot'
    ) : '';
    return `
    <div id="recvWrap">
    <div id="recvDone" class="card recv-done" hidden>
        <div class="card-title">Stock receipt saved</div>
        <p class="wl-hint" id="recvDoneText">Purchase posted to stock and the supplier ledger.</p>
        <div class="actions">
            <button type="button" class="primary" id="recvPrintQr">Print QR Slips</button>
            <button type="button" class="ghost" id="recvPrintInv">Print Supplier Invoice</button>
            <button type="button" class="ghost" id="recvNew">New Receipt</button>
        </div>
    </div>
    <form id="recvForm" class="si-form" autocomplete="off">
        <input id="recvVoucherId" name="recvVoucherId" type="hidden" autocomplete="off">
        <input id="recvProductId" name="recvProductId" type="hidden" autocomplete="off">
        <div class="card si-header">
            <div class="card-title">Stock In / Purchase Receipt</div>
            <div class="si-head-grid">
                <div class="field"><label>Select Supplier *</label>
                    <select id="recvSupplierId" name="recvSupplierId" data-si-nav required autocomplete="off">
                        <option value="">Select supplier</option>
                    </select></div>
                <div class="field"><label>Invoice / Receiving Date *</label>
                    <input id="recvDate" name="recvDate" type="date" required data-si-nav autocomplete="off"></div>
                <div class="field"><label>Reference Bill No. *</label>
                    <input id="recvBill" name="recvBill" required placeholder="INV-1042" data-si-nav autocomplete="off"></div>
                ${invoice}
            </div>
        </div>
        <div class="card si-lines">
            <div class="card-title">Products &amp; selling rates</div>
            <p class="wl-hint">Each row is one product color on this voucher. Left side is purchase; right side is selling rates for that row.</p>
            <div id="siRows"></div>
            <div class="si-line-actions">
                <button type="button" class="ghost" id="siAddColor">+ Add Color</button>
                <button type="button" class="primary" id="siAddProduct">+ Add Product</button>
            </div>
        </div>
        <div class="card si-pay-card">
            <div id="siGrandBadge" class="inv-total-badge">Voucher Grand Total: Rs. 0</div>
            <section class="recv-step">
                <h4>2. Payment Details</h4>
                <div class="grid-2">
                    <div class="field">
                        <label>Payment Status</label>
                        <select id="recvPayMode" name="recvPayMode" data-si-nav autocomplete="off">
                            <option value="full">Paid (Cash / Bank)</option>
                            <option value="partial">Partial Payment</option>
                            <option value="credit">Unpaid / Credit</option>
                        </select>
                    </div>
                    <div class="field" id="recvMethodField">
                        <label>Pay Method</label>
                        <select id="recvPayMethod" name="recvPayMethod" data-si-nav autocomplete="off">
                            <option>Cash</option>
                            <option>Bank Transfer</option>
                            <option>JazzCash / EasyPaisa</option>
                            <option>Cheque</option>
                        </select>
                    </div>
                </div>
                <div id="recvPaidWrap" class="field" hidden>
                    <label>Amount Paid Now</label>
                    <input id="recvPaidNow" name="recvPaidNow" type="number" min="0" step="0.01"
                        placeholder="0" data-si-nav autocomplete="off">
                </div>
                <p id="recvBalance" class="wl-hint">Ledger balance due: Rs. 0</p>
                <div id="recvPayProofWrap">${slip}</div>
            </section>
            <div class="actions recv-save-actions">
                <button type="button" class="ghost" id="recvCancel">Clear Receipt</button>
                <button type="submit" class="primary" id="recvSave">Save Stock Receipt</button>
            </div>
        </div>
    </form>
    ${typeof recvVouchersMarkup === 'function' ? recvVouchersMarkup() : ''}
    <div id="recvConfirm" class="modal-back">
        <div class="modal-card">
            <div class="card-title">Confirm stock receipt</div>
            <p id="recvConfirmBody" class="wl-hint"></p>
            <div class="actions">
                <button type="button" class="ghost" id="recvConfirmNo">Cancel</button>
                <button type="button" class="primary" id="recvConfirmYes">Confirm &amp; Save</button>
            </div>
        </div>
    </div>
    </div>`;
}

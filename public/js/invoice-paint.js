function invLineQty(line) {
    if (line.quantitySold != null) return line.quantitySold;
    return line.quantityMeters;
}

function invLineUnit(line) {
    return String(line.sellUnit || '').trim();
}

function invItemCell(line) {
    const spec = (typeof posItemSpecLabel === 'function' ? posItemSpecLabel(line) : '')
        || (typeof bedsheetSpecLabel === 'function' ? bedsheetSpecLabel(line) : '')
        || line.specLabel || '';
    return `${escapeHtml(line.title)}${spec ? `<span class="inv-line-spec">${escapeHtml(spec)}</span>` : ''}`;
}

function invMoneyNum(value) {
    return Math.round((Number(value) || 0) * 100) / 100;
}

function invResolvedPaid(bill, grand) {
    if (bill.amountPaid != null && bill.amountPaid !== '') return invMoneyNum(bill.amountPaid);
    const method = String(bill.paymentMethod || '');
    if (/unpaid|credit/i.test(method)) return 0;
    if (/partial/i.test(method)) return invMoneyNum(bill.amountPaid);
    return grand;
}

function paintInvoice(bill) {
    lastInvoice = bill;
    document.getElementById('invNumber').textContent = bill.number || 'Invoice';
    document.getElementById('invDate').textContent = formatInvDate(bill.createdAt);
    document.getElementById('invPay').textContent = bill.paymentMethod || 'Cash';
    document.getElementById('invCustName').textContent = bill.customerName || 'Walk-in Customer';
    document.getElementById('invCustPhone').textContent = bill.customerPhone || '';
    const thanks = document.getElementById('invThanks')
        || document.querySelector('#printable-receipt .slip-thanks');
    if (thanks) thanks.hidden = bill.kind === 'stock';
    const items = bill.items || [];
    document.getElementById('invItems').innerHTML = items.map((line) => `
        <tr>
            <td>${invLineQty(line)} ${escapeHtml(invLineUnit(line))}</td>
            <td>${invItemCell(line)}</td>
            <td>${moneyInv(line.rate)}</td>
            <td>${moneyInv(line.total)}</td>
        </tr>`).join('') || '<tr><td colspan="4">No items</td></tr>';
    const a4 = document.getElementById('invA4Items');
    if (a4) {
        a4.innerHTML = items.map((line, index) => `
            <tr>
                <td>${index + 1}</td>
                <td>${invItemCell(line)}</td>
                <td>${invLineQty(line)} ${escapeHtml(invLineUnit(line))}</td>
                <td>${moneyInv(line.rate)}</td>
                <td>${moneyInv(line.total)}</td>
            </tr>`).join('') || '<tr><td colspan="5">No items</td></tr>';
    }
    const lineSum = items.reduce((sum, line) => sum + invMoneyNum(line.total), 0);
    const sub = invMoneyNum(bill.subTotal != null ? bill.subTotal : lineSum);
    const disc = invMoneyNum(bill.discount);
    const taxAmt = invMoneyNum(bill.tax);
    const grand = invMoneyNum(bill.grandTotal != null ? bill.grandTotal : Math.max(sub + taxAmt - disc, 0));
    const paid = Math.min(invResolvedPaid(bill, grand), grand);
    const due = invMoneyNum(Math.max(grand - paid, 0));
    bill.amountPaid = paid;
    bill.balanceDue = due;
    document.getElementById('invSub').textContent = moneyInv(sub);
    const tax = document.getElementById('invTax');
    if (tax) tax.textContent = moneyInv(taxAmt);
    const taxRow = document.getElementById('invTaxRow');
    if (taxRow) taxRow.hidden = taxAmt <= 0;
    document.getElementById('invDisc').textContent = moneyInv(disc);
    const paidEl = document.getElementById('invPaid');
    if (paidEl) paidEl.textContent = moneyInv(paid);
    const dueEl = document.getElementById('invDue');
    if (dueEl) dueEl.textContent = moneyInv(due);
    const dueRow = document.getElementById('invDueRow');
    if (dueRow) dueRow.hidden = due <= 0;
    document.getElementById('invGrand').textContent = moneyInv(grand);
    document.getElementById('invGrandRow')?.classList.toggle('slip-grand', due <= 0);
    paintInvBarcode(bill.number);
    const sheet = document.getElementById('printable-receipt');
    if (sheet) sheet.hidden = false;
    const qrBtn = document.getElementById('invPrintQr');
    const stock = bill.kind === 'stock';
    if (qrBtn) qrBtn.hidden = !stock;
    document.getElementById('invFormatBar')?.classList.toggle('has-qr', stock);
}

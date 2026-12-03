function billShareMoney(value) {
    return 'Rs. ' + Number(value || 0).toLocaleString();
}

function billShareKind(bill) {
    return bill && bill.channel === 'wholesale' ? 'Wholesale order' : 'Retail bill';
}

function billShareUrl(shop) {
    const store = shop && (shop.websiteUrl || shop.storeUrl);
    if (store) return String(store);
    try { return location.origin || ''; } catch (error) { return ''; }
}

function billShareShopNow() {
    const name = document.getElementById('invShopName')?.textContent
        || document.getElementById('shopName')?.textContent
        || 'Ammad Hadi Stor';
    return { shopName: name.trim() || 'Ammad Hadi Stor' };
}

function billShareSummary(bill, shop) {
    const name = (shop && shop.shopName) || 'Ammad Hadi Stor';
    const store = billShareUrl(shop);
    const lines = (bill.items || []).slice(0, 12).map((line) => {
        const qty = line.quantitySold != null ? line.quantitySold : line.quantityMeters;
        return '- ' + (line.title || 'Item') + ' × ' + qty + ' = ' + billShareMoney(line.total);
    });
    if ((bill.items || []).length > 12) lines.push('- …');
    return [
        name,
        billShareKind(bill) + ' ' + (bill.number || ''),
        bill.customerName ? ('Customer: ' + bill.customerName) : '',
        lines.join('\n'),
        'Bill total: ' + billShareMoney(bill.grandTotal),
        bill.amountPaid != null ? ('Paid: ' + billShareMoney(bill.amountPaid)) : '',
        bill.balanceDue > 0 ? ('Balance due: ' + billShareMoney(bill.balanceDue)) : '',
        'Payment: ' + (bill.paymentMethod || 'Cash'),
        store ? ('Link: ' + store) : '',
        'Thank you for shopping at ' + name + '.'
    ].filter(Boolean).join('\n');
}

async function shareCurrentBill() {
    const bill = (typeof lastInvoice !== 'undefined' && lastInvoice) ? lastInvoice : null;
    if (!bill) return showToast('Open a bill first.');
    const shop = billShareShopNow();
    const text = billShareSummary(bill, shop);
    const url = billShareUrl(shop);
    if (typeof navigator.share === 'function') {
        await navigator.share({ title: shop.shopName + ' bill', text, url: url || undefined });
        showToast('Bill shared.');
        return;
    }
    const full = text + (url ? '\n' + url : '');
    if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(full);
        showToast('Bill summary copied.');
        return;
    }
    window.open('https://wa.me/?text=' + encodeURIComponent(full), '_blank', 'noopener');
}

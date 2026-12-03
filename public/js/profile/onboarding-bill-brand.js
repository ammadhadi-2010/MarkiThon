function onboardingBillBrandMarkup() {
    const upload = typeof obUploadCard === 'function'
        ? obUploadCard('obBillLogo', 'Bill Logo', 'B', 'Upload Bill Logo')
        : '';
    return `
        <div class="ob-bill-brand">
            <p class="ob-label">Billing slip</p>
            <p class="ob-hint">This logo prints at the top of the bill. The line below prints under the barcode.</p>
            <div class="ob-bill-brand-row">
                ${upload}
                <div class="field ob-bill-thanks">
                    <label>Text under the bill</label>
                    <textarea id="obBillFooter" name="obBillFooter" rows="3" maxlength="160"
                        placeholder="Thank you for shopping at Google Mobile Shop."
                        autocomplete="off"></textarea>
                </div>
            </div>
        </div>`;
}

function fillObBillBrand(row) {
    const footer = document.getElementById('obBillFooter');
    if (footer) footer.value = row.billFooterText || '';
    if (typeof paintObDrop === 'function') {
        paintObDrop('obBillLogo', row.billLogoUrl || '', 'B');
    }
}

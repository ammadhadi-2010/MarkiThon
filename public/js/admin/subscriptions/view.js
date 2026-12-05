function saSubPlanFields(plan, index) {
    const p = plan || {};
    const feats = (p.features || []).join('\n');
    return `<article class="sa-sub-plan" data-sub-index="${index}">
        <h4>Plan ${index + 1}</h4>
        <label>Plan ID<input class="sa-sub-id" autocomplete="off" value="${saText(p.id || '')}"></label>
        <label>Display label<input class="sa-sub-label" autocomplete="off" value="${saText(p.label || '')}"></label>
        <label>Icon<input class="sa-sub-icon" autocomplete="off" value="${saText(p.icon || '📦')}"></label>
        <div class="sa-sub-row">
            <label>Monthly (Rs.)<input class="sa-sub-monthly" type="number" min="0" autocomplete="off" value="${p.monthlyPrice ?? 0}"></label>
            ${index === 0 || String(p.id || '').toLowerCase() === 'basic'
                ? ''
                : `<label>Yearly (Rs.)<input class="sa-sub-yearly" type="number" min="0" autocomplete="off" value="${p.yearlyPrice ?? 0}"></label>`}
        </div>
        <div class="sa-sub-row">
            <label>Product limit<input class="sa-sub-products" type="number" min="0" autocomplete="off" value="${p.productLimit ?? 0}"></label>
            <label>Order limit<input class="sa-sub-orders" type="number" min="0" autocomplete="off" value="${p.orderLimit ?? 0}"></label>
        </div>
        <label class="sa-sub-pop"><input type="checkbox" class="sa-sub-popular" autocomplete="off"${p.popular ? ' checked' : ''}> Mark as most popular</label>
        <label>Features (one per line)<textarea class="sa-sub-features" rows="3" autocomplete="off">${saText(feats)}</textarea></label>
    </article>`;
}

function saSubscriptionsMarkup() {
    return `<div id="saSubscriptions">
        ${saHead('Subscription Packages', 'Renew shops, manage packages, and keep inventory unlock dates in sync.')}
        <div id="saSubRenewal"></div>
        <details class="sa-card sa-sub-more">
            <summary>Advanced: marketplace plan catalog &amp; pending payments</summary>
            <div class="sa-sub-more-body">
                <section class="sa-sub-editor">
                    <div class="sa-head"><h3>Plan catalog</h3><button class="sa-add" type="button" id="saSubSave">Save Plans</button></div>
                    <p class="sa-muted">Marketplace checkout plans. Shop renewals stay in the table above.</p>
                    <div id="saSubPlans"></div>
                    <p class="sa-note" id="saSubNote"></p>
                </section>
                <section>
                    <h3>Pending payments</h3>
                    <div id="saSubPending"></div>
                </section>
            </div>
        </details>
    </div>`;
}

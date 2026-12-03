function saProStaff(staff) {
    const rows = staff || [];
    if (!rows.length) return '<p class="sa-muted">No staff records for this shop.</p>';
    return `<div class="sa-table"><table><thead><tr><th>Name</th><th>Role</th><th>Phone</th><th>Salary</th><th>Status</th></tr></thead>
        <tbody>${rows.map((row) => `<tr>
            <td>${saText(row.name)}</td><td>${saText(row.role)}</td><td>${saBlank(row.phone)}</td>
            <td>${saProMoney(row.salary)}</td><td>${saText(row.status)}</td>
        </tr>`).join('')}</tbody></table></div>`;
}

function saProBanners(profile) {
    const shots = []
        .concat(profile.imageUrl ? [['Shop logo', profile.imageUrl]] : [])
        .concat(profile.coverBanner ? [['Cover banner', profile.coverBanner]] : [])
        .concat(profile.bannerImage ? [['Offer banner', profile.bannerImage]] : [])
        .concat(profile.themeLogo ? [['Theme logo', profile.themeLogo]] : [])
        .concat(profile.themeHero ? [['Theme hero', profile.themeHero]] : [])
        .concat((profile.heroBanners || []).map((src, i) => ['Hero ' + (i + 1), src]));
    if (!shots.length) return '<p class="sa-muted">No branding images uploaded.</p>';
    return `<div class="sa-pro-gallery">${shots.map((item) => saProPhoto(item[1], item[0])).join('')}</div>`;
}

function saPaintShopPage(shop, metrics) {
    const profile = shop.profile || {};
    const sub = profile.subscription || {};
    const metric = (value) => (metrics.tracked ? value : 'Not tracked');
    const pack = sub.selectedPackage || shop.package || 'Basic';
    document.getElementById('saView').innerHTML = `
        <div class="sa-pro-top">
            <a class="sa-back" href="/admin#shops">← Back to Shops List</a>
            <div class="sa-pro-actions">
                <button type="button" class="sa-pro-approve" data-pro="Active"${shop.status === 'Active' ? ' disabled' : ''}>Approve</button>
                <button type="button" class="sa-pro-suspend" data-pro="Suspended"${shop.status === 'Suspended' ? ' disabled' : ''}>Suspend</button>
                <button type="button" id="saEditPack">Edit Package</button>
            </div>
        </div>
        <div class="sa-pro-title">
            ${saProLogo(shop, profile)}
            <div>
                <h1>${saText(profile.storeName || shop.name)}</h1>
                <p class="sa-muted">${saText(profile.ownerName || shop.owner)} · ${typeof saStatus === 'function' ? saStatus(shop.status) : saText(shop.status)}</p>
            </div>
        </div>
        <p class="sa-note-line" id="saProNote"></p>
        <div class="sa-pro-grid">
            <section class="sa-card"><h3>Store Details</h3>
                ${saProRow('Store Name', profile.storeName || shop.name)}
                ${saProRow('Shop SKU', profile.shopSku)}
                ${saProRow('Shop Type', profile.shopType)}
                ${saProRow('Business Type', profile.businessType)}
                ${saProTags('Product Types / Categories', profile.productTypes)}
                ${saProCrockery(profile)}
                ${saProRow('Status', shop.status)}
                ${saProRow('Setup', profile.setup)}
                ${saProRow('Admin Approval', profile.approved ? 'Approved' : 'Pending')}
                ${saProRow('Digital Approval', profile.digitalApproved ? 'Approved' : 'Pending')}
                ${saProRow('Record Created', saProWhen(profile.createdAt))}
                ${saProRow('Last Updated', saProWhen(profile.updatedAt))}
                ${saProBlock('Shop Bio / Description', profile.description)}
            </section>
            <section class="sa-card"><h3>Owner &amp; Login Account</h3>
                ${saProRow('Owner Name', profile.ownerName || shop.owner)}
                ${saProRow('CNIC', profile.cnic)}
                ${saProRow('Shopkeeper ID', profile.shopkeeperId || shop.shopkeeperId)}
                ${saProRow('Vendor Status', profile.vendorStatus || shop.status)}
                ${saProRow('Login Email', profile.vendorEmail || profile.email)}
                ${saProRow('Thumb Scan / Biometric', profile.biometric)}
                ${saProRow('Account Created', saProWhen(profile.accountCreated))}
                ${saProRow('Internal Shop ID', shop.shopId)}
            </section>
            <section class="sa-card"><h3>Contact Channels</h3>
                ${saProRow('Phone', profile.phone || shop.phone)}
                <div class="sa-pro-row"><span>WhatsApp</span><strong>${saProWhatsapp(shop, profile)}</strong></div>
                ${saProRow('Email', profile.email || shop.email)}
            </section>
            <section class="sa-card"><h3>Website &amp; Social</h3>
                ${saProLink('Public Store URL', profile.storeUrl, profile.storeUrl)}
                ${saProLink('Website', profile.website, profile.website)}
                ${saProLink('Facebook Page', profile.facebook, profile.facebook)}
                ${saProLink('Instagram', profile.instagram, profile.instagram)}
                ${saProLink('YouTube Channel', profile.youtube, profile.youtube)}
            </section>
            <section class="sa-card sa-pro-map sa-pro-span"><h3>Physical Location</h3>
                ${saProRow('Full Address', profile.address)}
                ${saProRow('Street / Shop Address', profile.shopAddress)}
                ${saProRow('Market', profile.marketName)}
                ${saProRow('Shop Number', profile.shopNumber)}
                ${saProRow('Store Location', profile.location)}
                ${saProRow('Market Position', profile.marketPosition)}
                ${saProRow('Landmark', profile.landmark)}
                ${saProRow('Latitude', profile.latitude)}
                ${saProRow('Longitude', profile.longitude)}
                ${saProMap(profile)}
            </section>
            <section class="sa-card sa-pro-span"><h3>Branding &amp; Media</h3>${saProBanners(profile)}</section>
            <section class="sa-card"><h3>Online Store Theme</h3>
                ${saProRow('Store Theme', profile.storeTheme)}
                ${saProRow('Homepage Banner', profile.bannerEnabled ? 'Enabled' : 'Disabled')}
                ${saProRow('Banner Sub-heading', profile.bannerSub)}
                ${saProRow('Banner Headline', profile.bannerHeadline)}
                ${saProBlock('Banner Description', profile.bannerDescription)}
                ${saProRow('CTA Button Text', profile.bannerCtaText)}
                ${saProLink('CTA Link', profile.bannerCtaLink, profile.bannerCtaLink)}
            </section>
            <section class="sa-card"><h3>Store Policies</h3>
                ${saProHighlights(profile.policyHighlights)}
                ${saProRow('Estimated Delivery Time', profile.policyDeliveryTime)}
                ${saProRow('Delivery Charges', profile.policyDeliveryCharge)}
                ${saProBlock('Delivery Details', profile.policyDeliveryDetail)}
                ${saProBlock('Return &amp; Exchange', profile.policyReturn)}
            </section>
            <section class="sa-card"><h3>Subscription Package</h3>
                ${saProRow('Active Package', saProPackLabel(shop, profile))}
                ${saProRow('Monthly Price', saProMoney(sub.monthlyPrice))}
                ${saProRow('Yearly Price', saProMoney(sub.yearlyPrice))}
                ${saProRow('Payment Method', sub.paymentMethod)}
                ${saProRow('Payment Status', sub.paymentStatus)}
                ${saProRow('TRX Reference', sub.transactionReference)}
                ${saProRow('Product Limit', sub.productLimit)}
                ${saProRow('Order Limit', sub.orderLimit)}
                ${saProRow('Product Limit Override', sub.limitOverrideProducts)}
                ${saProRow('Order Limit Override', sub.limitOverrideOrders)}
                ${saProBlock('Extension Note', sub.extensionNote)}
                ${saProRow('Subscription Plan', sub.subscriptionPlan || pack)}
                ${saProRow('Expiry Status', sub.subscriptionStatus)}
                ${saProRow('Start Date', saProWhen(sub.subscriptionStartDate))}
                ${saProRow('End Date', saProWhen(sub.subscriptionEndDate))}
                ${saProRow('Days Remaining', saExDaysLeft(sub.subscriptionEndDate))}
                <form id="saPackForm" class="sa-pack-form" autocomplete="off" hidden>
                    <label>Package</label>
                    <select id="saPagePack" autocomplete="off">
                        <option value="Basic"${pack === 'Basic' ? ' selected' : ''}>Basic</option>
                        <option value="Business"${pack === 'Business' ? ' selected' : ''}>Business</option>
                        <option value="Premium"${pack === 'Premium' ? ' selected' : ''}>Premium</option>
                    </select>
                    <label>Billing cycle</label>
                    <select id="saPageCycle" autocomplete="off">
                        <option value="monthly"${(sub.billingCycle || 'monthly') === 'monthly' ? ' selected' : ''}>Monthly</option>
                        <option value="yearly"${sub.billingCycle === 'yearly' ? ' selected' : ''}>Yearly</option>
                    </select>
                    <label>Subscription end date</label>
                    <input id="saPageEnd" type="date" autocomplete="off" value="${saExDateInput(sub.subscriptionEndDate)}">
                    <button class="sa-add" type="submit">Save Package</button>
                    <button class="sa-add" type="button" id="saPageExtend">Extend +30 days</button>
                </form>
            </section>
            <section class="sa-card"><h3>Store Performance</h3>
                ${saProRow('Catalog Products', metric(metrics.products))}
                ${saProRow('Low Stock Items', metric(metrics.lowStock))}
                ${saProRow('Online Store Orders', metric(metrics.orders))}
                ${saProRow('POS / Retail Bills', metric(metrics.retailBills))}
                ${saProRow('Wholesale Orders', metric(metrics.wholesaleOrders))}
                ${saProRow('Staff Count', metric(metrics.staff))}
                ${saProRow('Total Sales', metrics.tracked ? saProMoney(metrics.sales) : 'Not tracked')}
            </section>
            <section class="sa-card sa-pro-span"><h3>Staff &amp; Access</h3>
                ${saProTags('Enabled Roles', profile.accessPermissions)}
                ${saProStaff(shop.staff)}
            </section>
        </div>`;
    saBindShopPage(shop);
}

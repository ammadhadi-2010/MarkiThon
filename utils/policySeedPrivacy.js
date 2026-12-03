function join(parts) {
    return parts.filter(Boolean).join('\n\n');
}

const privacy_policy = join([
    'This Privacy Policy explains how MarkiThon collects, uses, and protects personal data when you use our marketplace and shop software. It is written for users in Pakistan and should be read with the Prevention of Electronic Crimes Act, 2016 and any applicable provincial consumer rules.',
    'We collect account details (name, email, phone, shop or delivery address), order records, device and log data needed for security, and support messages you send us. Shopkeepers may also store staff names, supplier contacts, and inventory they enter.',
    'We use this data to operate accounts, process orders, prevent fraud, provide support, improve the Platform, and meet legal or tax record duties. We do not sell personal data. Wholesale, purchase, and cost rates entered by a shopkeeper are treated as confidential business data and are not shown to customers.',
    'Access inside a shop is limited to the shopkeeper and staff roles that shop enables. Platform administrators may access data only as needed to run the service, investigate abuse, or comply with law.',
    'We may share data with payment providers, SMS or email vendors, and hosting partners who process it on our instructions. We may disclose data if Pakistani law, a court, or a competent regulator requires it.',
    'You may request access, correction, or deletion of personal data we hold, subject to invoices, dispute files, and records we must keep. Contact support through the Platform. Shopkeepers remain responsible for personal data they store about their own customers and staff.',
    'We use cookies and similar tools for login, security, and basic analytics. You can control cookies in your browser; some features need them to work.',
    'We apply reasonable technical and organisational measures. No online service is perfectly secure. Report suspected incidents promptly so we can investigate.',
    'If we make a material change to this Policy, we will publish a new version and effective date. Where re-acceptance is required, we will ask you to agree before continued use.'
]);

const shipping_delivery = join([
    'Shipping and delivery on MarkiThon are arranged by the selling shop unless a listing states that MarkiThon fulfils the order. Estimated times shown on a product page are provided by that shop.',
    'You should confirm the delivery area, charges, and cash-on-delivery rules before you place an order. Charges may vary by city, weight, and courier.',
    'Risk in the goods generally passes according to the shop\'s stated terms and applicable sale-of-goods rules in Pakistan. If a courier loses a parcel, the shop should work with the courier; MarkiThon can help with Platform records.',
    'Shopkeepers must not promise delivery they cannot reasonably perform. Failed delivery because of an incomplete address or an unavailable recipient may lead to a return-to-shop and extra charges set out by that shop.',
    'MarkiThon does not hide a shop\'s delivery terms behind a total liability waiver. If a Platform outage we cause blocks an order from being created or updated, we will restore service and consider a fair remedy for that Platform fault.',
    'International shipping, if offered, is the shop\'s responsibility, including customs paperwork the shop agrees to handle.'
]);

const returns_refunds = join([
    'Returns, exchanges, and refunds follow the selling shop\'s published policy and the product page, plus any rights you have under Pakistani consumer law that cannot be excluded.',
    'Ask the shop first through your order. State the reason (wrong item, defect, size, late delivery) and keep photos of the parcel and product where relevant.',
    'Refund method usually matches the original payment. Cash-on-delivery refunds may be paid by bank transfer or shop wallet as the shop states. Processing times depend on the shop and its bank or courier.',
    'Items that are used beyond a fair trial, missing parts, or not returned in sellable condition may be refused under the shop\'s policy, except where a defect or misdescription is proven.',
    'Wholesale orders may follow different return rules set between the shop and the buyer. Those commercial terms stay between the parties. Purchase-cost figures remain private to the shop.',
    'If a shop does not respond within a reasonable time, open a complaint on MarkiThon. We can review Platform records and contact the shop. We do not replace a court or a statutory consumer forum.',
    'Nothing here forces you to give up a mandatory legal remedy.'
]);

module.exports = { privacy_policy, shipping_delivery, returns_refunds };

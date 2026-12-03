function join(parts) {
    return parts.filter(Boolean).join('\n\n');
}

const terms_conditions = join([
    'These Terms & Conditions govern use of the MarkiThon website, mobile experience, seller tools, and related services (the "Platform"). MarkiThon operates as a marketplace and software-as-a-service provider. Independent shopkeepers list and sell their own goods. MarkiThon is not the seller of a shopkeeper\'s inventory unless MarkiThon itself is named as the seller on a listing.',
    'By creating an account, visiting the Platform, placing an order, or listing products, you agree to these Terms, the Privacy Policy, and any audience-specific policy that applies to you. If you do not agree, do not use the Platform.',
    'Shopkeepers remain responsible for the accuracy of listings, stock, lawful sale, invoicing, applicable taxes, and fulfilment they offer. Customers contract with the shop that accepts the order. MarkiThon provides listing, checkout, messaging, and shop-management software.',
    'Displayed retail prices are set by the selling shop. Wholesale, purchase, and cost rates belong to the shopkeeper and stay private. MarkiThon does not publish those rates to customers or competing shops.',
    'You must provide accurate registration details and keep login credentials secure. You are responsible for activity under your account, except where you promptly report unauthorised access that we can reasonably verify.',
    'MarkiThon may suspend or restrict access where required by Pakistani law, a court or regulator, or to address fraud, abuse, or a serious policy breach. We will give notice where it is reasonably practical and lawful to do so.',
    'Nothing in these Terms excludes liability that cannot be limited under the laws of Pakistan, including liability for fraud, death or personal injury caused by negligence, or duties we must perform under applicable statutes. Subject to that, MarkiThon is not automatically liable for a shopkeeper\'s product quality, delayed courier performance outside our control, or content a user posts in breach of these Terms.',
    'These Terms are governed by the laws of the Islamic Republic of Pakistan. Courts in Pakistan have jurisdiction, without limiting your right to use statutory consumer or data-protection remedies.',
    'MarkiThon may update these Terms. Material changes that require re-acceptance will be presented before continued use of affected features. The published version and effective date on this page control.'
]);

const shopkeeper_agreement = join([
    'This Shopkeeper Agreement is between you (the shopkeeper / vendor) and MarkiThon. It covers use of seller tools, inventory, POS, wholesale ledgers, and storefront features.',
    'You confirm that you are authorised to operate the named shop, that product information is truthful, and that you will not list prohibited items. You remain the merchant of record for goods you sell unless a listing clearly states otherwise.',
    'You must keep wholesale, purchase, and supplier cost rates confidential on the Platform. Those figures are for your shop operations and authorised staff only. Do not expose them on the public storefront.',
    'You are responsible for stock accuracy, order handling, packing, courier instructions you choose, and after-sales service you advertise. Delivery promises shown on your shop must be ones you can reasonably meet.',
    'Subscription fees, if any, are billed according to the plan you select. Unpaid invoices may pause premium features after notice. Data you entered remains yours; MarkiThon hosts it to provide the service.',
    'MarkiThon may review listings that appear unlawful or misleading. We may hide or remove content that breaches this Agreement or Pakistani law. We will not use a blanket waiver to avoid our own operational duties.',
    'You grant MarkiThon a limited licence to display your shop name, logos, and product media on the marketplace so customers can find and buy from you. You keep ownership of that content.',
    'Either party may end this Agreement according to account-closure tools or written notice, subject to completing open orders and any statutory record-keeping. Surviving clauses include confidentiality of cost rates, unpaid fees, and dispute terms.',
    'This Agreement is governed by the laws of Pakistan.'
]);

const customer_terms = join([
    'These Customer Terms apply when you browse or buy from shops on MarkiThon. Each paid order is a contract between you and the shop that accepts it, unless MarkiThon is named as the seller.',
    'Please read the shop\'s delivery, return, and product details before you pay. Retail prices shown at checkout are the prices you are asked to pay. Wholesale and purchase rates are not shown to customers.',
    'You must be legally able to enter a contract in Pakistan. If you buy for someone else, you confirm you are authorised to do so.',
    'Pay using a method the checkout offers. Cash on delivery, if offered by the shop, remains subject to the shop\'s and courier\'s checks. Failed or reversed payments may cancel an order.',
    'If goods are not as described, damaged, or missing, contact the selling shop first using the order tools. If the shop does not resolve the issue, use MarkiThon complaints tools. Statutory consumer rights remain available.',
    'Do not misuse reviews, place fraudulent orders, or harass shop staff. We may limit accounts used for abuse after a fair review.',
    'MarkiThon hosts the checkout experience but does not replace the shop\'s duty to supply conforming goods. We remain responsible for our own platform errors that we cause and that the law does not allow us to ignore.',
    'These Customer Terms follow the laws of Pakistan.'
]);

module.exports = { terms_conditions, shopkeeper_agreement, customer_terms };

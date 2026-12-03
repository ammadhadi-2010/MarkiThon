function join(parts) {
    return parts.filter(Boolean).join('\n\n');
}

const prohibited_products = join([
    'Shopkeepers must not list or sell items that are illegal in Pakistan or that MarkiThon reasonably bans to protect users and the Platform.',
    'Prohibited examples include illegal drugs and drug paraphernalia; weapons and explosives; stolen or smuggled goods; counterfeit branded products; wildlife protected by law; and goods that infringe another person\'s intellectual property.',
    'Adult content involving minors is strictly forbidden. Non-consensual intimate imagery, hate propaganda, and listings that promote violence are forbidden.',
    'Tobacco, nicotine, and similar products may be listed only where Pakistani law allows and only with age checks the shop can perform. Alcohol and other restricted items follow the law of the place of sale and delivery.',
    'Hazardous chemicals, unregistered medicines, and medical claims that Pakistani regulators do not allow must not be listed.',
    'MarkiThon may remove listings, pause a shop, or report conduct to authorities where we have a legal duty. We will not rely on an unlawful blanket disclaimer to ignore that duty.',
    'If you are unsure whether a category is allowed, contact support before you list it.'
]);

const acceptable_use = join([
    'This Acceptable Use Policy applies to every visitor, customer, shopkeeper, and staff user.',
    'Do not attempt to break into accounts, scrape the Platform in a way that harms service, overload servers, or bypass security or rate limits.',
    'Do not post malware, spam, or deceptive listings. Do not harvest personal data of other users. Do not impersonate MarkiThon, a shop, or a customer.',
    'Shop tools must not be used to launder money, evade tax, or hide the true seller. Keep business records that Pakistani law requires.',
    'Respect other users. Harassment, threats, and discriminatory abuse are not allowed.',
    'Wholesale and purchase rates visible inside a shop must stay inside that shop. Do not copy another shop\'s confidential cost data.',
    'We may throttle, suspend, or terminate accounts that breach this Policy, after a review that fits the seriousness of the conduct. Repeat or illegal abuse may be reported to law enforcement.',
    'If you believe a listing or account breaks this Policy, use in-product reporting or support.'
]);

const complaints_disputes = join([
    'MarkiThon provides a complaints path so shopkeepers and customers can raise issues about orders, listings, accounts, and Platform faults.',
    'Step 1: Contact the other party through the order or shop tools and keep a written record. Step 2: If that fails, open a complaint in MarkiThon Support with the order number, dates, and evidence. Step 3: We review Platform logs and ask both sides for a response.',
    'We aim to acknowledge complaints within a reasonable working-day window and to give a written outcome. Complex courier or bank cases may take longer. We will not decide facts we cannot see.',
    'Outcomes may include asking a shop to refund or replace, hiding a listing, or noting that the dispute must go to a court, arbitrator, or statutory consumer forum. MarkiThon is not a court.',
    'Nothing in this Policy stops you from approaching a consumer court, the Federal Investigation Agency where PECA applies, tax authorities, or any other competent Pakistani forum.',
    'Shopkeepers must not retaliate against a customer for a good-faith complaint. False or abusive complaints may lead to account limits.',
    'Confidential business data, including wholesale and purchase rates, will not be published in a public complaint summary.',
    'This process is governed by the laws of Pakistan. The version and effective date on this page apply to complaints opened after that date.'
]);

module.exports = { prohibited_products, acceptable_use, complaints_disputes };

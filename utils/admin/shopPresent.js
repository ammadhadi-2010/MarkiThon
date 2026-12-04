const { crockeryProfileBlock } = require('../crockeryCatalog');
const { realPhone, assignedPackage, shopAccountKind, shopOpsOpen } = require('../shopDisplay');

function shopSlug(name) {
    return String(name || 'Ammad Hadi Stor').toLowerCase().replace(/[^a-z0-9]+/g, '') || 'ammadhadistor';
}

function mapLink(profile, digital) {
    const lat = profile.latitude || (digital && digital.latitude);
    const lng = profile.longitude || (digital && digital.longitude);
    if (lat && lng) return 'https://www.google.com/maps?q=' + lat + ',' + lng;
    const query = [profile.shopAddress, profile.marketName, profile.storeLocation || (digital && digital.storeLocation)]
        .filter(Boolean).join(', ');
    return query ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(query) : '';
}

function listOf(value) {
    if (Array.isArray(value)) return value.filter(Boolean);
    return [];
}

function staffRows(staff) {
    return (staff || []).map((row) => ({
        name: row.fullName,
        phone: row.phone || '',
        role: row.role || '',
        salary: Number(row.salary) || 0,
        status: row.status || 'Active'
    }));
}

function presentShop(parts) {
    const { profile, digital, subscription, vendor, staff, shopId } = parts;
    if (!profile && !vendor) return null;
    const approved = Boolean(digital && digital.isApproved);
    const packInfo = assignedPackage(subscription, vendor, profile);
    const pack = packInfo.package;
    const cycle = (subscription && subscription.billingCycle) || 'monthly';
    const phone = realPhone((profile && profile.phoneNumber) || (vendor && vendor.phone));
    const kind = shopAccountKind(vendor, profile);
    const address = profile
        ? [profile.shopNumber, profile.marketName, profile.shopAddress].filter(Boolean).join(', ')
        : (vendor && vendor.address) || '';
    let status = 'Pending';
    if (vendor && vendor.status === 'Suspended') status = 'Suspended';
    else if (vendor && vendor.status === 'Active') status = 'Active';
    const name = (profile && profile.shopName) || (vendor && vendor.shopName) || 'Shop';
    const lat = (profile && profile.latitude) || (digital && digital.latitude) || null;
    const lng = (profile && profile.longitude) || (digital && digital.longitude) || null;
    const heroes = listOf(digital && digital.heroBanners);
    const themeAssets = (digital && digital.themeAssets) || {};
    return {
        id: vendor ? vendor.id : 'live-shop',
        shopId: shopId || (profile && profile.ShopId) || (vendor && vendor.shopId) || 0,
        name,
        owner: (profile && profile.ownerName) || (vendor && vendor.ownerName) || '',
        phone,
        package: pack,
        months: packInfo.months,
        status,
        accountKind: kind,
        isSetupCompleted: Boolean(profile && profile.isSetupCompleted),
        opsUnlocked: shopOpsOpen(vendor, profile),
        email: (profile && profile.emailAddress) || (vendor && vendor.email) || '',
        shopkeeperId: (vendor && vendor.shopkeeperId) || '',
        imageUrl: (profile && profile.imageUrl) || (vendor && vendor.imageUrl) || '',
        locked: true,
        staff: staffRows(staff),
        profile: {
            storeName: name,
            ownerName: (profile && profile.ownerName) || (vendor && vendor.ownerName) || '',
            cnic: (profile && profile.ownerCnic) || '',
            shopSku: (profile && profile.shopSku) || '',
            phone,
            whatsapp: realPhone((profile && profile.whatsappNumber) || (digital && digital.whatsappNumber) || phone),
            email: (profile && profile.emailAddress) || (vendor && vendor.email) || '',
            address: address || (vendor && vendor.address) || '',
            shopAddress: (profile && profile.shopAddress) || '',
            marketName: (profile && profile.marketName) || '',
            shopNumber: (profile && profile.shopNumber) || '',
            location: (profile && profile.storeLocation) || (digital && digital.storeLocation) || '',
            landmark: (profile && profile.landmarkNote) || (digital && digital.landmarkNote) || '',
            marketPosition: (profile && profile.marketPosition) || (digital && digital.marketPosition) || '',
            map: mapLink(profile || {}, digital),
            shopType: (profile && profile.shopType) || '',
            businessType: (profile && profile.businessType) || '',
            productTypes: listOf(profile && profile.productTypes),
            crockery: crockeryProfileBlock(listOf(profile && profile.productTypes)),
            latitude: lat,
            longitude: lng,
            website: (profile && profile.websiteUrl) || (digital && digital.websiteUrl) || '',
            facebook: (profile && profile.facebookPage) || (digital && digital.facebookPage) || '',
            instagram: (profile && profile.instagramHandle) || (digital && digital.instagramHandle) || '',
            youtube: (profile && profile.youtubeChannel) || (digital && digital.youtubeChannel) || '',
            storeUrl: '/' + shopSlug(name),
            imageUrl: (profile && profile.imageUrl) || (vendor && vendor.imageUrl) || '',
            coverBanner: (digital && (digital.coverBanner || heroes[0])) || '',
            heroBanners: heroes,
            description: (digital && digital.shopDescription) || '',
            setup: (profile && profile.isSetupCompleted) || (digital && digital.isSetupCompleted) ? 'Completed' : 'Incomplete',
            approved: approved || (vendor && vendor.status === 'Active'),
            shopkeeperId: (vendor && vendor.shopkeeperId) || '',
            vendorStatus: (vendor && vendor.status) || '',
            vendorEmail: (vendor && vendor.email) || '',
            biometric: vendor && vendor.biometricEnabled ? 'Enabled' : 'Off',
            accessPermissions: listOf(profile && profile.accessPermissions),
            createdAt: (profile && profile.createdAt) || (vendor && vendor.createdAt) || '',
            accountCreated: (vendor && vendor.createdAt) || '',
            updatedAt: (profile && profile.updatedAt) || (vendor && vendor.updatedAt) || '',
            policyHighlights: (profile && profile.policyHighlights) || '',
            policyDeliveryTime: (profile && profile.policyDeliveryTime) || '',
            policyDeliveryCharge: (profile && profile.policyDeliveryCharge) || '',
            policyDeliveryDetail: (profile && profile.policyDeliveryDetail) || '',
            policyReturn: (profile && profile.policyReturn) || '',
            storeTheme: (digital && digital.storeThemeId) || '',
            bannerEnabled: Boolean(digital && digital.bannerEnabled),
            bannerImage: (digital && digital.bannerImage) || '',
            bannerSub: (digital && digital.bannerSub) || '',
            bannerHeadline: (digital && digital.bannerHeadline) || '',
            bannerDescription: (digital && digital.bannerDescription) || '',
            bannerCtaText: (digital && digital.bannerCtaText) || '',
            bannerCtaLink: (digital && digital.bannerCtaLink) || '',
            themeLogo: themeAssets.logo || '',
            themeHero: themeAssets.hero || '',
            digitalApproved: approved,
            subscription: subscription ? {
                selectedPackage: pack,
                billingCycle: cycle,
                monthlyPrice: subscription.monthlyPrice,
                yearlyPrice: subscription.yearlyPrice,
                productLimit: subscription.productLimit,
                orderLimit: subscription.orderLimit,
                limitOverrideProducts: subscription.limitOverrideProducts,
                limitOverrideOrders: subscription.limitOverrideOrders,
                paymentMethod: subscription.paymentMethod,
                paymentStatus: subscription.paymentStatus,
                transactionReference: subscription.transactionReference,
                extensionNote: subscription.extensionNote || '',
                subscriptionPlan: subscription.subscriptionPlan || pack,
                subscriptionStartDate: subscription.subscriptionStartDate || '',
                subscriptionEndDate: subscription.subscriptionEndDate || '',
                subscriptionStatus: subscription.subscriptionStatus || 'active'
            } : null
        }
    };
}

module.exports = { presentShop, shopSlug, mapLink };

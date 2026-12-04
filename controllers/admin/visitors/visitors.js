const { visitorSnapshot } = require('../../../utils/admin/visitorStats');

exports.overview = async (req, res) => {
    try {
        const visitors = await visitorSnapshot();
        return res.status(200).json({ visitors });
    } catch (error) {
        console.error('[visitors]', error.message);
        return res.status(200).json({
            visitors: {
                customers: 0,
                shopkeepers: 0,
                customerLogins: 0,
                shopkeeperLogins: 0,
                totalLogins: 0,
                recentCustomers: 0,
                recentShopkeepers: 0,
                recentVisitors: 0,
                loginsWeek: 0,
                loginsMonth: 0,
                referredCustomers: 0,
                referrers: [],
                loggedInVisitors: 0,
                people: []
            }
        });
    }
};

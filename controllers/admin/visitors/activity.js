const { activityForVisitor } = require('../../../utils/admin/visitorActivity');

exports.activity = async (req, res) => {
    try {
        const pack = await activityForVisitor(req.params.id);
        if (pack.missing) return res.status(404).json({ message: 'Visitor not found.' });
        return res.status(200).json(pack);
    } catch (error) {
        return res.status(500).json({ message: 'Could not load visitor activity.' });
    }
};

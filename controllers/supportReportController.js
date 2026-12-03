const { createReport } = require('../utils/admin/tickets');

exports.report = async (req, res) => {
    try {
        const row = await createReport(req.body || {});
        if (!row) {
            return res.status(400).json({ message: 'Enter your name, subject, and message.' });
        }
        return res.status(201).json({ message: 'Report sent to admin.', ticket: row });
    } catch (error) {
        return res.status(500).json({ message: 'Could not send report.' });
    }
};

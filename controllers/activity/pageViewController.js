const { actorFromAuth } = require('../../utils/pageViewActor');
const { startPageView, pingPageView } = require('../../utils/pageViewWrite');

function pack(row) {
    if (!row) return null;
    const json = row.toJSON ? row.toJSON() : row;
    return { id: json.id, seconds: Number(json.seconds) || 0 };
}

exports.startView = async (req, res) => {
    try {
        const actor = await actorFromAuth(req.auth);
        if (!actor) return res.status(401).json({ message: 'Sign in to continue.' });
        const row = await startPageView(actor, req.body || {});
        if (!row) return res.status(400).json({ message: 'This page is not tracked.' });
        return res.status(201).json({ view: pack(row) });
    } catch (error) {
        return res.status(500).json({ message: 'Could not record the page view.' });
    }
};

exports.pingView = async (req, res) => {
    try {
        const actor = await actorFromAuth(req.auth);
        if (!actor) return res.status(401).json({ message: 'Sign in to continue.' });
        const row = await pingPageView(actor, req.body && req.body.id, req.body && req.body.seconds);
        if (!row) return res.status(404).json({ message: 'View was not found.' });
        return res.status(200).json({ view: pack(row) });
    } catch (error) {
        return res.status(500).json({ message: 'Could not update the page view.' });
    }
};

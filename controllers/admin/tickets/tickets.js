const {
    listTickets,
    findTicket,
    createReport,
    updateTicket,
    bulkTickets,
    ticketCounts
} = require('../../../utils/admin/tickets');

function csvCell(value) {
    return '"' + String(value == null ? '' : value).replace(/"/g, '""') + '"';
}

exports.tickets = async (req, res) => {
    try {
        const tickets = await listTickets(req.query || {});
        return res.status(200).json({ tickets, counts: ticketCounts(tickets) });
    } catch (error) {
        return res.status(500).json({ message: 'Could not load tickets.' });
    }
};

exports.ticketsExport = async (req, res) => {
    try {
        const tickets = await listTickets(req.query || {});
        const lines = ['Ticket,Type,Subject,From,Priority,Status,Assignee,Date'];
        tickets.forEach((row) => {
            lines.push([
                row.number, row.type, row.subject, row.from,
                row.priority, row.status, row.assignee, row.createdAt
            ].map(csvCell).join(','));
        });
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', 'attachment; filename="tickets.csv"');
        return res.status(200).send(lines.join('\n'));
    } catch (error) {
        return res.status(500).json({ message: 'Could not export tickets.' });
    }
};

exports.ticketOne = async (req, res) => {
    try {
        const row = await findTicket(req.params.id);
        if (!row) return res.status(404).json({ message: 'Ticket not found.' });
        return res.status(200).json({ ticket: row });
    } catch (error) {
        return res.status(500).json({ message: 'Could not load ticket.' });
    }
};

exports.createTicket = async (req, res) => {
    try {
        const row = await createReport(req.body || {});
        if (!row) return res.status(400).json({ message: 'Enter the name, subject, and message.' });
        return res.status(201).json({ message: 'Ticket added.', ticket: row });
    } catch (error) {
        return res.status(500).json({ message: 'Could not add ticket.' });
    }
};

exports.updateTicket = async (req, res) => {
    try {
        const row = await updateTicket(req.params.id, req.body || {});
        if (row && row.missing) return res.status(404).json({ message: 'Ticket not found.' });
        if (!row) return res.status(400).json({ message: 'Choose a valid status.' });
        return res.status(200).json({ message: 'Ticket updated.', ticket: row });
    } catch (error) {
        return res.status(500).json({ message: 'Could not update ticket.' });
    }
};

exports.bulkTickets = async (req, res) => {
    try {
        const rows = await bulkTickets(req.body || {});
        if (!rows) return res.status(400).json({ message: 'Choose tickets and an action.' });
        return res.status(200).json({ message: 'Tickets updated.', tickets: rows });
    } catch (error) {
        return res.status(500).json({ message: 'Could not update tickets.' });
    }
};

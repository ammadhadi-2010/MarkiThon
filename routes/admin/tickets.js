const express = require('express');
const { requireRole } = require('../../middleware/authGuard');
const {
    tickets,
    ticketOne,
    createTicket,
    updateTicket,
    bulkTickets,
    ticketsExport
} = require('../../controllers/admin/tickets/tickets');

const router = express.Router();
const adminOnly = requireRole('admin');

router.get('/support/tickets', adminOnly, tickets);
router.get('/support/tickets/export', adminOnly, ticketsExport);
router.post('/support/tickets/bulk', adminOnly, bulkTickets);
router.post('/support/tickets', adminOnly, createTicket);
router.get('/support/tickets/:id', adminOnly, ticketOne);
router.post('/support/tickets/:id', adminOnly, updateTicket);

module.exports = router;

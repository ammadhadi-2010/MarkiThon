const express = require('express');
const { requireRole } = require('../../middleware/authGuard');
const {
    listRecipients,
    listGroups,
    createGroup,
    updateGroupMembers
} = require('../../controllers/admin/broadcast/groups');
const { sendBroadcast, listLogs } = require('../../controllers/admin/broadcast/send');

const router = express.Router();
const adminOnly = requireRole('admin');

router.get('/recipients', adminOnly, listRecipients);
router.get('/groups', adminOnly, listGroups);
router.post('/groups', adminOnly, createGroup);
router.post('/groups/:id/members', adminOnly, updateGroupMembers);
router.post('/send', adminOnly, sendBroadcast);
router.get('/logs', adminOnly, listLogs);

module.exports = router;

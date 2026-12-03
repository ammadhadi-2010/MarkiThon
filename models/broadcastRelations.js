const BroadcastGroup = require('./BroadcastGroup');
const BroadcastGroupMember = require('./BroadcastGroupMember');
const BroadcastLog = require('./BroadcastLog');

BroadcastGroup.hasMany(BroadcastGroupMember, {
    foreignKey: 'groupId',
    as: 'members',
    onDelete: 'CASCADE'
});
BroadcastGroupMember.belongsTo(BroadcastGroup, { foreignKey: 'groupId', as: 'group' });
BroadcastGroup.hasMany(BroadcastLog, { foreignKey: 'groupId', as: 'logs' });
BroadcastLog.belongsTo(BroadcastGroup, { foreignKey: 'groupId', as: 'group' });

module.exports = { BroadcastGroup, BroadcastGroupMember, BroadcastLog };

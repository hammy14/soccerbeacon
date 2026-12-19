// One-off: populate player rosters by syncing team squads from football-data.org.
const { syncAllSquads } = require('./services/syncPlayers');
syncAllSquads(['PL', 'PD', 'SA', 'BL1', 'FL1', 'DED', 'PPL', 'ELC'])
  .then((r) => { console.log('SYNCPLAYERS_DONE', JSON.stringify(r)); process.exit(0); })
  .catch((e) => { console.error('SYNCPLAYERS_ERR', e.message); process.exit(1); });

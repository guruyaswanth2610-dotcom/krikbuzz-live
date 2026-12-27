import http from 'node:http';
import { createApp } from './app';
import { config } from './config';
import { Database } from './db';
import { MatchHub } from './hub';
import { MatchSimulator } from './simulator';

const db = new Database(config.dbPath);
const hub = new MatchHub(db);
const simulator = new MatchSimulator(db, hub);
const app = createApp(db, hub, simulator);
const server = http.createServer(app);

hub.attach(server);

server.listen(config.port, () => {
  console.log(`
  🏏 Krikbuzz Live server running
     HTTP:      http://localhost:${config.port}
     WebSocket: ws://localhost:${config.port}/ws?matchId=demo&since=0
     Health:    http://localhost:${config.port}/api/health
     DB:        ${config.dbPath}
     AI:        ${config.llmProvider}
     Redis:     ${config.redisUrl ? config.redisUrl : 'disabled (single-instance)'}
     Admin:     ${config.adminEmail}
  `);

  // Kick off all always-live matches (4 concurrent simulated matches!)
  if (config.demoEnabled) {
    const liveMatches = db.listMatches().filter((m) => m.isDemo);
    for (const lm of liveMatches) {
      if (db.getLastSeq(lm.id) === 0) {
        simulator.bowlNextBall(lm.id, lm.id === 'live-ind-aus' ? '6' : '4');
      }
    }
    simulator.startDemoLoop();
    console.log(
      `[simulator] ${liveMatches.length} live matches active — 1 ball every ${Math.min(
        3000,
        Math.max(500, config.demoBallIntervalMs),
      )}ms (${config.demoOvers} overs/innings, looping forever)`,
    );
  }
});

function shutdown() {
  console.log('\nShutting down Krikbuzz Live...');
  simulator.stop();
  hub.close();
  server.close(() => {
    db.close();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

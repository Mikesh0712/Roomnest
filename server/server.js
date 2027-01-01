import dotenv from 'dotenv';
dotenv.config();

import os from 'os';
import mongoose from 'mongoose';
import app from './src/app.js';
import { connectDB } from './src/config/db.js';

const PORT = process.env.PORT || 5000;
const HOST = process.env.HOST || '0.0.0.0';

function getLanIPs() {
  const nets = os.networkInterfaces();
  const ips = [];
  for (const [name, ifaceList] of Object.entries(nets)) {
    for (const iface of ifaceList || []) {
      if (iface.family === 'IPv4' && !iface.internal) {
        ips.push({ name, address: iface.address });
      }
    }
  }
  return ips;
}

// Start HTTP server immediately (essential for fast startup & offline Intranet demos)
const server = app.listen(PORT, HOST, () => {
  const lanIPs = getLanIPs();
  console.log(`====================================================`);
  console.log(`🚀 RoomNest Hyperlocal API running on port ${PORT} (${HOST})`);
  console.log(`💻 Localhost : http://localhost:${PORT}/api`);
  for (const ip of lanIPs) {
    console.log(`🌐 Intranet  : http://${ip.address}:${PORT}/api  (${ip.name})`);
  }
  console.log(`📖 Swagger   : http://localhost:${PORT}/api/docs`);
  if (process.env.ALLOW_INTRANET === 'true') {
    console.log(`🔓 Intranet Mode: ENABLED (LAN CORS + Live Client-IP Audit Log)`);
  }
  console.log(`====================================================`);
});

// Connect to Database
connectDB().catch((err) => {
  console.error('[Server Startup Error]:', err);
});

// Graceful Shutdown for High Availability (Zero dropped requests on deploy/restart)
const gracefulShutdown = async (signal) => {
  console.log(`\n[${signal}] Closing HTTP server and MongoDB pool gracefully...`);
  server.close(async () => {
    try {
      await mongoose.connection.close();
      console.log('[Shutdown] MongoDB pool closed cleanly.');
      process.exit(0);
    } catch {
      process.exit(1);
    }
  });
  setTimeout(() => process.exit(1), 8000).unref();
};

process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

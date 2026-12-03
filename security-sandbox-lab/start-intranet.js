/**
 * ============================================================================
 * 🏢 ROOMNEST INTRANET DEMO LAUNCHER (WEBSITE + API + TEACHER ATTACK DASHBOARD)
 * ============================================================================
 * Starts all 3 services bound to 0.0.0.0 (Ethernet/LAN accessible):
 *   1. RoomNest Backend API Server on 0.0.0.0:5000 (with ALLOW_INTRANET=true)
 *   2. RoomNest React Frontend Website on 0.0.0.0:5173 (Vite --host 0.0.0.0)
 *   3. Intranet Attack Sandbox Dashboard on 0.0.0.0:4000 (serves local-ui.html)
 *
 * Usage:
 *   npm --prefix server run intranet
 *   (or) node security-sandbox-lab/start-intranet.js
 * ============================================================================
 */

import http from 'http';
import fs from 'fs';
import path from 'path';
import os from 'os';
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const SERVER_DIR = path.join(ROOT_DIR, 'server');
const CLIENT_DIR = path.join(ROOT_DIR, 'client');
const VITE_BIN = path.join(CLIENT_DIR, 'node_modules', 'vite', 'bin', 'vite.js');

const API_PORT = process.env.PORT || 5000;
const LAB_PORT = process.env.LAB_PORT || 4000;
const WEB_PORT = process.env.WEB_PORT || 5173;

function getLanAddresses() {
  const nets = os.networkInterfaces();
  const list = [];
  for (const [name, addrs] of Object.entries(nets)) {
    for (const addr of addrs || []) {
      if (addr.family === 'IPv4' && !addr.internal) {
        list.push({ name, address: addr.address });
      }
    }
  }
  return list;
}

const lanIPs = getLanAddresses();
const primaryIP =
  lanIPs.find((i) => /ethernet/i.test(i.name))?.address ||
  lanIPs[0]?.address ||
  '127.0.0.1';

// 1. Start lightweight static server for security-sandbox-lab (strictly isolated from prod!)
const labServer = http.createServer((req, res) => {
  const cleanUrl = (req.url || '/').split('?')[0];

  let filePath = null;
  let contentType = 'text/html; charset=utf-8';

  if (cleanUrl === '/' || cleanUrl === '/local-ui.html' || cleanUrl === '/index.html') {
    filePath = path.join(__dirname, 'local-ui.html');
  } else if (cleanUrl === '/guide' || cleanUrl === '/ATTACK_EXPLANATIONS_FOR_TEACHER.txt') {
    filePath = path.join(ROOT_DIR, 'cybersecurity-docs', 'ATTACK_EXPLANATIONS_FOR_TEACHER.txt');
    contentType = 'text/plain; charset=utf-8';
  } else if (cleanUrl === '/README.md' || cleanUrl === '/SANDBOX_AND_INTRANET_LAB_GUIDE.md') {
    filePath = path.join(ROOT_DIR, 'cybersecurity-docs', 'SANDBOX_AND_INTRANET_LAB_GUIDE.md');
    contentType = 'text/plain; charset=utf-8';
  } else {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('404 Not Found inside Intranet Security Lab');
    return;
  }

  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(500, { 'Content-Type': 'text/plain' });
      res.end('Error reading lab file: ' + err.message);
      return;
    }
    res.writeHead(200, { 'Content-Type': contentType });
    res.end(content);
  });
});

labServer.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.log(`\n⚠️  Port ${LAB_PORT} is already in use. Stop the previous server (Ctrl+C) before starting again.\n`);
  } else {
    console.error('[Lab Server Error]:', err);
  }
});

labServer.listen(LAB_PORT, '0.0.0.0', () => {
  console.log('\n========================================================================');
  console.log('  🏢 ROOMNEST INTRANET CYBERSECURITY LAB — READY FOR TEACHER DEMO');
  console.log('========================================================================');
  console.log(`  📌 YOUR PC ETHERNET/LAN IP : ${primaryIP}`);
  if (lanIPs.length > 1) {
    lanIPs.forEach((ip) => console.log(`     • Interface [${ip.name}]: ${ip.address}`));
  }
  console.log('');
  console.log('  👉 GIVE THESE URLs TO YOUR TEACHER (Open in Chrome/Edge on Teacher PC):');
  console.log(`     🌐 RoomNest Website     : http://${primaryIP}:${WEB_PORT}`);
  console.log(`     🛡️  Attack Dashboard UI  : http://${primaryIP}:${LAB_PORT}`);
  console.log(`     📖 Viva Guide (Text)    : http://${primaryIP}:${LAB_PORT}/guide`);
  console.log(`     🚀 Backend API          : http://${primaryIP}:${API_PORT}/api`);
  console.log('');
  console.log('  👉 IF TEACHER GETS "TOOK TOO LONG TO RESPOND" (TIME OUT):');
  console.log('     Run in Admin PowerShell on YOUR PC to open Firewall ports:');
  console.log(`     New-NetFirewallRule -DisplayName "RoomNest Intranet" -Direction Inbound -Protocol TCP -LocalPort ${API_PORT},${LAB_PORT},${WEB_PORT} -Action Allow`);
  console.log('========================================================================\n');
});

// 2. Spawn RoomNest Backend Server with ALLOW_INTRANET=true
const backendProc = spawn('node', ['server.js'], {
  cwd: SERVER_DIR,
  stdio: 'inherit',
  env: {
    ...process.env,
    PORT: String(API_PORT),
    HOST: '0.0.0.0',
    ALLOW_INTRANET: 'true'
  }
});

// 3. Spawn Vite React Frontend bound to 0.0.0.0 so Teacher PC can open :5173
const clientProc = spawn('node', [VITE_BIN, '--host', '0.0.0.0', '--port', String(WEB_PORT)], {
  cwd: CLIENT_DIR,
  stdio: 'inherit',
  env: process.env
});

backendProc.on('exit', (code) => {
  console.log(`\n[Intranet Launcher] Backend server exited with code ${code}`);
});

clientProc.on('exit', (code) => {
  console.log(`\n[Intranet Launcher] Frontend Vite server exited with code ${code}`);
});

const shutdown = () => {
  console.log('\n[Intranet Launcher] Shutting down Intranet Website, Lab & Backend Server...');
  labServer.close();
  try { backendProc.kill('SIGINT'); } catch {}
  try { clientProc.kill('SIGINT'); } catch {}
  process.exit(0);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

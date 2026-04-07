#!/usr/bin/env node
/**
 * Kami Workstation Deploy Script via SFTP
 * Usage: node scripts/deploy-sftp.js
 */

import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { Client } from 'ssh2';
import http from 'http';
import os from 'os';

const CONFIG = {
  SERVER: '42.193.251.111',
  PORT: 22,
  USERNAME: 'root',
  PASSWORD: '', // Will prompt if empty
  REMOTE_WEB_PATH: '/www/wwwroot/kami-web',
  REMOTE_API_PATH: '/www/wwwroot/kami-api',
  API_HEALTH: 'http://42.193.251.111/api/health'
};

function log(message, type = 'info') {
  const colors = {
    info: '\x1b[36m',
    success: '\x1b[32m',
    error: '\x1b[31m',
    warning: '\x1b[33m',
    reset: '\x1b[0m'
  };
  console.log(`${colors[type]}${message}${colors.reset}`);
}

function exec(command) {
  try {
    execSync(command, { stdio: 'inherit' });
    return true;
  } catch (error) {
    return false;
  }
}

async function uploadFile(sftp, localPath, remotePath) {
  return new Promise((resolve, reject) => {
    sftp.fastPut(localPath, remotePath, (err) => {
      if (err) reject(err);
      else resolve();
    });
  });
}

async function execRemote(conn, command) {
  return new Promise((resolve, reject) => {
    conn.exec(command, (err, stream) => {
      if (err) {
        reject(err);
        return;
      }
      let data = '';
      stream.on('data', (chunk) => data += chunk);
      stream.on('close', () => resolve(data));
    });
  });
}

function makeRequest(url, timeout = 10000) {
  return new Promise((resolve) => {
    const req = http.get(url, { timeout }, (res) => {
      resolve({ statusCode: res.statusCode });
    });
    req.on('error', () => resolve({ statusCode: 0 }));
    req.on('timeout', () => {
      req.destroy();
      resolve({ statusCode: 0 });
    });
  });
}

async function main() {
  log('===== Kami Workstation Deploy (SFTP) =====', 'info');
  console.log('');

  // Step 1: Build
  log('[1/4] Building frontend...', 'warning');
  if (!exec('npm run build')) {
    log('[X] Build failed', 'error');
    process.exit(1);
  }
  log('[OK] Build success', 'success');
  console.log('');

  // Step 2: Create tar.gz
  log('[2/4] Creating deployment package...', 'warning');
  const tarFile = 'deploy.tar.gz';
  
  if (fs.existsSync(tarFile)) {
    fs.unlinkSync(tarFile);
  }

  // Create tar.gz with dist and server
  if (!exec('tar -czf deploy.tar.gz dist server')) {
    log('[X] Package failed', 'error');
    process.exit(1);
  }

  const fileSizeMB = (fs.statSync(tarFile).size / 1024 / 1024).toFixed(2);
  log(`[OK] Package created: ${tarFile} (${fileSizeMB} MB)`, 'success');
  console.log('');

  // Step 3: Upload and deploy
  log('[3/4] Uploading and deploying...', 'warning');
  log(`Connecting to ${CONFIG.SERVER}:${CONFIG.PORT}...`, 'info');

  const conn = new Client();
  
  conn.on('ready', async () => {
    log('[OK] SSH connected', 'success');
    
    try {
      const sftp = await new Promise((resolve, reject) => {
        conn.sftp((err, sftp) => {
          if (err) reject(err);
          else resolve(sftp);
        });
      });

      // Upload to /tmp
      const remoteTarPath = `/tmp/${tarFile}`;
      log('Uploading package...', 'info');
      await uploadFile(sftp, tarFile, remoteTarPath);
      log('[OK] Upload success', 'success');

      // Execute deployment commands
      log('Deploying on server...', 'info');
      
      const deployCmd = `
        cd /tmp &&
        tar -xzf ${tarFile} &&
        rm -rf ${CONFIG.REMOTE_WEB_PATH}/* &&
        cp -r dist/* ${CONFIG.REMOTE_WEB_PATH}/ &&
        [ -f ${CONFIG.REMOTE_API_PATH}/.env ] && cp ${CONFIG.REMOTE_API_PATH}/.env /tmp/env-backup || true &&
        rsync -avz --delete --exclude='node_modules' --exclude='.env' --exclude='*.log' server/ ${CONFIG.REMOTE_API_PATH}/ &&
        [ -f /tmp/env-backup ] && cp /tmp/env-backup ${CONFIG.REMOTE_API_PATH}/.env || true &&
        cd ${CONFIG.REMOTE_API_PATH} && npm install &&
        npx tsx src/migrate-accounts.ts &&
        npx tsx src/migrate-finance.ts &&
        (pm2 restart kami-api 2>/dev/null || pm2 start src/index.ts --name kami-api 2>/dev/null || (pkill -f "node src/index.ts" 2>/dev/null; nohup npx tsx src/index.ts > app.log 2>&1 &)) &&
        rm -rf /tmp/dist /tmp/server /tmp/${tarFile} /tmp/env-backup 2>/dev/null || true &&
        echo "Deploy completed"
      `;

      const result = await execRemote(conn, deployCmd);
      log('[OK] Deploy commands executed', 'success');
      if (result) log(result, 'info');

      // Cleanup local file
      fs.unlinkSync(tarFile);
      
      conn.end();

      // Step 4: Health check
      console.log('');
      log('[4/4] Checking deployment status...', 'warning');
      await new Promise(resolve => setTimeout(resolve, 5000));

      const health = await makeRequest(CONFIG.API_HEALTH);
      
      if (health.statusCode === 200) {
        log('[OK] Deploy success! Service is running', 'success');
        console.log('');
        log('===== Deploy Complete =====', 'info');
        log(`Frontend: http://${CONFIG.SERVER}`, 'info');
        log(`API: http://${CONFIG.SERVER}/api`, 'info');
        console.log('');
      } else {
        log(`[!] Health check failed (HTTP ${health.statusCode})`, 'warning');
        log(`Check manually: ${CONFIG.API_HEALTH}`, 'info');
      }
    } catch (error) {
      log(`[X] Deploy error: ${error.message}`, 'error');
      conn.end();
      process.exit(1);
    }
  });

  conn.on('error', (err) => {
    log(`[X] SSH error: ${err.message}`, 'error');
    process.exit(1);
  });

  // Connect with SSH key
  const privateKeyPath = path.join(os.homedir(), '.ssh', 'id_rsa');
  const connectConfig = {
    host: CONFIG.SERVER,
    port: CONFIG.PORT,
    username: CONFIG.USERNAME,
    privateKey: fs.readFileSync(privateKeyPath),
    readyTimeout: 30000
  };

  conn.connect(connectConfig);
}

main().catch(error => {
  log(`[X] Error: ${error.message}`, 'error');
  process.exit(1);
});

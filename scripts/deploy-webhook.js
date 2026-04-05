#!/usr/bin/env node
/**
 * Kami Workstation Deploy Script
 * Usage: node scripts/deploy-webhook.js
 */

import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import https from 'https';
import http from 'http';

const CONFIG = {
  WEBHOOK_URL: 'http://42.193.251.111:8088/hook?access_key=lC7rbsd6InfDllfJ6EdSCEn1flY7n0E1d799x8VdcfcKPAJ1',
  SERVER: '42.193.251.111',
  API_HEALTH: 'http://42.193.251.111/api/health'
};

function log(message, type = 'info') {
  const colors = {
    info: '\x1b[36m',    // Cyan
    success: '\x1b[32m', // Green
    error: '\x1b[31m',   // Red
    warning: '\x1b[33m', // Yellow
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

function fileToBase64(filePath) {
  const fileBuffer = fs.readFileSync(filePath);
  return fileBuffer.toString('base64');
}

function makeRequest(url, method, data, timeout = 60000) {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(url);
    const client = urlObj.protocol === 'https:' ? https : http;
    
    const options = {
      hostname: urlObj.hostname,
      port: urlObj.port || (urlObj.protocol === 'https:' ? 443 : 80),
      path: urlObj.pathname + urlObj.search,
      method: method,
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(data)
      },
      timeout: timeout
    };

    const req = client.request(options, (res) => {
      let responseData = '';
      res.on('data', (chunk) => responseData += chunk);
      res.on('end', () => {
        resolve({
          statusCode: res.statusCode,
          body: responseData
        });
      });
    });

    req.on('error', (error) => reject(error));
    req.on('timeout', () => {
      req.destroy();
      reject(new Error('Request timeout'));
    });

    req.write(data);
    req.end();
  });
}

async function main() {
  log('===== Kami Workstation Deploy =====', 'info');
  console.log('');

  // Step 1: Build
  log('[1/5] Building frontend...', 'warning');
  if (!exec('npm run build')) {
    log('[X] Build failed', 'error');
    process.exit(1);
  }
  log('[OK] Build success', 'success');
  console.log('');

  // Step 2: Package
  log('[2/5] Packaging files...', 'warning');
  const deployDir = '.deploy-temp';
  const tarFile = 'deploy.tar.gz';

  // Cleanup
  if (fs.existsSync(deployDir)) {
    fs.rmSync(deployDir, { recursive: true });
  }
  if (fs.existsSync(tarFile)) {
    fs.unlinkSync(tarFile);
  }

  // Create temp directory
  fs.mkdirSync(deployDir, { recursive: true });

  // Copy files
  fs.cpSync('dist', path.join(deployDir, 'dist'), { recursive: true });
  fs.cpSync('server', path.join(deployDir, 'server'), { recursive: true });

  // Create tar.gz
  if (!exec(`tar -czf ${tarFile} -C ${deployDir} .`)) {
    log('[X] Package failed', 'error');
    fs.rmSync(deployDir, { recursive: true });
    process.exit(1);
  }

  const fileSizeMB = (fs.statSync(tarFile).size / 1024 / 1024).toFixed(2);
  log(`[OK] Package success: ${tarFile} (${fileSizeMB} MB)`, 'success');
  console.log('');

  // Step 3: Encode
  log('[3/5] Encoding to base64...', 'warning');
  const base64Data = fileToBase64(tarFile);
  log('[OK] Encode success', 'success');
  console.log('');

  // Step 4: Send WebHook
  log('[4/5] Sending WebHook request...', 'warning');
  log('Note: If file too large, use manual upload instead', 'warning');
  console.log('');

  const body = JSON.stringify({
    action: 'deploy',
    filename: 'deploy.tar.gz',
    data: base64Data
  });

  let response;
  try {
    response = await makeRequest(CONFIG.WEBHOOK_URL, 'POST', body);
  } catch (error) {
    response = { statusCode: 0, body: error.message };
  }

  // Cleanup
  fs.rmSync(deployDir, { recursive: true });
  fs.unlinkSync(tarFile);

  if (response.statusCode === 200) {
    log('[OK] WebHook triggered', 'success');
    log(`Response: ${response.body}`, 'info');
    console.log('');

    // Step 5: Health check
    log('[5/5] Checking deployment status...', 'warning');
    await new Promise(resolve => setTimeout(resolve, 5000));

    let healthStatus;
    try {
      const healthResponse = await makeRequest(CONFIG.API_HEALTH, 'GET', '', 10000);
      healthStatus = healthResponse.statusCode;
    } catch (error) {
      healthStatus = 0;
    }

    if (healthStatus === 200) {
      log('[OK] Deploy success! Service is running', 'success');
      console.log('');
      log('===== Deploy Complete =====', 'info');
      log(`Frontend: http://${CONFIG.SERVER}`, 'info');
      log(`API: http://${CONFIG.SERVER}/api`, 'info');
      console.log('');
    } else {
      log(`[!] Health check failed (HTTP ${healthStatus})`, 'warning');
      log(`Check manually: ${CONFIG.API_HEALTH}`, 'info');
    }
  } else {
    log(`[X] WebHook failed (HTTP ${response.statusCode})`, 'error');
    log(`Response: ${response.body}`, 'info');
    console.log('');
    log('Alternative options:', 'warning');
    log('   1. Manual upload via BT Panel file manager', 'info');
    log('   2. Use FTP tool', 'info');
    log('   3. Check WebHook URL and key', 'info');
    log('   4. Check if BT Panel WebHook plugin is installed and running', 'info');
    process.exit(1);
  }
}

main().catch(error => {
  log(`[X] Error: ${error.message}`, 'error');
  process.exit(1);
});

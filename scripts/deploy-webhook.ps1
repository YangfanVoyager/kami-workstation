# Kami Workstation Deploy Script for Windows PowerShell
# Usage: npm run deploy

$WEBHOOK_URL = "http://42.193.251.111:8088/hook?access_key=lC7rbsd6InfDllfJ6EdSCEn1flY7n0E1d799x8VdcfcKPAJ1"
$SERVER = "42.193.251.111"

Write-Host "===== Kami Workstation Deploy =====" -ForegroundColor Cyan
Write-Host ""

# Step 1: Build frontend
Write-Host "[1/5] Building frontend..." -ForegroundColor Yellow
npm run build
if ($LASTEXITCODE -ne 0) {
    Write-Host "[X] Build failed" -ForegroundColor Red
    exit 1
}
Write-Host "[OK] Build success" -ForegroundColor Green
Write-Host ""

# Step 2: Package files
Write-Host "[2/5] Packaging files..." -ForegroundColor Yellow
$DEPLOY_DIR = ".deploy-temp"
if (Test-Path $DEPLOY_DIR) {
    Remove-Item -Recurse -Force $DEPLOY_DIR
}
New-Item -ItemType Directory -Path $DEPLOY_DIR | Out-Null
Copy-Item -Recurse "dist" "$DEPLOY_DIR/"
Copy-Item -Recurse "server" "$DEPLOY_DIR/"
tar -czf deploy.tar.gz -C $DEPLOY_DIR .
if ($LASTEXITCODE -ne 0) {
    Write-Host "[X] Package failed" -ForegroundColor Red
    Remove-Item -Recurse -Force $DEPLOY_DIR
    exit 1
}
$FILE_SIZE_MB = [math]::Round((Get-Item "deploy.tar.gz").Length / 1MB, 2)
Write-Host "[OK] Package success: deploy.tar.gz (${FILE_SIZE_MB} MB)" -ForegroundColor Green
Write-Host ""

# Step 3: Encode to base64
Write-Host "[3/5] Encoding to base64..." -ForegroundColor Yellow
$BASE64_DATA = [Convert]::ToBase64String([IO.File]::ReadAllBytes("deploy.tar.gz"))
Write-Host "[OK] Encode success" -ForegroundColor Green
Write-Host ""

# Step 4: Send WebHook request
Write-Host "[4/5] Sending WebHook request..." -ForegroundColor Yellow
Write-Host "Note: If file too large, use manual upload instead" -ForegroundColor Yellow
Write-Host ""
$BODY_JSON = "{`"action`":`"deploy`",`"filename`":`"deploy.tar.gz`",`"data`":`"$BASE64_DATA`"}"
try {
    $RESPONSE = Invoke-WebRequest -Uri $WEBHOOK_URL -Method POST -ContentType "application/json" -Body $BODY_JSON -TimeoutSec 60
    $HTTP_CODE = $RESPONSE.StatusCode
    $RESPONSE_BODY = $RESPONSE.Content
} catch {
    if ($_.Exception.Response) {
        $HTTP_CODE = $_.Exception.Response.StatusCode.Value__
    } else {
        $HTTP_CODE = 0
    }
    $RESPONSE_BODY = $_.Exception.Message
}

# Cleanup
Remove-Item -Recurse -Force $DEPLOY_DIR
Remove-Item -Force "deploy.tar.gz"

if ($HTTP_CODE -eq 200) {
    Write-Host "[OK] WebHook triggered" -ForegroundColor Green
    Write-Host "Response: $RESPONSE_BODY" -ForegroundColor Gray
    Write-Host ""
    
    # Step 5: Check health
    Write-Host "[5/5] Checking deployment status..." -ForegroundColor Yellow
    Start-Sleep -Seconds 5
    try {
        $HEALTH = Invoke-WebRequest -Uri "http://$SERVER/api/health" -Method GET -TimeoutSec 10
        $HEALTH_STATUS = $HEALTH.StatusCode
    } catch {
        $HEALTH_STATUS = 0
    }
    
    if ($HEALTH_STATUS -eq 200) {
        Write-Host "[OK] Deploy success! Service is running" -ForegroundColor Green
        Write-Host ""
        Write-Host "===== Deploy Complete =====" -ForegroundColor Cyan
        Write-Host "Frontend: http://$SERVER" -ForegroundColor White
        Write-Host "API: http://$SERVER/api" -ForegroundColor White
        Write-Host ""
    } else {
        Write-Host "[!] Health check failed (HTTP $HEALTH_STATUS)" -ForegroundColor Yellow
        Write-Host "Check manually: http://$SERVER/api/health" -ForegroundColor Gray
    }
} else {
    Write-Host "[X] WebHook failed (HTTP $HTTP_CODE)" -ForegroundColor Red
    Write-Host "Response: $RESPONSE_BODY" -ForegroundColor Gray
    Write-Host ""
    Write-Host "Alternative options:" -ForegroundColor Yellow
    Write-Host "   1. Manual upload via BT Panel file manager" -ForegroundColor White
    Write-Host "   2. Use FTP tool" -ForegroundColor White
    Write-Host "   3. Check WebHook URL and key" -ForegroundColor White
    exit 1
}

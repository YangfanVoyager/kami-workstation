#!/bin/bash
# 宝塔 WebHook 部署脚本
# 将此脚本添加到宝塔面板的 WebHook 中

# 配置
WEB_PATH="/www/wwwroot/kami-web"
API_PATH="/www/wwwroot/kami-api"
LOG_FILE="/var/log/kami-deploy.log"

# 记录日志的函数
log() {
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] $1" | tee -a $LOG_FILE
}

log "===== 开始部署 ====="

# 检查是否有上传的文件
if [ -d "/tmp/kami-deploy" ]; then
    log "发现部署文件"
    
    # 部署前端
    if [ -d "/tmp/kami-deploy/dist" ]; then
        log "部署前端..."
        rm -rf ${WEB_PATH}/*
        cp -r /tmp/kami-deploy/dist/* ${WEB_PATH}/
        log "✅ 前端部署完成"
    fi
    
    # 部署后端
    if [ -d "/tmp/kami-deploy/server" ]; then
        log "部署后端..."
        
        # 备份 .env 文件
        if [ -f ${API_PATH}/.env ]; then
            cp ${API_PATH}/.env /tmp/kami-api-env-backup
        fi
        
        # 同步后端文件（排除 node_modules）
        rsync -avz --delete \
            --exclude='node_modules' \
            --exclude='.env' \
            --exclude='dist' \
            --exclude='*.log' \
            /tmp/kami-deploy/server/ ${API_PATH}/
        
        # 恢复 .env 文件
        if [ -f /tmp/kami-api-env-backup ]; then
            cp /tmp/kami-api-env-backup ${API_PATH}/.env
            rm /tmp/kami-api-env-backup
        fi
        
        # 安装依赖并重启
        cd ${API_PATH}
        npm install
        
        # 使用 pm2 重启
        if command -v pm2 &> /dev/null; then
            pm2 restart kami-api || pm2 start src/index.ts --name kami-api
            pm2 save
        else
            # 使用 nohup
            pkill -f "node src/index.ts" 2>/dev/null
            nohup npx tsx src/index.ts > app.log 2>&1 &
        fi
        
        log "✅ 后端部署完成"
    fi
    
    # 清理临时文件
    rm -rf /tmp/kami-deploy
    log "清理临时文件"
else
    log "未找到部署文件"
fi

log "===== 部署结束 ====="
echo "success"

#!/bin/bash
# 宝塔 WebHook 钩子脚本
# 在宝塔面板 -> WebHook 中添加此脚本

# 接收参数
POST_DATA=$1

# 配置
WEB_PATH="/www/wwwroot/kami-web"
API_PATH="/www/wwwroot/kami-api"
LOG_FILE="/var/log/kami-deploy.log"
TEMP_DIR="/tmp/kami-deploy-$$"

# 记录日志
log() {
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] $1" | tee -a $LOG_FILE
}

log "===== WebHook 触发 ====="
log "接收数据: $POST_DATA"

# 解析 JSON 数据（简单处理）
ACTION=$(echo "$POST_DATA" | grep -o '"action":"[^"]*"' | cut -d'"' -f4)
FILENAME=$(echo "$POST_DATA" | grep -o '"filename":"[^"]*"' | cut -d'"' -f4)
BASE64_DATA=$(echo "$POST_DATA" | grep -o '"data":"[^"]*"' | cut -d'"' -f4)

if [ "$ACTION" != "deploy" ]; then
    log "错误: 未知的 action: $ACTION"
    echo "error: unknown action"
    exit 1
fi

if [ -z "$BASE64_DATA" ]; then
    log "错误: 没有收到数据"
    echo "error: no data"
    exit 1
fi

log "开始部署..."

# 创建临时目录
mkdir -p $TEMP_DIR
cd $TEMP_DIR

# 解码 base64 数据
echo "$BASE64_DATA" | base64 -d > $FILENAME

if [ ! -f "$FILENAME" ]; then
    log "错误: 解码失败"
    echo "error: decode failed"
    exit 1
fi

log "文件解码成功: $FILENAME"

# 解压
tar -xzf $FILENAME

if [ $? -ne 0 ]; then
    log "错误: 解压失败"
    echo "error: extract failed"
    rm -rf $TEMP_DIR
    exit 1
fi

log "解压成功"

# 部署前端
if [ -d "dist" ]; then
    log "部署前端..."
    rm -rf ${WEB_PATH}/*
    cp -r dist/* ${WEB_PATH}/
    log "✅ 前端部署完成"
fi

# 部署后端
if [ -d "server" ]; then
    log "部署后端..."
    
    # 备份 .env
    if [ -f ${API_PATH}/.env ]; then
        cp ${API_PATH}/.env /tmp/kami-env-backup
    fi
    
    # 同步文件
    rsync -avz --delete \
        --exclude='node_modules' \
        --exclude='.env' \
        --exclude='dist' \
        --exclude='*.log' \
        server/ ${API_PATH}/
    
    # 恢复 .env
    if [ -f /tmp/kami-env-backup ]; then
        cp /tmp/kami-env-backup ${API_PATH}/.env
        rm /tmp/kami-env-backup
    fi
    
    # 安装依赖
    cd ${API_PATH}
    npm install
    
    # 重启服务
    if command -v pm2 &> /dev/null; then
        pm2 restart kami-api || pm2 start src/index.ts --name kami-api
        pm2 save
    else
        pkill -f "node src/index.ts" 2>/dev/null
        nohup npx tsx src/index.ts > app.log 2>&1 &
    fi
    
    log "✅ 后端部署完成"
fi

# 清理
rm -rf $TEMP_DIR

log "===== 部署完成 ====="
echo "success"

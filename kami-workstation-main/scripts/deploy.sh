#!/bin/bash

# 服务器配置 - 请根据实际情况修改
SERVER="42.193.251.111"
USER="root"
PORT="22"
REMOTE_WEB_PATH="/www/wwwroot/kami-web"
REMOTE_API_PATH="/www/wwwroot/kami-api"

echo "===== 开始部署 ====="
echo "1. 前端部署到 ${SERVER}:${REMOTE_WEB_PATH}"

# 部署前端
rsync -avz --delete \
  -e "ssh -p ${PORT} -o ConnectTimeout=10 -o StrictHostKeyChecking=no" \
  ./dist/ \
  ${USER}@${SERVER}:${REMOTE_WEB_PATH}/

if [ $? -eq 0 ]; then
  echo "✅ 前端部署成功"
else
  echo "❌ 前端部署失败"
  exit 1
fi

echo ""
echo "2. 后端部署到 ${SERVER}:${REMOTE_API_PATH}"

# 部署后端（排除 node_modules 和 .env）
rsync -avz --delete \
  -e "ssh -p ${PORT} -o ConnectTimeout=10 -o StrictHostKeyChecking=no" \
  --exclude='node_modules' \
  --exclude='.env' \
  --exclude='dist' \
  ./server/ \
  ${USER}@${SERVER}:${REMOTE_API_PATH}/

if [ $? -eq 0 ]; then
  echo "✅ 后端文件同步成功"
else
  echo "❌ 后端部署失败"
  exit 1
fi

echo ""
echo "3. 重启后端服务"

ssh -p ${PORT} -o ConnectTimeout=10 -o StrictHostKeyChecking=no ${USER}@${SERVER} << 'EOF'
  cd /www/wwwroot/kami-api
  
  # 安装依赖
  npm install
  
  # 如果使用 pm2
  if command -v pm2 &> /dev/null; then
    pm2 restart kami-api || pm2 start src/index.ts --name kami-api
    pm2 save
  else
    # 使用 nohup 启动
    pkill -f "node src/index.ts" 2>/dev/null
    nohup npx tsx src/index.ts > app.log 2>&1 &
  fi
  
  echo "后端服务已重启"
EOF

if [ $? -eq 0 ]; then
  echo "✅ 后端服务重启成功"
else
  echo "❌ 后端服务重启失败"
  exit 1
fi

echo ""
echo "===== 部署完成 ====="
echo "前端: http://${SERVER}"
echo "后端API: http://${SERVER}/api"

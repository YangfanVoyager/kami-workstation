#!/bin/bash
# 本地构建并触发宝塔 WebHook 部署（纯 WebHook 方式，无需 SSH）
# 用法: npm run deploy

# 配置 - 修改为你的 WebHook URL 和密钥
WEBHOOK_URL="http://103.126.245.198:8088/hook?access_key=lC7rbsd6InfDllfJ6EdSCEn1flY7n0E1d799x8VdcfcKPAJ1"
SERVER="103.126.245.198"

echo "===== 卡密工作站一键部署 ====="
echo ""

# 1. 构建前端
echo "📦 步骤 1: 构建前端..."
npm run build

if [ $? -ne 0 ]; then
    echo "❌ 前端构建失败"
    exit 1
fi
echo "✅ 前端构建成功"
echo ""

# 2. 打包部署文件
echo "📦 步骤 2: 打包部署文件..."
DEPLOY_DIR=".deploy-temp"
rm -rf $DEPLOY_DIR
mkdir -p $DEPLOY_DIR

# 复制前端构建结果
cp -r dist $DEPLOY_DIR/

# 复制后端代码
cp -r server $DEPLOY_DIR/

# 创建部署包
tar -czf deploy.tar.gz -C $DEPLOY_DIR .

if [ $? -ne 0 ]; then
    echo "❌ 打包失败"
    exit 1
fi

# 获取文件大小
FILE_SIZE=$(du -h deploy.tar.gz | cut -f1)
echo "✅ 打包成功: deploy.tar.gz ($FILE_SIZE)"
echo ""

# 3. 编码文件为 base64
echo "🔄 步骤 3: 编码部署包..."
BASE64_DATA=$(base64 -w 0 deploy.tar.gz)
echo "✅ 编码完成"
echo ""

# 4. 发送 WebHook 请求（带文件数据）
echo "📤 步骤 4: 发送部署请求..."
echo "⚠️ 注意: 如果文件太大，可能需要使用宝塔文件管理器手动上传"
echo ""

# 方式1: 直接发送 base64 数据（适合小文件）
RESPONSE=$(curl -s -X POST "$WEBHOOK_URL" \
    -H "Content-Type: application/json" \
    -d "{\"action\":\"deploy\",\"filename\":\"deploy.tar.gz\",\"data\":\"$BASE64_DATA\"}" \
    -w "\n%{http_code}")

HTTP_CODE=$(echo "$RESPONSE" | tail -n1)
BODY=$(echo "$RESPONSE" | sed '$d')

# 清理临时文件
rm -rf $DEPLOY_DIR deploy.tar.gz

if [ "$HTTP_CODE" = "200" ]; then
    echo "✅ WebHook 触发成功"
    echo "响应: $BODY"
    echo ""
    
    # 5. 检查部署状态
    echo "⏳ 步骤 5: 检查部署状态..."
    sleep 5
    
    HEALTH_STATUS=$(curl -s -o /dev/null -w "%{http_code}" http://$SERVER/api/health 2>/dev/null || echo "000")
    
    if [ "$HEALTH_STATUS" = "200" ]; then
        echo "✅ 部署成功！服务运行正常"
        echo ""
        echo "===== 部署完成 ====="
        echo "🌐 前端: http://$SERVER"
        echo "🔌 API: http://$SERVER/api"
        echo ""
    else
        echo "⚠️ 健康检查失败 (HTTP $HEALTH_STATUS)"
        echo "请稍后手动检查: curl http://$SERVER/api/health"
    fi
else
    echo "❌ WebHook 触发失败 (HTTP $HTTP_CODE)"
    echo "响应: $BODY"
    echo ""
    echo "💡 备选方案:"
    echo "   1. 使用宝塔面板文件管理器手动上传 dist/ 文件夹"
    echo "   2. 使用 FTP 工具上传"
    echo "   3. 检查 WebHook URL 和密钥是否正确"
    exit 1
fi

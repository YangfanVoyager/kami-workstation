# 宝塔 WebHook 一键部署配置指南

## 方案概述

使用宝塔面板的 WebHook 插件实现一键部署，无需 SSH 连接。

**流程**：
1. 本地构建项目
2. 打包并编码为 base64
3. 通过 HTTP POST 发送到宝塔 WebHook
4. 服务器自动解压并部署

---

## 服务器端配置（宝塔面板）

### 步骤 1：安装 WebHook 插件

1. 登录宝塔面板
2. 点击左侧菜单 **"软件商店"**
3. 搜索 **"WebHook"** 并安装

### 步骤 2：创建 WebHook

1. 点击左侧菜单 **"WebHook"**
2. 点击 **"添加"** 按钮
3. 填写以下信息：
   - **名称**：`kami-deploy`
   - **脚本**：复制下方脚本内容

```bash
#!/bin/bash
# 宝塔 WebHook 钩子脚本

# 接收 POST 数据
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

# 解析 JSON
ACTION=$(echo "$POST_DATA" | grep -o '"action":"[^"]*"' | cut -d'"' -f4)
BASE64_DATA=$(echo "$POST_DATA" | grep -o '"data":"[^"]*"' | cut -d'"' -f4)

if [ "$ACTION" != "deploy" ] || [ -z "$BASE64_DATA" ]; then
    log "错误: 无效的请求"
    echo "error: invalid request"
    exit 1
fi

# 创建临时目录
mkdir -p $TEMP_DIR
cd $TEMP_DIR

# 解码并解压
echo "$BASE64_DATA" | base64 -d > deploy.tar.gz
tar -xzf deploy.tar.gz

log "文件解压成功"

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
    [ -f ${API_PATH}/.env ] && cp ${API_PATH}/.env /tmp/kami-env-backup
    
    # 同步文件
    rsync -avz --delete \
        --exclude='node_modules' \
        --exclude='.env' \
        --exclude='*.log' \
        server/ ${API_PATH}/
    
    # 恢复 .env
    [ -f /tmp/kami-env-backup ] && cp /tmp/kami-env-backup ${API_PATH}/.env && rm /tmp/kami-env-backup
    
    # 安装依赖并重启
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
```

4. 点击 **"确定"** 保存

### 步骤 3：获取 WebHook URL

创建成功后，会看到类似这样的信息：
```
WebHook: http://103.126.245.198:8088/hook?access_key=YK2K2A678D12523D417E933A17FA8972179B
```

**复制这个 URL**，下一步需要用到。

### 步骤 4：开放 WebHook 端口

1. 点击左侧菜单 **"安全"**
2. 添加端口规则：
   - **端口**：`8088`
   - **备注**：`WebHook 部署`

---

## 本地配置

### 步骤 1：配置 WebHook URL

编辑 `scripts/deploy-webhook.sh`，修改以下变量：

```bash
# 修改为你的 WebHook URL
WEBHOOK_URL="http://103.126.245.198:8088/hook?access_key=YK2K2A678D12523D417E933A17FA8972179B"

# 修改为你的服务器 IP
SERVER="103.126.245.198"
```

### 步骤 2：执行部署

```bash
npm run deploy
```

部署流程：
1. ✅ 构建前端
2. ✅ 打包部署文件
3. ✅ 编码为 base64
4. ✅ 发送 WebHook 请求
5. ✅ 检查部署状态

---

## 常见问题

### Q1: WebHook 端口无法访问

**解决**：
1. 检查宝塔防火墙是否开放 8088 端口
2. 检查云服务器安全组是否开放 8088 端口

### Q2: 部署包太大导致传输失败

**解决**：
方案 A - 手动上传：
```bash
npm run build
cd dist
# 压缩 dist 文件夹，通过宝塔文件管理器上传
```

方案 B - 使用 rsync（需要 SSH）：
```bash
npm run deploy:ssh
```

### Q3: 后端服务没有重启

**解决**：
1. 登录服务器检查日志：
   ```bash
   tail -50 /var/log/kami-deploy.log
   ```
2. 确认 pm2 是否安装：
   ```bash
   npm install -g pm2
   ```

### Q4: 数据库连接失败

**解决**：
1. 检查服务器上的 `.env` 文件：
   ```bash
   cat /www/wwwroot/kami-api/.env
   ```
2. 确认 PostgreSQL 运行正常：
   ```bash
   systemctl status postgresql
   ```

---

## 备选方案

如果 WebHook 方案有问题，可以使用以下备选方案：

### 方案 A：宝塔文件管理器手动上传

1. 本地执行 `npm run build`
2. 压缩 `dist` 文件夹
3. 宝塔面板 -> 文件 -> 上传到 `/www/wwwroot/kami-web`
4. 解压覆盖

### 方案 B：FTP 上传

使用 FileZilla 等 FTP 工具连接服务器上传。

### 方案 C：Git 自动部署

在服务器配置 Git 仓库，通过 git push 触发部署。

---

## 文件说明

| 文件 | 说明 |
|------|------|
| `scripts/deploy-webhook.sh` | 本地部署脚本（使用 WebHook） |
| `scripts/deploy.sh` | 本地部署脚本（使用 SSH/rsync） |
| `scripts/bt-webhook-hook.sh` | 宝塔 WebHook 钩子脚本（复制到宝塔面板） |

---

## 安全建议

1. **修改 WebHook 密钥**：定期更换 `access_key`
2. **限制 IP**：在宝塔防火墙限制只有你的 IP 可以访问 8088 端口
3. **使用 HTTPS**：配置 SSL 证书后使用 HTTPS 调用 WebHook

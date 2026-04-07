# 卡密管理工作站 - 服务器部署指南

## 目录结构

```
kami-workstation/
├── server/           # 后端 API 服务
│   ├── src/
│   │   ├── index.ts  # API 入口
│   │   ├── db.ts     # 数据库连接
│   │   └── migrate.ts # 数据库迁移
│   ├── package.json
│   └── .env.example
└── src/              # 前端 Vue 应用
```

---

## 第一步：在宝塔上部署后端 API

### 1.1 上传服务器文件

将 `server/` 目录上传到服务器的 `/www/wwwroot/kami-api/` 目录

### 1.2 安装依赖

通过宝塔终端执行：

```bash
cd /www/wwwroot/kami-api
npm install
```

### 1.3 配置环境变量

创建 `.env` 文件：

```bash
cd /www/wwwroot/kami-api
cp .env.example .env
nano .env
```

修改 `.env` 内容：

```
# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=kamiworkstation
DB_USER=kamiuser
DB_PASSWORD=GEfYB6YCitKY

# Server Configuration
PORT=3000
```

### 1.4 运行数据库迁移

```bash
npm run migrate
```

### 1.5 使用 PM2 启动服务

```bash
npm install -g pm2
pm2 start npm --name "kami-api" -- start
pm2 save
pm2 startup
```

### 1.6 配置 Nginx 反向代理

在宝塔中添加 Nginx 网站，配置反向代理：

```
location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection 'upgrade';
    proxy_set_header Host $host;
    proxy_cache_bypass $http_upgrade;
}
```

---

## 第二步：前端配置

### 开发环境

前端默认连接 `http://localhost:3000`（通过 Vite 代理）

### 生产环境

修改前端 `.env` 文件：

```
VITE_API_URL=https://你的域名.com
```

然后重新构建：

```bash
npm run build
```

将 `dist` 目录内容部署到 Web 服务器

---

## API 接口列表

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/health | 健康检查 |
| GET | /api/kami | 获取所有卡密 |
| POST | /api/kami/import | 批量导入卡密 |
| POST | /api/kami/sell | 批量销售卡密 |
| POST | /api/kami/restore | 撤回入库 |
| DELETE | /api/kami/:id | 删除卡密 |
| POST | /api/kami/direct-sale | 添加直接销售记录 |

---

## 数据库表结构

```sql
CREATE TABLE kami_db (
  id UUID PRIMARY KEY,
  code VARCHAR(500) NOT NULL,
  type VARCHAR(100) NOT NULL DEFAULT '默认',
  status INTEGER NOT NULL DEFAULT 0,
  cost DECIMAL(10, 2) NOT NULL DEFAULT 0,
  price DECIMAL(10, 2),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  sold_at TIMESTAMP WITH TIME ZONE
);
```
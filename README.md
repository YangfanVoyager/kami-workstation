# 卡密管理工作站

基于 Vue 3 + TypeScript + Node.js 的全栈卡密和游戏账号管理系统，支持私有化部署，具备完整的用户权限管理、数据报表、游戏账号分组管理和自动化部署能力。

## 系统架构

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│   前端 (Vue 3)   │────▶│  后端 (Node.js)  │────▶│  PostgreSQL    │
│  Element Plus   │     │    Express      │     │    数据库       │
└─────────────────┘     └─────────────────┘     └─────────────────┘
        │                        │
        ▼                        ▼
   静态资源托管              PM2 进程管理
   (宝塔面板)               (自动重启)
```

## 技术栈

### 前端
- **框架**: Vue 3 + TypeScript (Composition API)
- **构建工具**: Vite 8.x
- **UI 组件库**: Element Plus 2.x
- **状态管理**: Pinia 3.x
- **路由**: Vue Router 5.x
- **图表**: Chart.js + vue-chartjs
- **图标**: Element Plus Icons

### 后端
- **运行环境**: Node.js 20+ / 22+
- **框架**: Express 4.x
- **数据库**: PostgreSQL 14+
- **ORM**: pg (node-postgres)
- **认证**: JWT + bcrypt
- **进程管理**: PM2

### 部署
- **服务器**: 宝塔面板 + Linux
- **自动化**: 自定义 SFTP 部署脚本
- **前端托管**: Nginx (宝塔站点)
- **后端服务**: PM2 守护进程

## 功能特性

### 🔐 用户权限系统
- **多角色支持**: 管理员、操作员、访客
- **JWT 认证**: 安全的 Token 机制
- **操作日志**: 记录所有关键操作
- **用户管理**: 增删改查用户账号

### 📊 工作台
- 快速提取卡密（支持 1/2/3/5/10 张批量提取）
- 多业务类型切换（骁龙副本、其它脚本）
- 实时库存显示
- 售价选择（预设价格 + 自定义价格）
- 自动复制到剪贴板（支持移动端）

### 📈 数据报表
- **BI 大盘**: 资产概览、周期战报、同环比分析
- **利润分析**: 成本利润报表、品类分析、趋势图
- **库存分析**: 库存成本、品类占比
- **月度对比**: 本月 vs 上月数据对比

### 🗄️ 数据管理
- 批量入库（自动提取卡密）
- 交易流水明细
- 状态筛选与搜索
- CSV 导出
- 单条删除
- 智能排序（已售优先按售出时间）

### 🎮 游戏账号管理
- **账号管理**: 完整的 CRUD 操作
- **分组管理**: 可视化分组展示（每组6个角色）
- **拖拽排序**: 支持组内排序和跨组移动
- **属性系统**:
  - 门派: 少林、丐帮、明教、天山、峨嵋、武当、逍遥、星宿、天龙、曼陀、慕容
  - 属性: 冰、玄、火、毒（对应不同颜色）
  - 毒抗、血量值等属性
- **服务器信息**:
  - 大区: 怀旧二区、特色服大区
  - 服务器: 踏雪无痕、天命(89级)等
  - 角色编号: 1-3号角色
  - 超级密码管理
- **视觉展示**:
  - 卡片颜色根据属性变化（冰蓝、玄黄、火红、毒绿）
  - 圆形属性标识
  - 门派名称显示
  - 毒抗数值展示
- **数据导入导出**: 支持 Excel/CSV 批量导入导出

## 项目结构

```
kami-workstation/
├── src/                          # 前端源码
│   ├── components/               # 公共组件
│   │   ├── AppLayout.vue         # 布局组件（含导航、用户信息、退出）
│   │   ├── ReportStats.vue       # 统计卡片
│   │   └── TrendBadge.vue        # 趋势标签
│   ├── views/                    # 页面视图
│   │   ├── WorkBench.vue         # 工作台（卡密提取）
│   │   ├── Dashboard.vue         # BI 数据大盘
│   │   ├── ProfitReport.vue      # 利润分析报表
│   │   ├── DataManage.vue        # 数据管理（增删改查）
│   │   ├── UserManage.vue        # 用户管理（管理员）
│   │   ├── AccountManage.vue     # 游戏账号管理
│   │   ├── GroupManage.vue       # 分组管理（可视化）
│   │   └── Login.vue             # 登录页面
│   ├── stores/                   # Pinia 状态管理
│   │   ├── kami.ts               # 卡密数据状态
│   │   └── auth.ts               # 用户认证状态
│   ├── config/                   # 配置文件
│   │   ├── api.ts                # API 接口封装
│   │   └── supabase.ts           # Supabase 配置（已弃用）
│   ├── router/                   # 路由配置
│   ├── utils/                    # 工具函数
│   │   └── export.ts             # 导出、剪贴板功能
│   └── types/                    # TypeScript 类型
│       └── kami.ts               # 卡密类型定义
│
├── server/                       # 后端服务
│   └── src/
│       ├── index.ts              # 主入口（Express 应用）
│       ├── db.ts                 # 数据库连接配置
│       ├── auth.ts               # JWT 认证中间件
│       ├── logs.ts               # 操作日志模块
│       ├── migrate.ts            # 数据库迁移脚本
│       ├── migrate-auth.ts       # 用户系统迁移
│       ├── migrate-accounts.ts   # 游戏账号表迁移
│       ├── import-csv.ts         # CSV 导入工具
│       └── routes/               # API 路由
│           ├── auth.ts           # 认证相关接口
│           ├── reports.ts        # 报表统计接口
│           └── accounts.ts       # 游戏账号接口
│
├── scripts/                      # 部署脚本
│   ├── deploy-sftp.js            # SFTP 自动部署（Node.js）
│   ├── deploy-webhook.js         # WebHook 部署（备用）
│   ├── deploy-webhook.ps1        # PowerShell 部署脚本
│   ├── deploy.sh                 # Bash 部署脚本
│   └── DEPLOY.md                 # 部署文档
│
├── dist/                         # 构建输出（前端）
├── package.json                  # 前端依赖
└── vite.config.ts                # Vite 配置
```

## 数据库设计

### 表: `kami_db` (卡密主表)

| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | 主键 |
| code | TEXT | 卡密代码 |
| type | TEXT | 业务类型 |
| status | SMALLINT | 状态 (0=库存, 1=已售) |
| cost | INTEGER | 进货成本 |
| price | INTEGER | 成交价格 |
| created_at | TIMESTAMPTZ | 创建时间 |
| sold_at | TIMESTAMPTZ | 售出时间 |

### 表: `users` (用户表)

| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | 主键 |
| username | VARCHAR(50) | 用户名（唯一） |
| password_hash | VARCHAR(255) | bcrypt 密码哈希 |
| role | VARCHAR(20) | 角色 (admin/operator/viewer) |
| created_at | TIMESTAMPTZ | 创建时间 |

### 表: `operation_logs` (操作日志表)

| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | 主键 |
| user_id | UUID | 操作用户ID |
| action | VARCHAR(50) | 操作类型 |
| details | JSONB | 操作详情 |
| ip_address | VARCHAR(45) | IP地址 |
| created_at | TIMESTAMPTZ | 操作时间 |

### 表: `game_accounts` (游戏账号表)

| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | 主键 |
| role_name | VARCHAR(100) | 角色名 |
| account | VARCHAR(200) | 账号 |
| password | VARCHAR(200) | 密码 |
| source | VARCHAR(50) | 来源（自购/借用/赠送/托管自卖） |
| phone | VARCHAR(50) | 绑定手机 |
| faction | VARCHAR(20) | 门派 |
| attribute | VARCHAR(10) | 属性（冰/玄/火/毒） |
| power | INTEGER | 战力 |
| group_no | VARCHAR(20) | 分组编号 |
| position | INTEGER | 组内位置（用于排序） |
| cost | DECIMAL(10,2) | 成本 |
| unlock_date | VARCHAR(20) | 解封日期 |
| record_date | VARCHAR(20) | 登记日期 |
| status | VARCHAR(20) | 状态（库存/借用中/已售/已归还） |
| borrower | VARCHAR(100) | 借用人 |
| borrow_date | VARCHAR(20) | 借用日期 |
| poison_resistance | INTEGER | 毒抗 |
| hp | INTEGER | 血量值 |
| created_at | TIMESTAMPTZ | 创建时间 |
| updated_at | TIMESTAMPTZ | 更新时间 |

## 开发命令

```bash
# 安装依赖
npm install

# 启动开发服务器
npm run dev

# 构建生产版本
npm run build

# 代码检查
npm run lint

# 代码格式化
npm run format

# 一键部署（自动构建 + SFTP上传 + 重启服务）
npm run deploy
```

## 部署配置

### 环境变量

前端 `.env.production`:
```
VITE_API_URL=http://your-server-ip
```

后端 `server/.env`:
```
DATABASE_URL=postgresql://user:password@localhost:5432/kami_db
JWT_SECRET=your-secret-key
PORT=3000
```

### 服务器配置

1. **宝塔面板**:
   - 前端站点: `/www/wwwroot/kami-web` (静态文件)
   - 后端站点: 反向代理到 `localhost:3000`

2. **PM2 进程管理**:
   ```bash
   pm2 start src/index.ts --name kami-api
   pm2 save
   pm2 startup
   ```

3. **PostgreSQL**:
   - 创建数据库和用户
   - 运行迁移脚本初始化表结构

## API 接口

### 认证接口
- `POST /api/auth/login` - 用户登录
- `POST /api/auth/register` - 用户注册（管理员）
- `GET /api/auth/me` - 获取当前用户信息

### 卡密接口
- `GET /api/kami` - 获取所有卡密（智能排序）
- `POST /api/kami` - 批量添加卡密
- `PUT /api/kami/:id` - 更新卡密状态（售出）
- `DELETE /api/kami/:id` - 删除卡密

### 游戏账号接口
- `GET /api/accounts` - 获取所有账号
- `POST /api/accounts` - 创建账号
- `PUT /api/accounts/:id` - 更新账号
- `DELETE /api/accounts/:id` - 删除账号
- `GET /api/accounts/group-stats` - 获取分组统计
- `POST /api/accounts/update-positions` - 更新位置（拖拽排序）
- `POST /api/accounts/import-csv` - CSV批量导入

### 报表接口
- `GET /api/reports/profit?range=30` - 利润分析报表
- `GET /api/reports/monthly-comparison` - 月度对比

## 移动端适配

- 响应式布局（断点: 768px, 992px）
- 底部导航栏（工作台/利润/管理/退出）
- 触摸友好的按钮尺寸
- 剪贴板 API 适配（支持 Android）

## 安全特性

- JWT Token 认证
- 密码 bcrypt 加密存储
- API 权限控制（基于角色）
- 操作日志记录
- SQL 注入防护（参数化查询）

## 更新日志

### v2.1 (当前版本)
- ✅ 游戏账号管理模块
- ✅ 分组可视化展示（每组6角色，每行2组）
- ✅ 拖拽排序和跨组移动
- ✅ 属性颜色系统（冰蓝/玄黄/火红/毒绿）
- ✅ 门派和属性双维度管理
- ✅ CSV批量导入账号

### v2.0
- ✅ 用户权限系统（登录/注册/角色管理）
- ✅ 私有化部署（PostgreSQL + Node.js 后端）
- ✅ 一键部署脚本（SFTP + PM2）
- ✅ 成本利润分析报表
- ✅ 移动端剪贴板支持
- ✅ 智能排序（已售优先）

### v1.0 (原始版本)
- 基础卡密管理功能
- Supabase 云端数据库
- 静态 HTML 页面

## 许可证

MIT License

## 作者

基于 Vue 3 全栈重构，支持私有化部署的卡密和游戏账号管理系统。

# 卡密管理工作站

基于 Vue 3 + TypeScript + Element Plus 的卡密管理系统，数据存储于 Supabase。

## 功能特性

### 工作台
- 快速提取卡密（支持 1/2/3/5/10 张批量提取）
- 多业务类型切换（骁龙副本、其它脚本）
- 实时库存显示
- 售价选择（预设价格 + 自定义价格）
- 自动复制到剪贴板

### BI 大盘
- 资产概览（库存货值、预计毛利、历史总利）
- 周期战报（日报、周报、月报）
- 同环比分析
- 日销量趋势图
- 营收品类占比图

### 数据底座
- 批量入库（自动提取卡密）
- 交易流水明细
- 状态筛选与搜索
- CSV 导出
- 单条删除

## 技术栈

- **框架**: Vue 3 + TypeScript
- **构建工具**: Vite
- **UI 组件库**: Element Plus
- **状态管理**: Pinia
- **图表**: Chart.js + vue-chartjs
- **数据库**: Supabase (PostgreSQL)
- **图标**: Element Plus Icons

## 项目结构

```
kami-workstation/
├── src/
│   ├── components/       # 公共组件
│   │   ├── AppLayout.vue    # 布局组件
│   │   ├── ReportStats.vue  # 统计卡片
│   │   └── TrendBadge.vue   # 趋势标签
│   ├── views/            # 页面视图
│   │   ├── WorkBench.vue    # 工作台
│   │   ├── Dashboard.vue    # BI大盘
│   │   └── DataManage.vue   # 数据底座
│   ├── stores/           # Pinia 状态管理
│   │   └── kami.ts          # 卡密数据状态
│   ├── composables/      # 组合式函数
│   │   └── useReport.ts     # 报表逻辑
│   ├── utils/            # 工具函数
│   │   └── export.ts        # 导出相关
│   ├── types/            # TypeScript 类型
│   │   └── kami.ts          # 卡密类型定义
│   ├── config/           # 配置文件
│   │   └── supabase.ts      # Supabase 配置
│   ├── router/           # 路由配置
│   ├── assets/           # 静态资源
│   ├── App.vue           # 根组件
│   └── main.ts           # 入口文件
├── package.json
├── tsconfig.json
└── vite.config.ts
```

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
```

## 数据库配置

项目使用 Supabase 作为后端数据库，配置位于 `src/config/supabase.ts`：

```typescript
const SUPABASE_URL = 'https://yfckxwclusmjjzjusvcc.supabase.co'
const SUPABASE_KEY = 'sb_publishable_iYLw1UmSLW5rAzyYJ4Sb9Q_u3CJE7ug'
```

### 数据表结构

表名: `kami_db`

| 字段 | 类型 | 说明 |
|------|------|------|
| id | uuid | 主键 |
| code | text | 卡密代码 |
| type | text | 业务类型 |
| status | int2 | 状态 (0=库存, 1=已售) |
| cost | int4 | 进货成本 |
| price | int4 | 成交价格 |
| created_at | timestamptz | 创建时间 |
| sold_at | timestamptz | 售出时间 |

## 与原版的改进

| 特性 | 原版 (HTML) | 新版 (Vue) |
|------|------------|-----------|
| 架构 | 单文件 HTML | Vue 3 组件化 |
| 类型安全 | 无 | TypeScript |
| 状态管理 | 全局变量 | Pinia |
| UI 组件 | 原生 CSS | Element Plus |
| 路由 | 手动切换 | Vue Router |
| 图表 | Chart.js CDN | vue-chartjs |
| 代码规范 | 无 | ESLint + Prettier |
| 构建部署 | 直接打开 | Vite 构建 |

## 部署

构建生产版本：

```bash
npm run build
```

构建后的文件位于 `dist/` 目录，可部署到任何静态托管服务（Vercel、Netlify、GitHub Pages 等）。

## 许可证

MIT

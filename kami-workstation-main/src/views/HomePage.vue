<template>
  <div class="home-page">
    <div class="welcome-section">
      <h1>欢迎使用冬瓜工作站</h1>
      <p class="subtitle">一站式售卡与副本管理平台</p>
    </div>

    <div class="quick-actions">
      <el-row :gutter="16">
        <el-col :xs="12" :sm="12" :md="6">
          <div class="action-card kami" @click="$router.push('/kami/workbench')">
            <el-icon size="32"><Goods /></el-icon>
            <span class="action-title">提取卡密</span>
            <span class="action-desc">快速提取卡密</span>
          </div>
        </el-col>
        <el-col :xs="12" :sm="12" :md="6">
          <div class="action-card profit" @click="$router.push('/kami/profit')">
            <el-icon size="32"><Money /></el-icon>
            <span class="action-title">利润分析</span>
            <span class="action-desc">查看收益报表</span>
          </div>
        </el-col>
        <el-col :xs="12" :sm="12" :md="6">
          <div class="action-card account" @click="$router.push('/game/accounts')">
            <el-icon size="32"><Key /></el-icon>
            <span class="action-title">账号管理</span>
            <span class="action-desc">管理游戏账号</span>
          </div>
        </el-col>
        <el-col :xs="12" :sm="12" :md="6">
          <div class="action-card group" @click="$router.push('/game/groups')">
            <el-icon size="32"><Grid /></el-icon>
            <span class="action-title">分组管理</span>
            <span class="action-desc">可视化分组</span>
          </div>
        </el-col>
      </el-row>
    </div>

    <div class="dashboard-section">
      <el-row :gutter="16">
        <el-col :xs="24" :md="12">
          <el-card class="dashboard-card">
            <template #header>
              <div class="card-header">
                <span>售卡概览</span>
                <el-tag type="primary" size="small">本月</el-tag>
              </div>
            </template>
            <div class="stats-row">
              <div class="stat-item">
                <span class="stat-value">{{ kamiStats.total_sold || 0 }}</span>
                <span class="stat-label">已售</span>
              </div>
              <div class="stat-item">
                <span class="stat-value income">¥{{ kamiStats.total_profit || 0 }}</span>
                <span class="stat-label">利润</span>
              </div>
              <div class="stat-item">
                <span class="stat-value">{{ kamiStats.inventory_count || 0 }}</span>
                <span class="stat-label">库存</span>
              </div>
            </div>
          </el-card>
        </el-col>

        <el-col :xs="24" :md="12">
          <el-card class="dashboard-card">
            <template #header>
              <div class="card-header">
                <span>副本概览</span>
                <el-tag type="warning" size="small">实时</el-tag>
              </div>
            </template>
            <div class="stats-row">
              <div class="stat-item">
                <span class="stat-value">{{ gameStats.total || 0 }}</span>
                <span class="stat-label">总账号</span>
              </div>
              <div class="stat-item">
                <span class="stat-value success">{{ gameStats.stock || 0 }}</span>
                <span class="stat-label">库存</span>
              </div>
              <div class="stat-item">
                <span class="stat-value warning">{{ gameStats.banned || 0 }}</span>
                <span class="stat-label">封禁</span>
              </div>
            </div>
          </el-card>
        </el-col>
      </el-row>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { Goods, Money, Key, Grid } from '@element-plus/icons-vue'
import { request } from '@/config/api'

interface KamiStats {
  total_sold: number
  total_profit: number
  inventory_count: number
}

interface GameStats {
  total: number
  stock: number
  banned: number
}

const kamiStats = ref<KamiStats>({
  total_sold: 0,
  total_profit: 0,
  inventory_count: 0
})

const gameStats = ref<GameStats>({
  total: 0,
  stock: 0,
  banned: 0
})

async function loadData() {
  try {
    const kamiData = await request<any>('/api/reports/profit?range=current_month')
    if (kamiData.summary) {
      kamiStats.value = {
        total_sold: parseInt(kamiData.summary.total_sold) || 0,
        total_profit: parseFloat(kamiData.summary.total_profit) || 0,
        inventory_count: kamiData.inventory?.totalCount || 0
      }
    }
  } catch (e) {}

  try {
    const gameData = await request<any>('/api/accounts/stats')
    gameStats.value = {
      total: parseInt(gameData.total) || 0,
      stock: parseInt(gameData.stock) || 0,
      banned: parseInt(gameData.borrowed) || 0
    }
  } catch (e) {}
}

onMounted(() => {
  loadData()
})
</script>

<style scoped>
.home-page {
  padding: 16px;
}

.welcome-section {
  text-align: center;
  margin-bottom: 24px;
}

.welcome-section h1 {
  font-size: 28px;
  color: #303133;
  margin: 0 0 8px;
}

.subtitle {
  color: #909399;
  font-size: 16px;
  margin: 0;
}

.quick-actions {
  margin-bottom: 24px;
}

.action-card {
  background: #fff;
  border-radius: 12px;
  padding: 20px;
  text-align: center;
  cursor: pointer;
  transition: all 0.3s;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
  margin-bottom: 16px;
}

.action-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
}

.action-card.kami { border-top: 4px solid #409eff; }
.action-card.profit { border-top: 4px solid #67c23a; }
.action-card.account { border-top: 4px solid #e6a23c; }
.action-card.group { border-top: 4px solid #f56c6c; }

.action-title {
  display: block;
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  margin-top: 12px;
}

.action-desc {
  display: block;
  font-size: 12px;
  color: #909399;
  margin-top: 4px;
}

.dashboard-section {
  margin-bottom: 24px;
}

.dashboard-card {
  margin-bottom: 16px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.stats-row {
  display: flex;
  justify-content: space-around;
  padding: 16px 0;
}

.stat-item {
  text-align: center;
}

.stat-value {
  display: block;
  font-size: 28px;
  font-weight: bold;
  color: #303133;
}

.stat-value.income { color: #67c23a; }
.stat-value.success { color: #67c23a; }
.stat-value.warning { color: #e6a23c; }

.stat-label {
  display: block;
  font-size: 14px;
  color: #909399;
  margin-top: 4px;
}

@media (max-width: 768px) {
  .welcome-section h1 {
    font-size: 22px;
  }
  
  .stat-value {
    font-size: 22px;
  }
}
</style>

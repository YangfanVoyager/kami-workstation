<template>
  <div class="data-manage">
    <!-- 快速入库 -->
    <el-card class="quick-import-card">
      <template #header>
        <div class="card-header">
          <span>快速入库</span>
          <el-button type="primary" size="small" @click="showImportPanel = !showImportPanel">
            {{ showImportPanel ? '收起' : '展开' }}
          </el-button>
        </div>
      </template>

      <div v-show="showImportPanel" class="import-form">
        <el-form label-position="top">
          <el-row :gutter="12">
            <el-col :span="12">
              <el-form-item label="业务类型">
                <el-select v-model="importForm.type" style="width: 100%">
                  <el-option label="骁龙副本" value="骁龙副本" />
                  <el-option label="小小" value="小小" />
                  <el-option label="其它脚本" value="其它脚本" />
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="成本价">
                <el-input-number v-model="importForm.cost" :min="1" :max="1000" style="width: 100%" />
              </el-form-item>
            </el-col>
          </el-row>

          <el-form-item label="卡密文本">
            <el-input
              v-model="importText"
              type="textarea"
              :rows="3"
              placeholder="粘贴卡密文本，自动提取"
              @input="onImportTextChange"
            />
          </el-form-item>

          <div v-if="extractedImportCodes.length > 0" class="import-preview">
            <el-alert
              :title="`识别到 ${extractedImportCodes.length} 个卡密`"
              type="success"
              :closable="false"
            />
          </div>

          <el-form-item>
            <el-button
              type="primary"
              size="large"
              style="width: 100%"
              :loading="importing"
              :disabled="extractedImportCodes.length === 0"
              @click="handleImport"
            >
              入库 {{ extractedImportCodes.length }} 张
            </el-button>
          </el-form-item>
        </el-form>
      </div>
    </el-card>

    <!-- 数据筛选 -->
    <div class="filter-bar">
      <el-input
        v-model="searchKeyword"
        placeholder="搜索卡密"
        clearable
        style="flex: 1"
      >
        <template #prefix>
          <el-icon><Search /></el-icon>
        </template>
      </el-input>
      <el-select v-model="statusFilter" placeholder="全部" clearable style="width: 100px">
        <el-option label="已售" :value="1" />
        <el-option label="库存" :value="0" />
      </el-select>
      <el-button type="primary" @click="exportData">
        <el-icon><Download /></el-icon>
      </el-button>
    </div>

    <!-- 统计卡片 -->
    <div class="stats-bar">
      <div class="stat-item">
        <span class="stat-label">总记录</span>
        <span class="stat-value">{{ filteredRecords.length }}</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">库存</span>
        <span class="stat-value stock">{{ stockCount }}</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">已售</span>
        <span class="stat-value sold">{{ soldCount }}</span>
      </div>
    </div>

    <!-- 数据列表（卡片式） -->
    <div class="data-list">
      <div
        v-for="row in paginatedRecords"
        :key="row.id"
        class="data-card"
        :class="{ 'sold': row.status === 1, 'direct': row.code?.startsWith('[DIRECT]') }"
      >
        <div class="card-main">
          <div class="code-text">{{ formatCode(row.code) }}</div>
          <div class="card-meta">
            <el-tag :type="getStatusType(row)" size="small">
              {{ getStatusText(row) }}
            </el-tag>
            <span class="type-text">{{ row.type }}</span>
          </div>
        </div>
        <div class="card-info">
          <div class="price-line">
            <span class="cost">成本 ¥{{ row.cost }}</span>
            <span v-if="row.status === 1" class="price">售价 ¥{{ row.price }}</span>
          </div>
          <div class="time-line">{{ formatTime(row.status === 1 ? row.sold_at : row.created_at) }}</div>
        </div>
        <div class="card-actions">
          <el-button
            v-if="row.status === 1 && !row.code?.startsWith('[DIRECT]')"
            type="warning"
            size="small"
            @click="handleRestore(row)"
          >
            撤回
          </el-button>
          <el-button type="danger" size="small" link @click="handleDelete(row)">删除</el-button>
        </div>
      </div>
    </div>

    <!-- 加载更多 -->
    <div v-if="hasMore" class="load-more">
      <el-button type="primary" plain @click="loadMore">加载更多</el-button>
    </div>

    <div v-else-if="filteredRecords.length > 0" class="no-more">
      没有更多数据了
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Download, Search } from '@element-plus/icons-vue'
import { useKamiStore } from '@/stores/kami'
import { extractCodes, exportToCSV } from '@/utils/export'
import type { KamiRecord } from '@/types/kami'

const store = useKamiStore()

// 入库面板显示状态
const showImportPanel = ref(false)

// 入库表单
const importForm = ref({
  type: '骁龙副本',
  cost: 40,
})
const importText = ref('')
const extractedImportCodes = ref<string[]>([])
const importing = ref(false)

// 筛选
const searchKeyword = ref('')
const statusFilter = ref<number | null>(null)
const pageSize = ref(20)
const currentPage = ref(1)

// 计算筛选后的记录
const filteredRecords = computed(() => {
  let list = store.records

  if (searchKeyword.value) {
    const kw = searchKeyword.value.toLowerCase()
    list = list.filter((r) => r.code.toLowerCase().includes(kw))
  }

  if (statusFilter.value !== null) {
    list = list.filter((r) => r.status === statusFilter.value)
  }

  return list
})

// 分页显示的记录
const paginatedRecords = computed(() => {
  return filteredRecords.value.slice(0, currentPage.value * pageSize.value)
})

const hasMore = computed(() => {
  return paginatedRecords.value.length < filteredRecords.value.length
})

// 统计
const stockCount = computed(() => filteredRecords.value.filter(r => r.status === 0).length)
const soldCount = computed(() => filteredRecords.value.filter(r => r.status === 1).length)

// 监听导入文本变化
function onImportTextChange() {
  extractedImportCodes.value = extractCodes(importText.value)
}

// 入库
async function handleImport() {
  if (extractedImportCodes.value.length === 0) {
    ElMessage.warning('未识别到卡密')
    return
  }

  importing.value = true
  try {
    await store.importBatch(
      extractedImportCodes.value,
      importForm.value.type,
      importForm.value.cost,
      importForm.value.cost + 10 // 默认售价 = 成本 + 10
    )
    ElMessage.success(`成功入库 ${extractedImportCodes.value.length} 张`)
    importText.value = ''
    extractedImportCodes.value = []
    showImportPanel.value = false
  } catch (error) {
    ElMessage.error('入库失败')
  } finally {
    importing.value = false
  }
}

// 删除
async function handleDelete(row: KamiRecord) {
  try {
    await ElMessageBox.confirm('确定删除这条记录？', '确认删除', {
      confirmButtonText: '删除',
      cancelButtonText: '取消',
      type: 'warning',
    })
    await store.remove(row.id)
    ElMessage.success('删除成功')
  } catch {
    // 取消
  }
}

// 撤回入库
async function handleRestore(row: KamiRecord) {
  try {
    await ElMessageBox.confirm('将卡密撤回至库存？', '确认撤回', {
      confirmButtonText: '撤回',
      cancelButtonText: '取消',
      type: 'warning',
    })
    await store.restoreToStock(row.id)
    ElMessage.success('撤回成功')
  } catch {
    // 取消
  }
}

// 加载更多
function loadMore() {
  currentPage.value++
}

// 导出
function exportData() {
  try {
    exportToCSV(filteredRecords.value)
    ElMessage.success('导出成功')
  } catch (error) {
    ElMessage.error('导出失败')
  }
}

// 格式化卡密显示
function formatCode(code: string) {
  if (code.startsWith('[DIRECT]')) {
    return code.substring(8, 20) + '...'
  }
  if (code.length > 20) {
    return code.substring(0, 20) + '...'
  }
  return code
}

// 获取状态类型
function getStatusType(row: KamiRecord) {
  if (row.code?.startsWith('[DIRECT]')) return 'warning'
  if (row.status === 1) return 'info'
  return 'success'
}

// 获取状态文本
function getStatusText(row: KamiRecord) {
  if (row.code?.startsWith('[DIRECT]')) return '直售'
  if (row.status === 1) return '已售'
  return '库存'
}

function formatTime(time: string | null) {
  if (!time) return '-'
  const date = new Date(time)
  return `${date.getMonth() + 1}/${date.getDate()} ${date.getHours()}:${date.getMinutes().toString().padStart(2, '0')}`
}
</script>

<style scoped>
.data-manage {
  padding: 16px;
  max-width: 600px;
  margin: 0 auto;
  padding-bottom: 80px;
}

/* 快速入库卡片 */
.quick-import-card {
  margin-bottom: 16px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-weight: 600;
}

.import-form {
  padding-top: 8px;
}

.import-preview {
  margin-bottom: 16px;
}

/* 筛选栏 */
.filter-bar {
  display: flex;
  gap: 8px;
  margin-bottom: 12px;
}

/* 统计栏 */
.stats-bar {
  display: flex;
  justify-content: space-around;
  background: #fff;
  border-radius: 8px;
  padding: 12px;
  margin-bottom: 16px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}

.stat-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}

.stat-label {
  font-size: 12px;
  color: #909399;
}

.stat-value {
  font-size: 20px;
  font-weight: bold;
  color: #303133;
}

.stat-value.stock {
  color: #67c23a;
}

.stat-value.sold {
  color: #409eff;
}

/* 数据卡片列表 */
.data-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.data-card {
  background: #fff;
  border-radius: 12px;
  padding: 16px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  border-left: 4px solid #67c23a;
}

.data-card.sold {
  border-left-color: #909399;
  opacity: 0.9;
}

.data-card.direct {
  border-left-color: #e6a23c;
}

.card-main {
  margin-bottom: 12px;
}

.code-text {
  font-family: monospace;
  font-size: 14px;
  color: #303133;
  word-break: break-all;
  margin-bottom: 8px;
}

.card-meta {
  display: flex;
  gap: 8px;
  align-items: center;
}

.type-text {
  font-size: 12px;
  color: #909399;
}

.card-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 0;
  border-top: 1px solid #e4e7ed;
  border-bottom: 1px solid #e4e7ed;
  margin-bottom: 12px;
}

.price-line {
  display: flex;
  gap: 12px;
}

.cost {
  font-size: 13px;
  color: #f56c6c;
}

.price {
  font-size: 13px;
  color: #67c23a;
}

.time-line {
  font-size: 12px;
  color: #909399;
}

.card-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

/* 加载更多 */
.load-more {
  text-align: center;
  margin-top: 20px;
}

.no-more {
  text-align: center;
  color: #909399;
  font-size: 14px;
  margin-top: 20px;
  padding: 20px;
}

/* PC端适配 */
@media (min-width: 992px) {
  .data-manage {
    padding: 24px;
    max-width: none;
  }

  .data-list {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));
    gap: 16px;
  }

  .filter-bar {
    flex-wrap: nowrap;
  }

  .stats-bar {
    justify-content: flex-start;
    gap: 48px;
  }
}
</style>

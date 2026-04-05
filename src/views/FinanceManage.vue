<template>
  <div class="finance-manage">
    <div class="page-header">
      <h2>收支管理</h2>
      <el-button type="primary" @click="openAddDialog">
        <el-icon><Plus /></el-icon>新增记录
      </el-button>
    </div>

    <!-- 统计卡片 -->
    <div class="stats-grid">
      <div class="stat-card income">
        <span class="stat-label">总收入</span>
        <span class="stat-value">¥{{ stats.total_income }}</span>
      </div>
      <div class="stat-card expense">
        <span class="stat-label">总支出</span>
        <span class="stat-value">¥{{ stats.total_expense }}</span>
      </div>
      <div class="stat-card balance">
        <span class="stat-label">结余</span>
        <span class="stat-value" :class="{ 'negative': stats.balance < 0 }">¥{{ stats.balance }}</span>
      </div>
    </div>

    <!-- 筛选栏 -->
    <div class="filter-bar">
      <el-select v-model="typeFilter" placeholder="类型" clearable style="width: 120px">
        <el-option label="收入" value="收入" />
        <el-option label="支出" value="支出" />
      </el-select>
      <el-select v-model="regionFilter" placeholder="大区" clearable style="width: 150px">
        <el-option label="踏雪无痕" value="踏雪无痕" />
        <el-option label="天命" value="天命" />
      </el-select>
      <el-date-picker
        v-model="dateRange"
        type="daterange"
        range-separator="至"
        start-placeholder="开始日期"
        end-placeholder="结束日期"
        value-format="YYYY-MM-DD"
        style="width: 240px"
      />
      <el-button @click="resetFilters">重置</el-button>
    </div>

    <!-- 数据表格 -->
    <el-table :data="filteredRecords" stripe border style="width: 100%">
      <el-table-column prop="created_at" label="日期" width="180">
        <template #default="{ row }">
          {{ formatDate(row.created_at) }}
        </template>
      </el-table-column>
      <el-table-column prop="type" label="类型" width="100" align="center">
        <template #default="{ row }">
          <el-tag :type="row.type === '收入' ? 'success' : 'danger'" size="small">
            {{ row.type }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="region" label="大区" width="120" align="center" />
      <el-table-column prop="amount" label="金额" width="120" align="right">
        <template #default="{ row }">
          <span :class="row.type === '收入' ? 'income-text' : 'expense-text'">
            {{ row.type === '收入' ? '+' : '-' }}¥{{ row.amount }}
          </span>
        </template>
      </el-table-column>
      <el-table-column prop="remark" label="备注" min-width="200" show-overflow-tooltip />
      <el-table-column label="操作" width="150" fixed="right" align="center">
        <template #default="{ row }">
          <el-button type="primary" size="small" link @click="handleEdit(row)">编辑</el-button>
          <el-button type="danger" size="small" link @click="handleDelete(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <!-- 新增/编辑弹窗 -->
    <el-dialog v-model="showDialog" :title="editingRecord ? '编辑记录' : '新增记录'" width="500px">
      <el-form :model="form" label-width="80px">
        <el-form-item label="类型">
          <el-radio-group v-model="form.type">
            <el-radio-button label="收入" />
            <el-radio-button label="支出" />
          </el-radio-group>
        </el-form-item>
        <el-form-item label="大区">
          <el-select v-model="form.region" placeholder="选择大区" style="width: 100%">
            <el-option label="踏雪无痕" value="踏雪无痕" />
            <el-option label="天命" value="天命" />
          </el-select>
        </el-form-item>
        <el-form-item label="金额">
          <el-input-number v-model="form.amount" :min="0" :precision="2" style="width: 100%" />
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="form.remark" type="textarea" :rows="3" placeholder="输入备注信息" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showDialog = false">取消</el-button>
        <el-button type="primary" @click="handleSave">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import { request } from '@/config/api'

interface FinanceRecord {
  id: string
  amount: number
  type: '收入' | '支出'
  region: string
  remark: string
  created_at: string
}

interface FinanceStats {
  total_income: number
  total_expense: number
  balance: number
}

const records = ref<FinanceRecord[]>([])
const stats = ref<FinanceStats>({
  total_income: 0,
  total_expense: 0,
  balance: 0
})

const typeFilter = ref('')
const regionFilter = ref('')
const dateRange = ref<[string, string] | null>(null)

const showDialog = ref(false)
const editingRecord = ref<FinanceRecord | null>(null)
const form = ref({
  type: '收入' as '收入' | '支出',
  region: '',
  amount: 0,
  remark: ''
})

const filteredRecords = computed(() => {
  return records.value.filter(record => {
    if (typeFilter.value && record.type !== typeFilter.value) return false
    if (regionFilter.value && record.region !== regionFilter.value) return false
    if (dateRange.value) {
      const recordDate = record.created_at?.split('T')[0] || ''
      if (recordDate < (dateRange.value[0] || '') || recordDate > (dateRange.value[1] || '')) return false
    }
    return true
  })
})

async function loadRecords() {
  try {
    const params = new URLSearchParams()
    if (typeFilter.value) params.append('type', typeFilter.value)
    if (regionFilter.value) params.append('region', regionFilter.value)
    if (dateRange.value) {
      params.append('startDate', dateRange.value[0])
      params.append('endDate', dateRange.value[1])
    }
    
    const data = await request<FinanceRecord[]>(`/api/finance?${params.toString()}`)
    records.value = data
  } catch (error) {
    ElMessage.error('加载数据失败')
  }
}

async function loadStats() {
  try {
    const params = new URLSearchParams()
    if (regionFilter.value) params.append('region', regionFilter.value)
    if (dateRange.value) {
      params.append('startDate', dateRange.value[0])
      params.append('endDate', dateRange.value[1])
    }
    
    const data = await request<FinanceStats>(`/api/finance/stats?${params.toString()}`)
    stats.value = data
  } catch (error) {
    console.error('加载统计失败:', error)
  }
}

function openAddDialog() {
  editingRecord.value = null
  form.value = {
    type: '收入',
    region: '',
    amount: 0,
    remark: ''
  }
  showDialog.value = true
}

function handleEdit(record: FinanceRecord) {
  editingRecord.value = record
  form.value = {
    type: record.type,
    region: record.region,
    amount: record.amount,
    remark: record.remark
  }
  showDialog.value = true
}

async function handleSave() {
  if (!form.value.region) {
    ElMessage.warning('请选择大区')
    return
  }
  if (form.value.amount <= 0) {
    ElMessage.warning('金额必须大于0')
    return
  }

  try {
    if (editingRecord.value) {
      await request(`/api/finance/${editingRecord.value.id}`, {
        method: 'PUT',
        body: JSON.stringify(form.value)
      })
      ElMessage.success('更新成功')
    } else {
      await request('/api/finance', {
        method: 'POST',
        body: JSON.stringify(form.value)
      })
      ElMessage.success('添加成功')
    }
    showDialog.value = false
    loadRecords()
    loadStats()
  } catch (error) {
    ElMessage.error('保存失败')
  }
}

async function handleDelete(record: FinanceRecord) {
  try {
    await ElMessageBox.confirm('确定要删除这条记录吗？', '提示', {
      type: 'warning'
    })
    await request(`/api/finance/${record.id}`, {
      method: 'DELETE'
    })
    ElMessage.success('删除成功')
    loadRecords()
    loadStats()
  } catch (error: any) {
    if (error !== 'cancel') {
      ElMessage.error('删除失败')
    }
  }
}

function resetFilters() {
  typeFilter.value = ''
  regionFilter.value = ''
  dateRange.value = null
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr)
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

watch([typeFilter, regionFilter, dateRange], () => {
  loadRecords()
  loadStats()
}, { deep: true })

onMounted(() => {
  loadRecords()
  loadStats()
})
</script>

<style scoped>
.finance-manage {
  padding: 16px;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.page-header h2 {
  margin: 0;
  font-size: 20px;
  color: #303133;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
  margin-bottom: 16px;
}

.stat-card {
  background: #fff;
  border-radius: 8px;
  padding: 16px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}

.stat-card.income {
  border-left: 4px solid #67c23a;
}

.stat-card.expense {
  border-left: 4px solid #f56c6c;
}

.stat-card.balance {
  border-left: 4px solid #409eff;
}

.stat-label {
  font-size: 14px;
  color: #909399;
}

.stat-value {
  font-size: 24px;
  font-weight: bold;
  color: #303133;
}

.stat-value.negative {
  color: #f56c6c;
}

.filter-bar {
  display: flex;
  gap: 12px;
  margin-bottom: 16px;
  flex-wrap: wrap;
}

.income-text {
  color: #67c23a;
  font-weight: 500;
}

.expense-text {
  color: #f56c6c;
  font-weight: 500;
}

@media (max-width: 768px) {
  .stats-grid {
    grid-template-columns: repeat(3, 1fr);
  }
  
  .stat-value {
    font-size: 18px;
  }
  
  .filter-bar {
    flex-direction: column;
  }
  
  .filter-bar > * {
    width: 100% !important;
  }
}
</style>

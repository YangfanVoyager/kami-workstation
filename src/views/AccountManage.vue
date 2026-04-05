<template>
  <div class="account-manage">
    <div class="page-header">
      <h2>账号管理</h2>
      <div class="header-actions">
        <el-button type="success" @click="handleDownload">
          <el-icon><Download /></el-icon>下载表格
        </el-button>
        <el-upload
          class="upload-inline"
          action="/api/accounts/import-excel"
          :headers="uploadHeaders"
          :on-success="handleUploadSuccess"
          :on-error="handleUploadError"
          :before-upload="beforeUpload"
          accept=".xlsx,.xls,.csv"
          :show-file-list="false"
        >
          <el-button type="warning">
            <el-icon><Upload /></el-icon>上传更新
          </el-button>
        </el-upload>
        <el-button type="primary" @click="openAddDialog">
          <el-icon><Plus /></el-icon>新增账号
        </el-button>
      </div>
    </div>

    <div class="stats-grid">
      <div class="stat-card">
        <span class="stat-label">总账号</span>
        <span class="stat-value">{{ stats.total }}</span>
      </div>
      <div class="stat-card stock">
        <span class="stat-label">库存</span>
        <span class="stat-value">{{ stats.stock }}</span>
      </div>
      <div class="stat-card borrowed">
        <span class="stat-label">封禁中</span>
        <span class="stat-value">{{ unlockAccounts.length }}</span>
      </div>
      <div class="stat-card cost">
        <span class="stat-label">库存成本</span>
        <span class="stat-value">¥{{ stats.total_cost }}</span>
      </div>
    </div>

    <div class="faction-grid">
      <div class="faction-item ice">
        <span class="faction-label">冰</span>
        <span class="faction-count">{{ stats.ice_count }}</span>
      </div>
      <div class="faction-item dark">
        <span class="faction-label">玄</span>
        <span class="faction-count">{{ stats.dark_count }}</span>
      </div>
      <div class="faction-item fire">
        <span class="faction-label">火</span>
        <span class="faction-count">{{ stats.fire_count }}</span>
      </div>
      <div class="faction-item poison">
        <span class="faction-label">毒</span>
        <span class="faction-count">{{ stats.poison_count }}</span>
      </div>
    </div>

    <el-card v-if="sortedUnlockAccounts.length > 0" class="unlock-card">
      <template #header>
        <div class="card-header">
          <span>解封倒计时</span>
          <el-tag type="warning" size="small">{{ sortedUnlockAccounts.length }} 个账号待解封</el-tag>
        </div>
      </template>
      <div class="unlock-list">
        <div
          v-for="account in sortedUnlockAccounts"
          :key="account.id"
          class="unlock-item"
          :class="'attr-' + (account as any).attribute"
        >
          <div class="unlock-attr" :class="'attr-' + (account as any).attribute">{{ (account as any).attribute || '?' }}</div>
          <div class="unlock-faction-text">{{ account.faction }}</div>
          <div class="unlock-info">
            <span class="unlock-name">{{ account.role_name }}</span>
            <span class="unlock-date">{{ account.unlock_date }}</span>
          </div>
          <div class="unlock-countdown" :class="getCountdownClass(account.unlock_date)">
            {{ getCountdown(account.unlock_date) }}
          </div>
        </div>
      </div>
    </el-card>

    <div class="filter-bar">
      <el-input
        v-model="searchKeyword"
        placeholder="搜索角色名/账号/借用人"
        clearable
        style="flex: 1; max-width: 200px"
        @input="loadAccounts"
      >
        <template #prefix>
          <el-icon><Search /></el-icon>
        </template>
      </el-input>
      <el-select v-model="sourceFilter" placeholder="来源" clearable style="width: 100px" @change="loadAccounts">
        <el-option label="自购" value="自购" />
        <el-option label="借用" value="借用" />
        <el-option label="赠送" value="赠送" />
        <el-option label="托管自卖" value="托管自卖" />
      </el-select>
      <el-select v-model="factionFilter" placeholder="门派" clearable style="width: 80px" @change="loadAccounts">
        <el-option label="冰" value="冰" />
        <el-option label="玄" value="玄" />
        <el-option label="火" value="火" />
        <el-option label="毒" value="毒" />
      </el-select>
      <el-select v-model="statusFilter" placeholder="状态" clearable style="width: 100px" @change="loadAccounts">
        <el-option label="库存" value="库存" />
        <el-option label="借用中" value="借用中" />
        <el-option label="已售" value="已售" />
        <el-option label="已归还" value="已归还" />
      </el-select>
    </div>

    <el-table
      :data="accounts"
      stripe
      border
      style="width: 100%"
      :max-height="tableHeight"
    >
      <el-table-column prop="role_name" label="角色名" min-width="120" fixed />
      <el-table-column prop="faction" label="门派" width="80" align="center">
        <template #default="{ row }">
          <span :class="'faction-' + row.faction">{{ row.faction || '-' }}</span>
        </template>
      </el-table-column>
      <el-table-column prop="attribute" label="属性" width="60" align="center">
        <template #default="{ row }">
          <span :class="'attr-' + (row as any).attribute">{{ (row as any).attribute || '-' }}</span>
        </template>
      </el-table-column>
      <el-table-column prop="account" label="账号" min-width="150" show-overflow-tooltip />
      <el-table-column prop="password" label="密码" width="120" show-overflow-tooltip />
      <el-table-column prop="region" label="大区" width="100" align="center" />
      <el-table-column prop="server" label="服务器" width="100" align="center" />
      <el-table-column prop="role_number" label="角色编号" width="80" align="center" />
      <el-table-column prop="super_password" label="超级密码" width="120" show-overflow-tooltip />
      <el-table-column prop="group_no" label="分组" width="70" align="center" />
      <el-table-column prop="unlock_date" label="解封时间" width="100" align="center">
        <template #default="{ row }">
          <span v-if="row.unlock_date" :class="getUnlockClass(row.unlock_date)">{{ row.unlock_date }}</span>
          <span v-else>-</span>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="200" fixed="right" align="center">
        <template #default="{ row }">
          <el-button type="primary" size="small" link @click="handleEdit(row)">编辑</el-button>
          <el-button
            v-if="row.status === '库存' && row.source === '借用'"
            type="warning"
            size="small"
            link
            @click="handleBorrow(row)"
          >借出</el-button>
          <el-button
            v-if="row.status === '借用中'"
            type="success"
            size="small"
            link
            @click="handleReturn(row)"
          >归还</el-button>
          <el-button
            v-if="row.status === '已归还'"
            type="info"
            size="small"
            link
            @click="handleReset(row)"
          >恢复</el-button>
          <el-button type="danger" size="small" link @click="handleDelete(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <div v-if="accounts.length === 0" class="empty-state">
      <el-icon size="48"><Box /></el-icon>
      <p>暂无账号数据</p>
    </div>

    <el-dialog v-model="showAddDialog" :title="editingAccount ? '编辑账号' : '新增账号'" width="600px">
      <el-form :model="form" label-width="80px">
        <el-row :gutter="12">
          <el-col :span="12">
            <el-form-item label="角色名">
              <el-input v-model="form.role_name" placeholder="输入角色名" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="门派">
              <el-select v-model="form.faction" placeholder="选择门派" style="width: 100%">
                <el-option label="少林" value="少林" />
                <el-option label="丐帮" value="丐帮" />
                <el-option label="明教" value="明教" />
                <el-option label="天山" value="天山" />
                <el-option label="峨嵋" value="峨嵋" />
                <el-option label="武当" value="武当" />
                <el-option label="逍遥" value="逍遥" />
                <el-option label="星宿" value="星宿" />
                <el-option label="天龙" value="天龙" />
                <el-option label="曼陀" value="曼陀" />
                <el-option label="慕容" value="慕容" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="12">
          <el-col :span="12">
            <el-form-item label="属性">
              <el-select v-model="form.attribute" placeholder="选择属性" style="width: 100%">
                <el-option label="冰" value="冰" />
                <el-option label="玄" value="玄" />
                <el-option label="毒" value="毒" />
                <el-option label="火" value="火" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="账号">
              <el-input v-model="form.account" placeholder="输入账号" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="12">
          <el-col :span="12">
            <el-form-item label="密码">
              <el-input v-model="form.password" placeholder="输入密码" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="手机">
              <el-input v-model="form.phone" placeholder="绑定手机" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="12">
          <el-col :span="8">
            <el-form-item label="毒抗">
              <el-input-number v-model="form.poison_resistance" :min="0" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="血量值">
              <el-input-number v-model="form.hp" :min="0" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="分组">
              <el-input v-model="form.group_no" placeholder="分组编号" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="12">
          <el-col :span="12">
            <el-form-item label="大区">
              <el-select v-model="form.region" placeholder="选择大区" style="width: 100%">
                <el-option label="怀旧二区" value="怀旧二区" />
                <el-option label="特色服大区" value="特色服大区" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="服务器">
              <el-select v-model="form.server" placeholder="选择服务器" style="width: 100%">
                <el-option label="踏雪无痕" value="踏雪无痕" />
                <el-option label="天命(89级)" value="天命(89级)" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="12">
          <el-col :span="8">
            <el-form-item label="角色编号">
              <el-input-number v-model="form.role_number" :min="1" :max="3" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="状态">
              <el-select v-model="form.status" placeholder="选择状态" style="width: 100%">
                <el-option label="库存" value="库存" />
                <el-option label="借用中" value="借用中" />
                <el-option label="已售" value="已售" />
                <el-option label="已归还" value="已归还" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="解封日期">
              <el-input v-model="form.unlock_date" placeholder="如: 0510" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="12">
          <el-col :span="12">
            <el-form-item label="超级密码">
              <el-input v-model="form.super_password" placeholder="输入超级密码" />
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
      <template #footer>
        <el-button @click="showAddDialog = false">取消</el-button>
        <el-button type="primary" @click="handleSave">保存</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="showBorrowDialog" title="借出账号" width="300px">
      <el-form-item label="借用人">
        <el-input v-model="borrowerName" placeholder="输入借用人姓名" />
      </el-form-item>
      <template #footer>
        <el-button @click="showBorrowDialog = false">取消</el-button>
        <el-button type="primary" @click="confirmBorrow">确认借出</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Search, Box, Download, Upload } from '@element-plus/icons-vue'
import { getAuthToken } from '@/config/api'
import {
  fetchAccounts,
  fetchAccountStats,
  fetchUnlockQueue,
  createAccount,
  updateAccount,
  deleteAccount,
  borrowAccount,
  returnAccount,
  resetAccount,
  type GameAccount,
  type AccountStats
} from '@/config/api'

const accounts = ref<GameAccount[]>([])
const stats = ref<AccountStats>({
  total: '0', stock: '0', borrowed: '0', sold: '0', returned: '0',
  total_cost: '0', ice_count: '0', dark_count: '0', fire_count: '0', poison_count: '0',
  bySource: []
})
const unlockAccounts = ref<GameAccount[]>([])

// 按解封时间排序的账号列表
const sortedUnlockAccounts = computed(() => {
  return [...unlockAccounts.value].sort((a, b) => {
    const getDays = (dateStr: string) => {
      if (!dateStr) return Infinity
      const now = new Date()
      const currentYear = now.getFullYear()
      const month = parseInt(dateStr.substring(0, 2))
      const day = parseInt(dateStr.substring(2, 4))
      const unlockDate = new Date(currentYear, month - 1, day)
      if (unlockDate < now) {
        unlockDate.setFullYear(currentYear + 1)
      }
      return unlockDate.getTime() - now.getTime()
    }
    return getDays(a.unlock_date) - getDays(b.unlock_date)
  })
})

const searchKeyword = ref('')
const sourceFilter = ref('')
const factionFilter = ref('')
const statusFilter = ref('')

const showAddDialog = ref(false)
const showBorrowDialog = ref(false)
const editingAccount = ref<GameAccount | null>(null)
const borrowingAccount = ref<GameAccount | null>(null)
const borrowerName = ref('')

const uploadHeaders = computed(() => ({
  Authorization: `Bearer ${getAuthToken()}`
}))

const tableHeight = computed(() => {
  return window.innerHeight - 380
})

const form = ref({
  role_name: '',
  account: '',
  password: '',
  faction: '',
  attribute: '',
  group_no: '',
  phone: '',
  status: '库存',
  unlock_date: '',
  poison_resistance: 0,
  hp: 0,
  region: '',
  server: '',
  role_number: 1,
  super_password: ''
})

async function loadAccounts() {
  try {
    accounts.value = await fetchAccounts({
      search: searchKeyword.value || undefined,
      source: sourceFilter.value || undefined,
      faction: factionFilter.value || undefined,
      status: statusFilter.value || undefined
    })
  } catch (error) {
    ElMessage.error('加载账号失败')
  }
}

async function loadStats() {
  try {
    stats.value = await fetchAccountStats()
  } catch (error) {
    console.error('加载统计失败', error)
  }
}

async function loadUnlockQueue() {
  try {
    unlockAccounts.value = await fetchUnlockQueue()
  } catch (error) {
    console.error('加载解封队列失败', error)
  }
}

function getCountdown(dateStr: string): string {
  if (!dateStr) return ''
  const now = new Date()
  const currentYear = now.getFullYear()
  const currentMonth = now.getMonth() + 1
  const currentDay = now.getDate()

  const month = parseInt(dateStr.substring(0, 2))
  const day = parseInt(dateStr.substring(2, 4))

  const unlockDate = new Date(currentYear, month - 1, day)
  if (unlockDate < now) {
    unlockDate.setFullYear(currentYear + 1)
  }

  const diffMs = unlockDate.getTime() - now.getTime()
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))
  const diffHours = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))

  if (diffDays > 0) {
    return `${diffDays}天${diffHours}小时`
  } else if (diffHours > 0) {
    return `${diffHours}小时`
  } else {
    return '即将可用'
  }
}

function getCountdownClass(dateStr: string): string {
  const countdown = getCountdown(dateStr)
  if (countdown.includes('天') && parseInt(countdown) <= 3) {
    return 'urgent'
  } else if (countdown === '即将可用') {
    return 'ready'
  }
  return ''
}

function getStatusType(status: string) {
  switch (status) {
    case '库存': return 'success'
    case '借用中': return 'warning'
    case '已售': return 'info'
    case '已归还': return ''
    default: return 'info'
  }
}

function getUnlockClass(dateStr: string): string {
  if (!dateStr) return ''
  const now = new Date()
  const currentYear = now.getFullYear()
  const month = parseInt(dateStr.substring(0, 2))
  const day = parseInt(dateStr.substring(2, 4))
  const unlockDate = new Date(currentYear, month - 1, day)
  if (unlockDate < now) {
    unlockDate.setFullYear(currentYear + 1)
  }
  const diffMs = unlockDate.getTime() - now.getTime()
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))
  if (diffDays <= 3) {
    return 'unlock-urgent'
  } else if (diffDays <= 7) {
    return 'unlock-soon'
  }
  return ''
}

function openAddDialog() {
  editingAccount.value = null
  form.value = {
    role_name: '',
    account: '',
    password: '',
    faction: '',
    attribute: '',
    group_no: '',
    phone: '',
    status: '库存',
    unlock_date: '',
    poison_resistance: 0,
    hp: 0,
    region: '',
    server: '',
    role_number: 1,
    super_password: ''
  }
  showAddDialog.value = true
}

function handleEdit(account: GameAccount) {
  editingAccount.value = account
  form.value = {
    role_name: account.role_name,
    account: account.account,
    password: account.password,
    faction: account.faction,
    attribute: account.attribute || '',
    group_no: account.group_no,
    phone: account.phone,
    status: account.status,
    unlock_date: account.unlock_date,
    poison_resistance: account.poison_resistance || 0,
    hp: account.hp || 0,
    region: account.region || '',
    server: account.server || '',
    role_number: account.role_number || 1,
    super_password: account.super_password || ''
  }
  showAddDialog.value = true
}

async function handleSave() {
  try {
    if (editingAccount.value) {
      await updateAccount(editingAccount.value.id, form.value)
      ElMessage.success('更新成功')
    } else {
      await createAccount(form.value)
      ElMessage.success('添加成功')
    }
    showAddDialog.value = false
    editingAccount.value = null
    loadAccounts()
    loadStats()
  } catch (error) {
    ElMessage.error('保存失败')
  }
}

async function handleDelete(account: GameAccount) {
  try {
    await ElMessageBox.confirm('确定删除该账号?', '确认删除', {
      confirmButtonText: '删除',
      cancelButtonText: '取消',
      type: 'warning'
    })
    await deleteAccount(account.id)
    ElMessage.success('删除成功')
    loadAccounts()
    loadStats()
  } catch {
    // 取消
  }
}

function handleBorrow(account: GameAccount) {
  borrowingAccount.value = account
  borrowerName.value = ''
  showBorrowDialog.value = true
}

async function confirmBorrow() {
  if (!borrowerName.value.trim()) {
    ElMessage.warning('请输入借用人姓名')
    return
  }
  try {
    await borrowAccount(borrowingAccount.value!.id, borrowerName.value)
    ElMessage.success('借出成功')
    showBorrowDialog.value = false
    loadAccounts()
    loadStats()
  } catch (error) {
    ElMessage.error('借出失败')
  }
}

async function handleReturn(account: GameAccount) {
  try {
    await returnAccount(account.id)
    ElMessage.success('归还成功')
    loadAccounts()
    loadStats()
  } catch (error) {
    ElMessage.error('归还失败')
  }
}

async function handleReset(account: GameAccount) {
  try {
    await resetAccount(account.id)
    ElMessage.success('已恢复为库存')
    loadAccounts()
    loadStats()
  } catch (error) {
    ElMessage.error('恢复失败')
  }
}

function handleDownload() {
  // 构建CSV内容
  const headers = ['ID', '角色名', '门派', '属性', '账号', '密码', '手机', '毒抗', '血量值', '大区', '服务器', '角色编号', '超级密码', '分组', '状态', '解封日期', '来源', '战力', '成本', '借用人', '借用日期']
  const rows = accounts.value.map(acc => [
    acc.id,
    acc.role_name,
    acc.faction,
    acc.attribute || '',
    acc.account,
    acc.password,
    acc.phone,
    acc.poison_resistance || 0,
    acc.hp || 0,
    acc.region || '',
    acc.server || '',
    acc.role_number || 1,
    acc.super_password || '',
    acc.group_no,
    acc.status,
    acc.unlock_date,
    acc.source,
    acc.power,
    acc.cost,
    acc.borrower,
    acc.borrow_date
  ])
  
  const csvContent = [headers, ...rows].map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n')
  
  // 下载文件
  const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = `账号数据_${new Date().toISOString().slice(0, 10)}.csv`
  link.click()
  URL.revokeObjectURL(link.href)
  
  ElMessage.success('下载成功')
}

function beforeUpload(file: File) {
  const isExcel = file.type === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' || 
                  file.type === 'application/vnd.ms-excel' ||
                  file.name.endsWith('.csv')
  if (!isExcel) {
    ElMessage.error('请上传 Excel 或 CSV 文件!')
    return false
  }
  return true
}

function handleUploadSuccess(response: any) {
  if (response.success) {
    ElMessage.success(`导入成功! 新增 ${response.inserted || 0} 条, 更新 ${response.updated || 0} 条`)
    loadAccounts()
    loadStats()
  } else {
    ElMessage.error(response.message || '导入失败')
  }
}

function handleUploadError(error: any) {
  ElMessage.error('上传失败: ' + (error.message || '网络错误'))
}

onMounted(() => {
  loadAccounts()
  loadStats()
  loadUnlockQueue()
})
</script>

<style scoped>
.account-manage {
  padding: 16px;
  max-width: none;
  margin: 0 auto;
  padding-bottom: 80px;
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

.header-actions {
  display: flex;
  gap: 8px;
  align-items: center;
}

.upload-inline {
  display: inline-block;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
  margin-bottom: 12px;
}

.stat-card {
  background: #fff;
  border-radius: 8px;
  padding: 12px;
  text-align: center;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}

.stat-card.stock {
  background: linear-gradient(135deg, #67c23a 0%, #85ce61 100%);
  color: #fff;
}

.stat-card.borrowed {
  background: linear-gradient(135deg, #e6a23c 0%, #ebb563 100%);
  color: #fff;
}

.stat-card.cost {
  background: linear-gradient(135deg, #409eff 0%, #66b1ff 100%);
  color: #fff;
}

.stat-label {
  display: block;
  font-size: 12px;
  opacity: 0.9;
  margin-bottom: 4px;
}

.stat-value {
  font-size: 24px;
  font-weight: bold;
}

.faction-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
  margin-bottom: 16px;
}

.faction-item {
  background: #fff;
  border-radius: 8px;
  padding: 8px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}

.faction-item.ice { border-left: 3px solid #409eff; }
.faction-item.dark { border-left: 3px solid #909399; }
.faction-item.fire { border-left: 3px solid #f56c6c; }
.faction-item.poison { border-left: 3px solid #67c23a; }

.faction-label {
  font-size: 14px;
  color: #303133;
}

.faction-count {
  font-size: 16px;
  font-weight: bold;
  color: #606266;
}

.filter-bar {
  display: flex;
  gap: 8px;
  margin-bottom: 16px;
  flex-wrap: wrap;
}

.unlock-card {
  margin-bottom: 16px;
}

.unlock-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 12px;
}

.unlock-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  background: #fff;
  border-radius: 8px;
  border: 1px solid #e4e7ed;
}

.unlock-item.attr-冰 { border-left: 3px solid #409eff; background: linear-gradient(135deg, #ecf5ff 0%, #fff 100%); }
.unlock-item.attr-玄 { border-left: 3px solid #e6a23c; background: linear-gradient(135deg, #fdf6ec 0%, #fff 100%); }
.unlock-item.attr-火 { border-left: 3px solid #f56c6c; background: linear-gradient(135deg, #fef0f0 0%, #fff 100%); }
.unlock-item.attr-毒 { border-left: 3px solid #67c23a; background: linear-gradient(135deg, #f0f9eb 0%, #fff 100%); }

.unlock-attr {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: bold;
  color: #fff;
  flex-shrink: 0;
  border: 2px solid rgba(255, 255, 255, 0.8);
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
}

.unlock-attr.attr-冰 { background: #409eff; border-color: #409eff; }
.unlock-attr.attr-玄 { background: #e6a23c; border-color: #e6a23c; }
.unlock-attr.attr-火 { background: #f56c6c; border-color: #f56c6c; }
.unlock-attr.attr-毒 { background: #67c23a; border-color: #67c23a; }

.unlock-faction-text {
  font-size: 12px;
  color: #606266;
  min-width: 40px;
  text-align: center;
}

.unlock-info {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.unlock-name {
  font-weight: 500;
  color: #303133;
}

.unlock-date {
  font-size: 12px;
  color: #909399;
}

.unlock-countdown {
  font-size: 14px;
  font-weight: 500;
  color: #606266;
}

.unlock-countdown.urgent {
  color: #e6a23c;
}

.unlock-countdown.ready {
  color: #67c23a;
}

.faction-冰 { color: #409eff; font-weight: 600; }
.faction-玄 { color: #909399; font-weight: 600; }
.faction-火 { color: #f56c6c; font-weight: 600; }
.faction-毒 { color: #67c23a; font-weight: 600; }

.attr-冰 { color: #409eff; font-weight: 600; }
.attr-玄 { color: #e6a23c; font-weight: 600; }
.attr-火 { color: #f56c6c; font-weight: 600; }
.attr-毒 { color: #67c23a; font-weight: 600; }

.unlock-urgent {
  color: #f56c6c;
  font-weight: 600;
}

.unlock-soon {
  color: #e6a23c;
  font-weight: 500;
}

.cost-text {
  color: #f56c6c;
  font-weight: 500;
}

.borrower-text {
  color: #e6a23c;
}

.empty-state {
  text-align: center;
  padding: 60px 20px;
  color: #909399;
}

.empty-state p {
  margin-top: 12px;
  font-size: 14px;
}

@media (min-width: 992px) {
  .account-manage {
    padding: 24px;
  }

  .stats-grid {
    grid-template-columns: repeat(4, 1fr);
    gap: 16px;
  }

  .filter-bar {
    flex-wrap: nowrap;
  }

  .filter-bar :deep(.el-input) {
    max-width: none;
  }
}

@media (max-width: 768px) {
  .stats-grid {
    grid-template-columns: repeat(2, 1fr);
  }

  .faction-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}
</style>

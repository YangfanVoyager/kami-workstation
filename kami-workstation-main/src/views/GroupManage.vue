<template>
  <div class="group-manage">
    <div class="page-header">
      <h2>分组管理</h2>
    </div>

    <div class="group-grid">
      <div
        v-for="group in groups"
        :key="group.group_no"
        class="group-card"
      >
        <div class="group-header">
          <span class="group-name">第 {{ group.group_no }} 组</span>
          <span class="group-count">{{ group.count }} 账号</span>
        </div>
        <div class="account-grid">
          <div
            v-for="(account, index) in getGroupAccounts(group)"
            :key="account.id"
            class="account-card"
            :class="['attr-' + (account.attribute || 'unknown'), { 'dragging': dragId === account.id, 'empty': !account.id }]"
            draggable="true"
            @dragstart="handleDragStart($event, group, index)"
            @dragover.prevent="handleDragOver($event, index)"
            @drop="handleDrop($event, group, index)"
            @dragend="handleDragEnd"
            @click="openEditDialog(account)"
          >
            <template v-if="account.id">
              <div class="position-badge">{{ index + 1 }}</div>
              <div class="account-attr" :class="'attr-' + (account.attribute || 'unknown')">
                {{ account.attribute || '?' }}
              </div>
              <div class="account-faction">{{ account.faction }}</div>
              <div class="account-name">{{ account.role_name }}</div>
              <div class="account-info">
                <span class="poison-res" v-if="account.poison_resistance">毒抗: {{ account.poison_resistance }}</span>
              </div>
              <div class="account-status" v-if="account.status !== '库存'">
                {{ account.status }}
              </div>
              <div class="banned-overlay" v-if="account.unlock_date">
                <el-icon size="48" color="#f56c6c"><CircleCloseFilled /></el-icon>
                <span class="banned-text">封禁中</span>
              </div>
            </template>
            <template v-else>
              <div class="empty-slot">
                <el-icon size="24"><Plus /></el-icon>
              </div>
            </template>
          </div>
        </div>
      </div>
    </div>

    <div v-if="groups.length === 0" class="empty-state">
      <el-icon size="48"><Grid /></el-icon>
      <p>暂无分组数据</p>
    </div>

    <el-dialog v-model="showEditDialog" title="编辑角色" width="600px">
      <el-form :model="editForm" label-width="80px">
        <el-form-item label="角色名">
          <el-input v-model="editForm.role_name" placeholder="输入角色名" />
        </el-form-item>
        <el-row :gutter="12">
          <el-col :span="12">
            <el-form-item label="门派">
              <el-select v-model="editForm.faction" placeholder="选择门派" style="width: 100%">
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
          <el-col :span="12">
            <el-form-item label="属性">
              <el-select v-model="editForm.attribute" placeholder="选择属性" style="width: 100%">
                <el-option label="冰" value="冰" />
                <el-option label="玄" value="玄" />
                <el-option label="毒" value="毒" />
                <el-option label="火" value="火" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="12">
          <el-col :span="12">
            <el-form-item label="毒抗">
              <el-input-number v-model="editForm.poison_resistance" :min="0" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="血量值">
              <el-input-number v-model="editForm.hp" :min="0" style="width: 100%" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="12">
          <el-col :span="12">
            <el-form-item label="大区">
              <el-select v-model="editForm.region" placeholder="选择大区" style="width: 100%">
                <el-option label="怀旧二区" value="怀旧二区" />
                <el-option label="特色服大区" value="特色服大区" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="服务器">
              <el-select v-model="editForm.server" placeholder="选择服务器" style="width: 100%">
                <el-option label="踏雪无痕" value="踏雪无痕" />
                <el-option label="天命(89级)" value="天命(89级)" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="12">
          <el-col :span="8">
            <el-form-item label="分组">
              <el-input v-model="editForm.group_no" placeholder="分组编号" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="角色编号">
              <el-input-number v-model="editForm.role_number" :min="1" :max="3" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="状态">
              <el-select v-model="editForm.status" placeholder="选择状态" style="width: 100%">
                <el-option label="库存" value="库存" />
                <el-option label="借用中" value="借用中" />
                <el-option label="已售" value="已售" />
                <el-option label="已归还" value="已归还" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="12">
          <el-col :span="12">
            <el-form-item label="账号">
              <el-input v-model="editForm.account" placeholder="输入账号" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="密码">
              <el-input v-model="editForm.password" placeholder="输入密码" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="12">
          <el-col :span="12">
            <el-form-item label="超级密码">
              <el-input v-model="editForm.super_password" placeholder="输入超级密码" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="解封日期">
              <el-input v-model="editForm.unlock_date" placeholder="如: 0510" />
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
      <template #footer>
        <el-button @click="showEditDialog = false">取消</el-button>
        <el-button type="primary" @click="handleSave">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { Grid, Plus, CircleCloseFilled } from '@element-plus/icons-vue'
import { fetchGroupStats, updatePositions, updateAccount, type GroupStat, type AccountItem } from '@/config/api'

const groups = ref<GroupStat[]>([])
const dragId = ref<string | null>(null)
const dragSourceGroup = ref<GroupStat | null>(null)
const dragSourceIndex = ref<number>(0)
const showEditDialog = ref(false)
const editForm = ref<Partial<AccountItem>>({})

function getGroupAccounts(group: GroupStat): AccountItem[] {
  const accounts = group.accounts || []
  const result: AccountItem[] = accounts.slice(0, 6)

  while (result.length < 6) {
    result.push({})
  }

  return result
}

function handleDragStart(event: DragEvent, group: GroupStat, index: number) {
  const account = group.accounts[index]
  if (!account || !account.id) {
    event.preventDefault()
    return
  }
  dragId.value = account.id
  dragSourceGroup.value = group
  dragSourceIndex.value = index
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'move'
  }
}

function handleDragOver(event: DragEvent, index: number) {
  event.preventDefault()
}

function handleDrop(event: DragEvent, targetGroup: GroupStat, targetIndex: number) {
  event.preventDefault()

  if (!dragId.value || !dragSourceGroup.value) return

  const sourceGroup = dragSourceGroup.value
  const sourceIndex = dragSourceIndex.value

  if (sourceGroup.group_no === targetGroup.group_no) {
    const accounts = sourceGroup.accounts
    const [moved] = accounts.splice(sourceIndex, 1)
    if (moved) {
      accounts.splice(targetIndex, 0, moved)
      sourceGroup.accounts = accounts.map((acc, i) => ({ ...acc, position: i }))
      savePositions(sourceGroup)
    }
  } else {
    const sourceAccounts = sourceGroup.accounts
    const targetAccounts = targetGroup.accounts

    const [moved] = sourceAccounts.splice(sourceIndex, 1)
    if (moved) {
      moved.group_no = targetGroup.group_no
      targetAccounts.splice(targetIndex, 0, moved)

      sourceGroup.accounts = sourceAccounts.map((acc, i) => ({ ...acc, position: i }))
      targetGroup.accounts = targetAccounts.map((acc, i) => ({ ...acc, position: i }))

      savePositions(sourceGroup)
      savePositions(targetGroup, targetGroup.group_no)
    }
  }

  dragId.value = null
  dragSourceGroup.value = null
}

function handleDragEnd() {
  dragId.value = null
  dragSourceGroup.value = null
}

async function savePositions(group: GroupStat, groupNo?: string) {
  const positions = group.accounts
    .filter(acc => acc.id)
    .map((acc, index) => ({
      id: acc.id!,
      position: index
    }))

  if (positions.length > 0) {
    try {
      await updatePositions(positions, groupNo)
    } catch (error) {
      ElMessage.error('保存位置失败')
    }
  }
}

function openEditDialog(account: AccountItem) {
  if (!account.id) return
  editForm.value = { ...account }
  showEditDialog.value = true
}

async function handleSave() {
  if (!editForm.value.id) return

  try {
    await updateAccount(editForm.value.id, editForm.value)
    ElMessage.success('保存成功')
    showEditDialog.value = false
    loadGroups()
  } catch (error) {
    ElMessage.error('保存失败')
  }
}

async function loadGroups() {
  try {
    groups.value = await fetchGroupStats()
  } catch (error) {
    ElMessage.error('加载分组失败')
  }
}

onMounted(() => {
  loadGroups()
})
</script>

<style scoped>
.group-manage {
  padding: 16px;
  max-width: none;
  margin: 0 auto;
  padding-bottom: 80px;
}

.page-header {
  margin-bottom: 20px;
}

.page-header h2 {
  margin: 0;
  font-size: 20px;
  color: #303133;
}

.group-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 20px;
}

.group-card {
  background: #fff;
  border-radius: 12px;
  padding: 16px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
}

.group-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
  padding-bottom: 12px;
  border-bottom: 2px solid #f0f0f0;
}

.group-name {
  font-size: 18px;
  font-weight: 600;
  color: #303133;
}

.group-count {
  font-size: 14px;
  color: #909399;
}

.account-grid {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 12px;
}

.account-card {
  position: relative;
  border-radius: 10px;
  padding: 16px 12px;
  text-align: center;
  background: #f5f7fa;
  border: 2px solid transparent;
  transition: transform 0.2s, box-shadow 0.2s, opacity 0.2s;
  cursor: pointer;
}

.account-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.account-card.dragging {
  opacity: 0.5;
}

.account-card.empty {
  background: #fafafa;
  border: 2px dashed #dcdfe6;
  cursor: default;
}

.account-card.empty:hover {
  transform: none;
  box-shadow: none;
}

.account-card.attr-冰 {
  border-color: #409eff;
  background: linear-gradient(135deg, #ecf5ff 0%, #d9ecff 100%);
}

.account-card.attr-玄 {
  border-color: #e6a23c;
  background: linear-gradient(135deg, #fdf6ec 0%, #faecd8 100%);
}

.account-card.attr-火 {
  border-color: #f56c6c;
  background: linear-gradient(135deg, #fef0f0 0%, #fde2e2 100%);
}

.account-card.attr-毒 {
  border-color: #67c23a;
  background: linear-gradient(135deg, #f0f9eb 0%, #e1f3d8 100%);
}

.position-badge {
  position: absolute;
  top: 4px;
  left: 4px;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: rgba(0, 0, 0, 0.3);
  color: #fff;
  font-size: 11px;
  font-weight: bold;
  display: flex;
  align-items: center;
  justify-content: center;
}

.account-attr {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 8px;
  font-size: 11px;
  font-weight: bold;
  color: #333;
  border: 2px solid rgba(255, 255, 255, 0.8);
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
}

.account-attr.冰 { background: #409eff; border-color: #409eff; color: #fff; }
.account-attr.玄 { background: #e6a23c; border-color: #e6a23c; color: #fff; }
.account-attr.火 { background: #f56c6c; border-color: #f56c6c; color: #fff; }
.account-attr.毒 { background: #67c23a; border-color: #67c23a; color: #fff; }
.account-attr.unknown { background: #c0c4cc; border-color: #c0c4cc; color: #fff; }

.account-faction {
  font-size: 12px;
  color: #303133;
  margin-bottom: 4px;
}

.account-name {
  font-size: 14px;
  font-weight: 500;
  color: #303133;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.account-info {
  font-size: 11px;
  color: #909399;
  margin-top: 4px;
}

.poison-res {
  color: #67c23a;
}

.account-status {
  position: absolute;
  top: 4px;
  right: 4px;
  font-size: 10px;
  background: #e6a23c;
  color: #fff;
  padding: 2px 6px;
  border-radius: 4px;
}

.banned-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(255, 255, 255, 0.85);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border-radius: 10px;
  z-index: 10;
}

.banned-text {
  font-size: 14px;
  font-weight: bold;
  color: #f56c6c;
  margin-top: 4px;
}

.empty-slot {
  color: #c0c4cc;
  padding: 20px 0;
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

@media (max-width: 768px) {
  .group-grid {
    grid-template-columns: 1fr;
  }

  .account-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}
</style>

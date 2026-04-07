<template>
  <div class="user-manage">
    <div class="page-header">
      <h2>用户管理</h2>
      <el-button type="primary" @click="showAddDialog = true">
        <el-icon><Plus /></el-icon>
        添加用户
      </el-button>
    </div>

    <el-card>
      <el-table :data="users" v-loading="loading">
        <el-table-column prop="username" label="用户名" />
        <el-table-column prop="role" label="角色" width="120">
          <template #default="{ row }">
            <el-tag :type="getRoleType(row.role)">{{ getRoleText(row.role) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="created_at" label="创建时间" width="180">
          <template #default="{ row }">
            {{ formatTime(row.created_at) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" size="small" link @click="editRole(row)">
              修改角色
            </el-button>
            <el-button
              type="danger"
              size="small"
              link
              :disabled="row.id === currentUser?.id"
              @click="handleDelete(row)"
            >
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="showAddDialog" title="添加用户" width="400px">
      <el-form :model="addForm" label-position="top">
        <el-form-item label="用户名" required>
          <el-input v-model="addForm.username" placeholder="请输入用户名" />
        </el-form-item>
        <el-form-item label="密码" required>
          <el-input
            v-model="addForm.password"
            type="password"
            placeholder="请输入密码"
            show-password
          />
        </el-form-item>
        <el-form-item label="角色">
          <el-select v-model="addForm.role" style="width: 100%">
            <el-option label="操作员" value="operator" />
            <el-option label="查看者" value="viewer" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showAddDialog = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="handleAdd">确定</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="showRoleDialog" title="修改角色" width="400px">
      <el-form label-position="top">
        <el-form-item label="用户名">
          <el-input :model-value="selectedUser?.username" disabled />
        </el-form-item>
        <el-form-item label="角色">
          <el-select v-model="newRole" style="width: 100%">
            <el-option label="管理员" value="admin" />
            <el-option label="操作员" value="operator" />
            <el-option label="查看者" value="viewer" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showRoleDialog = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="handleUpdateRole">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import { storeToRefs } from 'pinia'
import { useAuthStore } from '@/stores/auth'
import { getUsers, updateUserRole, deleteUser, register } from '@/config/api'
import type { AuthUser } from '@/config/api'

interface User extends AuthUser {
  created_at: string
}

const authStore = useAuthStore()
const { user: currentUser } = storeToRefs(authStore)

const users = ref<User[]>([])
const loading = ref(false)
const showAddDialog = ref(false)
const showRoleDialog = ref(false)
const submitting = ref(false)
const selectedUser = ref<User | null>(null)
const newRole = ref<'admin' | 'operator' | 'viewer'>('operator')

const addForm = reactive({
  username: '',
  password: '',
  role: 'operator' as 'operator' | 'viewer',
})

async function loadUsers() {
  loading.value = true
  try {
    const response = await getUsers()
    users.value = response.users as unknown as User[]
  } catch (error: any) {
    ElMessage.error(error.message || '加载用户列表失败')
  } finally {
    loading.value = false
  }
}

async function handleAdd() {
  if (!addForm.username || !addForm.password) {
    ElMessage.warning('请填写完整信息')
    return
  }

  submitting.value = true
  try {
    await register(addForm.username, addForm.password, addForm.role)
    ElMessage.success('添加成功')
    showAddDialog.value = false
    addForm.username = ''
    addForm.password = ''
    addForm.role = 'operator'
    await loadUsers()
  } catch (error: any) {
    ElMessage.error(error.message || '添加失败')
  } finally {
    submitting.value = false
  }
}

function editRole(user: User) {
  selectedUser.value = user
  newRole.value = user.role
  showRoleDialog.value = true
}

async function handleUpdateRole() {
  if (!selectedUser.value) return

  submitting.value = true
  try {
    await updateUserRole(selectedUser.value.id, newRole.value)
    ElMessage.success('更新成功')
    showRoleDialog.value = false
    await loadUsers()
  } catch (error: any) {
    ElMessage.error(error.message || '更新失败')
  } finally {
    submitting.value = false
  }
}

async function handleDelete(user: User) {
  try {
    await ElMessageBox.confirm(`确定删除用户 "${user.username}" 吗？`, '确认删除', {
      type: 'warning',
    })
    await deleteUser(user.id)
    ElMessage.success('删除成功')
    await loadUsers()
  } catch (error: any) {
    if (error !== 'cancel') {
      ElMessage.error(error.message || '删除失败')
    }
  }
}

function getRoleType(role: string) {
  switch (role) {
    case 'admin':
      return 'danger'
    case 'operator':
      return 'success'
    case 'viewer':
      return 'info'
    default:
      return 'info'
  }
}

function getRoleText(role: string) {
  switch (role) {
    case 'admin':
      return '管理员'
    case 'operator':
      return '操作员'
    case 'viewer':
      return '查看者'
    default:
      return role
  }
}

function formatTime(time: string) {
  if (!time) return '-'
  const date = new Date(time)
  return `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}-${date.getDate().toString().padStart(2, '0')} ${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`
}

onMounted(() => {
  loadUsers()
})
</script>

<style scoped>
.user-manage {
  padding: 16px;
  max-width: 800px;
  margin: 0 auto;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.page-header h2 {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
}

@media (min-width: 992px) {
  .user-manage {
    padding: 24px;
  }

  .page-header h2 {
    font-size: 20px;
  }
}
</style>

<template>
  <div class="app-layout">
    <!-- 主内容区 -->
    <main class="main-content" :class="{ 'with-sidebar': !isMobile }">
      <router-view v-slot="{ Component }">
        <transition name="fade" mode="out-in">
          <component :is="Component" />
        </transition>
      </router-view>
    </main>

    <!-- 移动端底部导航栏 -->
    <nav v-if="isMobile" class="bottom-nav">
      <router-link
        to="/kami/workbench"
        class="nav-item"
        :class="{ active: $route.path === '/kami/workbench' }"
      >
        <el-icon size="24"><Goods /></el-icon>
        <span>售卡</span>
      </router-link>
      <router-link
        to="/kami/profit"
        class="nav-item"
        :class="{ active: $route.path === '/kami/profit' }"
      >
        <el-icon size="24"><Money /></el-icon>
        <span>利润分析</span>
      </router-link>
      <router-link
        to="/kami/manage"
        class="nav-item"
        :class="{ active: $route.path === '/kami/manage' }"
      >
        <el-icon size="24"><Box /></el-icon>
        <span>数据管理</span>
      </router-link>
    </nav>

    <!-- PC端侧边栏 -->
    <aside v-else class="sidebar">
      <div class="logo">
        <el-icon size="28"><Goods /></el-icon>
        <span>冬瓜工作站</span>
      </div>

      <el-menu
        :default-active="$route.path"
        :collapse="false"
        :router="true"
        class="nav-menu"
        background-color="#001529"
        text-color="#bfcbd9"
        active-text-color="#409EFF"
      >
        <el-menu-item index="/">
          <el-icon><HomeFilled /></el-icon>
          <span>首页</span>
        </el-menu-item>

        <el-sub-menu index="kami">
          <template #title>
            <el-icon><Goods /></el-icon>
            <span>售卡管理</span>
          </template>
          <el-menu-item index="/kami/workbench">
            <el-icon><Lightning /></el-icon>
            <span>工作台</span>
          </el-menu-item>
          <el-menu-item index="/kami/profit">
            <el-icon><Money /></el-icon>
            <span>利润分析</span>
          </el-menu-item>
          <el-menu-item index="/kami/manage">
            <el-icon><Box /></el-icon>
            <span>数据管理</span>
          </el-menu-item>
        </el-sub-menu>

        <el-sub-menu index="game">
          <template #title>
            <el-icon><Grid /></el-icon>
            <span>副本管理</span>
          </template>
          <el-menu-item index="/game/accounts">
            <el-icon><Key /></el-icon>
            <span>账号管理</span>
          </el-menu-item>
          <el-menu-item index="/game/groups">
            <el-icon><Grid /></el-icon>
            <span>分组管理</span>
          </el-menu-item>
          <el-menu-item index="/game/finance">
            <el-icon><Money /></el-icon>
            <span>收支管理</span>
          </el-menu-item>
        </el-sub-menu>

        <el-menu-item v-if="authStore.isAdmin" index="/users">
          <el-icon><User /></el-icon>
          <span>用户管理</span>
        </el-menu-item>
      </el-menu>

      <div class="user-info">
        <div class="user-avatar">
          <el-icon size="20"><UserFilled /></el-icon>
        </div>
        <div class="user-details">
          <span class="username">{{ authStore.user?.username }}</span>
          <span class="role">{{ getRoleText(authStore.user?.role) }}</span>
        </div>
        <el-button type="danger" size="small" @click="handleLogout">
          <el-icon size="16"><SwitchButton /></el-icon>
        </el-button>
      </div>
    </aside>

    <!-- 退出确认弹窗 -->
    <el-dialog v-model="showLogoutConfirm" title="确认退出" width="300px" :show-close="false">
      <p>确定要退出登录吗？</p>
      <template #footer>
        <el-button @click="showLogoutConfirm = false">取消</el-button>
        <el-button type="primary" @click="confirmLogout">确定</el-button>
      </template>
    </el-dialog>

    <!-- 全局加载动画 -->
    <LoadingOverlay :loading="store.loading" />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import {
  Lightning,
  Box,
  User,
  UserFilled,
  SwitchButton,
  Money,
  Key,
  Goods,
  Grid,
  HomeFilled,
} from '@element-plus/icons-vue'
import { useKamiStore } from '@/stores/kami'
import { useAuthStore } from '@/stores/auth'
import LoadingOverlay from '@/components/LoadingOverlay.vue'

const router = useRouter()
const store = useKamiStore()
const authStore = useAuthStore()
const isMobile = ref(false)
const showLogoutConfirm = ref(false)

function checkMobile() {
  isMobile.value = window.innerWidth < 992
}

function getRoleText(role?: string) {
  switch (role) {
    case 'admin':
      return '管理员'
    case 'operator':
      return '操作员'
    case 'viewer':
      return '查看者'
    default:
      return role || ''
  }
}

function handleLogout() {
  showLogoutConfirm.value = true
}

function confirmLogout() {
  authStore.logout()
  showLogoutConfirm.value = false
  router.push('/login')
}

onMounted(() => {
  checkMobile()
  window.addEventListener('resize', checkMobile)
  authStore.initialize()
})

onUnmounted(() => {
  window.removeEventListener('resize', checkMobile)
})
</script>

<style scoped>
.app-layout {
  min-height: 100vh;
  display: flex;
  flex-direction: row;
}

.main-content {
  flex: 1;
  background: #f5f7fa;
  padding-bottom: 70px;
  overflow-y: auto;
  min-height: 100vh;
  transition: margin-left 0.3s ease;
}

.bottom-nav {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  height: 60px;
  background: #fff;
  box-shadow: 0 -2px 10px rgba(0, 0, 0, 0.1);
  display: flex;
  justify-content: space-around;
  align-items: center;
  z-index: 100;
}

.nav-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  color: #909399;
  text-decoration: none;
  font-size: 12px;
  padding: 8px 16px;
  transition: color 0.3s;
}

.nav-item.active {
  color: #409eff;
}

.sidebar {
  width: 200px;
  background: #001529;
  box-shadow: 2px 0 8px rgba(0, 0, 0, 0.15);
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  height: 100vh;
  position: fixed;
  left: 0;
  top: 0;
  z-index: 1000;
}

.main-content.with-sidebar {
  margin-left: 200px;
  padding-bottom: 0;
}

.logo {
  height: 64px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  color: #fff;
  font-size: 18px;
  font-weight: 600;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.nav-menu {
  flex: 1;
  border-right: none;
}

.nav-menu:not(.el-menu--collapse) {
  width: 200px;
}

:deep(.el-sub-menu__title) {
  padding-left: 20px !important;
}

:deep(.el-menu-item) {
  padding-left: 48px !important;
}

.user-info {
  padding: 16px;
  display: flex;
  align-items: center;
  gap: 12px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(0, 0, 0, 0.2);
}

.user-avatar {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: #409eff;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
}

.user-details {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.username {
  color: #fff;
  font-size: 14px;
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.role {
  color: #909399;
  font-size: 12px;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

@media (min-width: 992px) {
  .app-layout {
    flex-direction: row;
  }

  .main-content {
    padding-bottom: 0;
    margin-left: 200px;
  }
}
</style>

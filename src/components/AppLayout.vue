<template>
  <div class="app-layout">
    <!-- 主内容区 -->
    <main class="main-content">
      <router-view v-slot="{ Component }">
        <transition name="fade" mode="out-in">
          <component :is="Component" />
        </transition>
      </router-view>
    </main>

    <!-- 移动端底部导航栏 -->
    <nav v-if="isMobile" class="bottom-nav">
      <router-link to="/" class="nav-item" :class="{ active: $route.path === '/' }">
        <el-icon size="24"><Lightning /></el-icon>
        <span>工作台</span>
      </router-link>
      <router-link to="/dashboard" class="nav-item" :class="{ active: $route.path === '/dashboard' }">
        <el-icon size="24"><TrendCharts /></el-icon>
        <span>数据</span>
      </router-link>
      <router-link to="/manage" class="nav-item" :class="{ active: $route.path === '/manage' }">
        <el-icon size="24"><Box /></el-icon>
        <span>管理</span>
      </router-link>
    </nav>

    <!-- PC端侧边栏 -->
    <aside v-else class="sidebar">
      <div class="logo">
        <el-icon size="28"><Box /></el-icon>
        <span>卡密工作站</span>
      </div>
      <el-menu
        :default-active="$route.path"
        router
        class="nav-menu"
        background-color="#001529"
        text-color="#bfcbd9"
        active-text-color="#409EFF"
      >
        <el-menu-item index="/">
          <el-icon><Lightning /></el-icon>
          <span>工作台</span>
        </el-menu-item>
        <el-menu-item index="/dashboard">
          <el-icon><TrendCharts /></el-icon>
          <span>数据报表</span>
        </el-menu-item>
        <el-menu-item index="/manage">
          <el-icon><Box /></el-icon>
          <span>数据管理</span>
        </el-menu-item>
      </el-menu>
    </aside>

    <!-- 全局加载动画 -->
    <LoadingOverlay :loading="store.loading" />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { Lightning, TrendCharts, Box } from '@element-plus/icons-vue'
import { useKamiStore } from '@/stores/kami'
import LoadingOverlay from '@/components/LoadingOverlay.vue'

const store = useKamiStore()
const isMobile = ref(false)

function checkMobile() {
  isMobile.value = window.innerWidth < 992
}

onMounted(() => {
  checkMobile()
  window.addEventListener('resize', checkMobile)
})

onUnmounted(() => {
  window.removeEventListener('resize', checkMobile)
})
</script>

<style scoped>
.app-layout {
  min-height: 100vh;
  display: flex;
}

/* 移动端布局 */
.main-content {
  flex: 1;
  background: #f5f7fa;
  padding-bottom: 70px; /* 为底部导航留空间 */
  overflow-y: auto;
  min-height: 100vh;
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
  padding: 8px 24px;
  transition: color 0.3s;
}

.nav-item.active {
  color: #409EFF;
}

/* PC端侧边栏 */
.sidebar {
  width: 200px;
  background: #001529;
  box-shadow: 2px 0 8px rgba(0, 0, 0, 0.15);
  flex-shrink: 0;
}

.sidebar .main-content {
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
  border-right: none;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

/* PC端适配 */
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

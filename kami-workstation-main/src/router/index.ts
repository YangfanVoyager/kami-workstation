import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import AppLayout from '@/components/AppLayout.vue'
import WorkBench from '@/views/WorkBench.vue'
import DataManage from '@/views/DataManage.vue'
import ProfitReport from '@/views/ProfitReport.vue'
import AccountManage from '@/views/AccountManage.vue'
import GroupManage from '@/views/GroupManage.vue'
import FinanceManage from '@/views/FinanceManage.vue'
import HomePage from '@/views/HomePage.vue'
import Login from '@/views/Login.vue'
import UserManage from '../views/UserManage.vue'
import { useAuthStore } from '@/stores/auth'

const routes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'login',
    component: Login,
    meta: { requiresAuth: false },
  },
  {
    path: '/',
    component: AppLayout,
    meta: { requiresAuth: true },
    children: [
      {
        path: '',
        name: 'home',
        component: HomePage,
      },
    ],
  },
  {
    path: '/kami',
    component: AppLayout,
    meta: { requiresAuth: true },
    children: [
      {
        path: '',
        redirect: '/kami/workbench',
      },
      {
        path: 'workbench',
        name: 'workbench',
        component: WorkBench,
      },
      {
        path: 'profit',
        name: 'profit',
        component: ProfitReport,
      },
      {
        path: 'manage',
        name: 'manage',
        component: DataManage,
      },
    ],
  },
  {
    path: '/game',
    component: AppLayout,
    meta: { requiresAuth: true },
    children: [
      {
        path: '',
        redirect: '/game/accounts',
      },
      {
        path: 'accounts',
        name: 'accounts',
        component: AccountManage,
      },
      {
        path: 'groups',
        name: 'groups',
        component: GroupManage,
      },
      {
        path: 'finance',
        name: 'finance',
        component: FinanceManage,
      },
    ],
  },
  {
    path: '/users',
    component: AppLayout,
    meta: { requiresAuth: true, requiresAdmin: true },
    children: [
      {
        path: '',
        name: 'users',
        component: UserManage,
      },
    ],
  },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
})

router.beforeEach(async (to, from, next) => {
  const authStore = useAuthStore()

  if (!authStore.initialized) {
    await authStore.initialize()
  }

  if (to.meta.requiresAuth !== false && !authStore.isLoggedIn) {
    next({ name: 'login', query: { redirect: to.fullPath } })
    return
  }

  if (to.meta.requiresAdmin && !authStore.isAdmin) {
    next({ name: 'workbench' })
    return
  }

  if (to.name === 'login' && authStore.isLoggedIn) {
    next({ name: 'workbench' })
    return
  }

  next()
})

export default router

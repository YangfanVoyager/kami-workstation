import { createRouter, createWebHistory } from 'vue-router'
import AppLayout from '@/components/AppLayout.vue'
import WorkBench from '@/views/WorkBench.vue'
import Dashboard from '@/views/Dashboard.vue'
import DataManage from '@/views/DataManage.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      component: AppLayout,
      children: [
        {
          path: '',
          name: 'workbench',
          component: WorkBench,
        },
        {
          path: 'dashboard',
          name: 'dashboard',
          component: Dashboard,
        },
        {
          path: 'manage',
          name: 'manage',
          component: DataManage,
        },
      ],
    },
  ],
})

export default router

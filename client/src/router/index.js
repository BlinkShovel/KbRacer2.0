import { createRouter, createWebHistory } from 'vue-router'

const routes = [
  // 用户端路由
  {
    path: '/',
    name: 'TrackDetail',
    component: () => import('../views/public/TrackDetail.vue')
  },
  {
    path: '/car/:recordId',
    name: 'CarDetail',
    component: () => import('../views/public/CarDetail.vue')
  },

  // 管理端 - 登录
  {
    path: '/admin/login',
    name: 'Login',
    component: () => import('../views/admin/Login.vue'),
    meta: { title: '登录' }
  },

  // 管理端 - 主布局
  {
    path: '/admin',
    component: () => import('../layouts/AdminLayout.vue'),
    meta: { requiresAuth: true },
    children: [
      {
        path: '',
        name: 'Dashboard',
        component: () => import('../views/admin/Dashboard.vue'),
        meta: { title: '仪表盘' }
      },
      {
        path: 'tracks',
        name: 'Tracks',
        component: () => import('../views/admin/Tracks.vue'),
        meta: { title: '赛道管理' }
      },
      {
        path: 'tracks/new',
        name: 'TrackNew',
        component: () => import('../views/admin/TrackEdit.vue'),
        meta: { title: '新增赛道' }
      },
      {
        path: 'tracks/:id/edit',
        name: 'TrackEdit',
        component: () => import('../views/admin/TrackEdit.vue'),
        meta: { title: '编辑赛道' }
      },
      {
        path: 'tracks/:id/columns',
        name: 'ColumnConfig',
        component: () => import('../views/admin/ColumnConfig.vue'),
        meta: { title: '表头配置' }
      },
      {
        path: 'records',
        name: 'Records',
        component: () => import('../views/admin/Records.vue'),
        meta: { title: '记录管理' }
      },
      {
        path: 'records/new',
        name: 'RecordNew',
        component: () => import('../views/admin/RecordEdit.vue'),
        meta: { title: '新增记录' }
      },
      {
        path: 'records/:id/edit',
        name: 'RecordEdit',
        component: () => import('../views/admin/RecordEdit.vue'),
        meta: { title: '编辑记录' }
      },
      {
        path: 'import',
        name: 'Import',
        component: () => import('../views/admin/Import.vue'),
        meta: { title: '数据导入' }
      },
      {
        path: 'images',
        name: 'Images',
        component: () => import('../views/admin/Images.vue'),
        meta: { title: '图片管理' }
      },
      {
        path: 'countries',
        name: 'Countries',
        component: () => import('../views/admin/Countries.vue'),
        meta: { title: '国籍管理' }
      },
      {
        path: 'users',
        name: 'Users',
        component: () => import('../views/admin/Users.vue'),
        meta: { title: '账号管理' }
      },
      {
        path: 'users/new',
        name: 'UserNew',
        component: () => import('../views/admin/UserEdit.vue'),
        meta: { title: '新增账号' }
      },
      {
        path: 'users/:id/edit',
        name: 'UserEdit',
        component: () => import('../views/admin/UserEdit.vue'),
        meta: { title: '编辑账号' }
      },
      {
        path: 'stats',
        name: 'Stats',
        component: () => import('../views/admin/Stats.vue'),
        meta: { title: '数据统计' }
      },
      {
        path: 'logs',
        name: 'Logs',
        component: () => import('../views/admin/Logs.vue'),
        meta: { title: '操作日志' }
      },
      {
        path: 'profile',
        name: 'Profile',
        component: () => import('../views/admin/Profile.vue'),
        meta: { title: '个人设置' }
      }
    ]
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

// 路由守卫
router.beforeEach((to, from, next) => {
  const token = localStorage.getItem('token')

  // 访问管理端页面（除login）需要token
  if (to.matched.some(record => record.meta.requiresAuth)) {
    if (!token) {
      next({
        path: '/admin/login',
        query: { redirect: to.fullPath }
      })
    } else {
      next()
    }
  }
  // 已登录访问login页，跳转dashboard
  else if (to.path === '/admin/login' && token) {
    next({ path: '/admin' })
  }
  else {
    next()
  }
})

export default router

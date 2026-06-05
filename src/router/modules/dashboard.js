// 控制台路由：负责首页控制台页面的路由注册
export default [
  {
    path: '/dashboard',
    name: 'Dashboard',
    component: () => import('../../views/dashboard/index.vue'),
    meta: {
      title: '控制台',
      permission: 'dashboard:view'
    }
  }
]

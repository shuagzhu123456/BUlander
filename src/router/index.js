// 全局路由：负责登录页、后台框架和路由守卫注册
import { createRouter, createWebHistory } from 'vue-router'
import Layout from '../layout/index.vue'
import { useUserStore } from '../store/modules/user'
import dashboardRoutes from './modules/dashboard'
import quickEntryRoutes from './modules/quick-entry'

const viewModules = import.meta.glob('../views/**/index.vue')
const listViewModules = import.meta.glob('../views/**/list.vue')
const fallbackView = () => import('../views/menu-placeholder/index.vue')

export const constantRoutes = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('../views/login/index.vue'),
    meta: {
      title: '登录'
    }
  },
  {
    path: '/',
    name: 'Layout',
    component: Layout,
    redirect: '/dashboard',
    children: [...dashboardRoutes, ...quickEntryRoutes],
    meta: {
      title: '首页'
    }
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes: constantRoutes,
  scrollBehavior: () => ({ top: 0 })
})

function normalizeRoutePath(path = '') {
  const value = String(path || '').trim()

  if (!value) {
    return ''
  }

  return value.startsWith('/') ? value : `/${value}`
}

function toRouteName(path = '') {
  return `Menu${normalizeRoutePath(path)
    .replace(/^\//, '')
    .split('/')
    .filter(Boolean)
    .map((item) => item.charAt(0).toUpperCase() + item.slice(1))
    .join('')}`
}

function getMenuView(path = '') {
  const routePath = normalizeRoutePath(path)
  const indexViewPath = `../views${routePath}/index.vue`
  const listViewPath = `../views${routePath}/list.vue`
  const parentRoutePath = routePath.replace(/\/list$/, '')
  const parentIndexViewPath = `../views${parentRoutePath}/index.vue`

  return viewModules[indexViewPath] || listViewModules[listViewPath] || viewModules[parentIndexViewPath] || fallbackView
}

function flatMenuRoutes(menuList = []) {
  return menuList.flatMap((item) => {
    const children = flatMenuRoutes(item.children || [])
    const path = normalizeRoutePath(item.path)

    if (!path) {
      return children
    }

    return [
      {
        path: path.replace(/^\//, ''),
        name: toRouteName(path),
        component: getMenuView(path),
        meta: {
          title: item.title || '未命名菜单',
          menuId: item.id,
          rawMenu: item.raw || item
        }
      },
      ...children
    ]
  })
}

function syncMenuRoutes(menuList = []) {
  flatMenuRoutes(menuList).forEach((routeRecord) => {
    if (router.hasRoute(routeRecord.name) || router.resolve(routeRecord.path).matched.length > 0) {
      return
    }

    router.addRoute('Layout', routeRecord)
  })
}

router.beforeEach(async (to, from, next) => {
  const userStore = useUserStore()
  const hasToken = Boolean(userStore.token)

  if (to.path === '/login') {
    if (hasToken) {
      next('/')
      return
    }

    next()
    return
  }

  if (!hasToken) {
    next(`/login?redirect=${encodeURIComponent(to.fullPath)}`)
    return
  }

  if (!userStore.hasLoadedProfile) {
    try {
      await userStore.fetchProfile()
      syncMenuRoutes(userStore.menus)

      if (to.name === undefined && to.path !== '/') {
        next({ ...to, replace: true })
        return
      }
    } catch (error) {
      userStore.logout()
      next('/login')
      return
    }
  } else {
    syncMenuRoutes(userStore.menus)
  }

  next()
})

export default router

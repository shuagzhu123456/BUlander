// 用户仓库：负责登录态、管理员资料、权限点和菜单树管理
import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { getInfoApi, loginApi, logoutApi } from '../../api/modules/auth'
import { clearAuthStorage, getToken, setAuthToken } from '../../utils/auth'

export const useUserStore = defineStore('user', () => {
  const token = ref(getToken())
  const userInfo = ref({})
  const roles = ref([])
  const permissions = ref([])
  const menus = ref([])
  const hasLoadedProfile = ref(false)

  const isLoggedIn = computed(() => Boolean(token.value))

  function setMenus(menuList = []) {
    menus.value = Array.isArray(menuList) ? menuList : []
  }

  function setSession(payload = {}) {
    token.value = payload.token || token.value || ''
    userInfo.value = payload.userInfo || {}
    roles.value = payload.roles || []
    permissions.value = payload.permissions || []
    setMenus(payload.menus)
    hasLoadedProfile.value = true
    setAuthToken(token.value)
  }

  async function login(loginForm) {
    const data = await loginApi(loginForm)
    token.value = data?.token || ''
    setAuthToken(token.value)
    await fetchProfile()
    return data
  }

  async function fetchProfile() {
    const data = await getInfoApi()
    setSession({
      ...data,
      token: token.value
    })
    return data
  }

  async function logout() {
    try {
      await logoutApi()
    } finally {
      resetState()
    }
  }

  function resetState() {
    token.value = ''
    userInfo.value = {}
    roles.value = []
    permissions.value = []
    menus.value = []
    hasLoadedProfile.value = false
    clearAuthStorage()
  }

  return {
    token,
    userInfo,
    roles,
    permissions,
    menus,
    hasLoadedProfile,
    isLoggedIn,
    setMenus,
    login,
    fetchProfile,
    logout,
    resetState
  }
})

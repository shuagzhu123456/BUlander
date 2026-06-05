// 权限工具：负责统一判断当前用户是否具备指定权限点
import { useUserStore } from '../store/modules/user'

export function hasPermission(permission) {
  if (!permission) {
    return true
  }

  const userStore = useUserStore()
  return userStore.permissions.includes(permission)
}

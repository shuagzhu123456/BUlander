// 权限指令：负责按权限点控制页面操作元素显示
import { useUserStore } from '../store/modules/user'

export default {
/**
 * 挂载函数，用于检查用户权限并控制元素的显示
 * @param {HTMLElement} el - 需要操作的DOM元素
 * @param {Object} binding - Vue的绑定对象，包含权限信息
 */
  mounted(el, binding) {
  // 获取用户状态管理store
    const userStore = useUserStore()
  // 处理权限值，确保为数组格式
  // 如果传入的是数组则直接使用，否则转换为单元素数组
    const requiredPermissions = Array.isArray(binding.value)
      ? binding.value
      : [binding.value]

  // 如果没有需要检查的权限，则直接返回
    if (!requiredPermissions.length) {
      return
    }

    const hasMatchedPermission = requiredPermissions.some((permission) =>
      userStore.permissions.includes(permission)
    )

    if (!hasMatchedPermission) {
      el.parentNode?.removeChild(el)
    }
  }
}

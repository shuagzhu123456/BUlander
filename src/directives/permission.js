// 权限指令：负责按权限点控制页面操作元素显示
import { useUserStore } from '../store/modules/user'

export default {
  mounted(el, binding) {
    const userStore = useUserStore()
    const requiredPermissions = Array.isArray(binding.value)
      ? binding.value
      : [binding.value]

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

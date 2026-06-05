<script setup>
// 菜单占位页：承接后端已下发但前端暂未实现的菜单页面
import { computed } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()

const pageTitle = computed(() => route.meta.title || '功能建设中')
const pagePath = computed(() => route.path)
</script>

<template>
  <section class="menu-placeholder app-card">
    <el-empty :description="`${pageTitle} 页面暂未开发`" :image-size="140">
      <template #default>
        <p>当前菜单已由后端权限接口下发，前端页面正在建设中。</p>
        <span>路径：{{ pagePath }}</span>
      </template>
    </el-empty>
  </section>
</template>

<style scoped lang="scss">
.menu-placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 420px;
  padding: 40px;

  p {
    margin: 0 0 8px;
    color: var(--app-text-secondary);
  }

  span {
    font-size: 12px;
    color: var(--app-text-secondary);
  }
}
</style>

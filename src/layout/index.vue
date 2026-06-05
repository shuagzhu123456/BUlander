<script setup>
// 后台布局：负责侧边导航、顶部栏和内容区的整体框架
import { computed, ref } from "vue";
import { useRoute } from "vue-router";
import AppHeader from "./components/AppHeader.vue";
import AppSidebar from "./components/AppSidebar.vue";

const route = useRoute();
const pageTitle = computed(() => route.meta.title || "控制台");
const isSidebarCollapsed = ref(false);

function toggleSidebar() {
	isSidebarCollapsed.value = !isSidebarCollapsed.value;
}
</script>

<template>
	<div class="layout-shell">
		<!-- 侧边导航区：承载菜单和品牌信息 -->
		<aside class="layout-sidebar" :class="{ 'is-collapsed': isSidebarCollapsed }">
			<AppSidebar :collapsed="isSidebarCollapsed" @toggle-collapse="toggleSidebar" />
		</aside>
		<section class="layout-main">
			<!-- 顶部栏：展示用户信息和退出入口 -->
			<AppHeader />
			<main class="layout-content">
				<!-- 页面标题区：展示当前路由对应的标题和说明 -->
				<div class="content-header">
					<div>
						<h1>{{ pageTitle }}</h1>
						<p>欢迎进入 Vue 3 后台管理基础工程。</p>
					</div>
				</div>
				<!-- 页面内容区：渲染具体业务页面 -->
				<router-view />
			</main>
		</section>
	</div>
</template>

<style scoped lang="scss">
.layout-shell {
	display: flex;
	height: 100vh;
	background: var(--app-bg-page);
	overflow: hidden;
}

.layout-sidebar {
	width: 240px;
	flex-shrink: 0;
	background: linear-gradient(180deg, #0f172a 0%, #111827 100%);
	color: #fff;
	box-shadow: 12px 0 32px rgba(15, 23, 42, 0.12);
	transition: width 0.24s ease;

	&.is-collapsed {
		width: 72px;
	}
}

.layout-main {
	display: flex;
	flex: 1;
	flex-direction: column;
	min-width: 0;
	min-height: 0;
	overflow: hidden;
}

.layout-content {
	flex: 1;
	min-height: 0;
	overflow: auto;
	padding: 24px;
}

.content-header {
	display: flex;
	align-items: center;
	justify-content: space-between;
	margin-bottom: 20px;

	h1 {
		margin: 0;
		font-size: 28px;
		color: var(--app-text-primary);
	}

	p {
		margin: 8px 0 0;
		color: var(--app-text-secondary);
	}
}

@media (max-width: 960px) {
	.layout-shell {
		flex-direction: column;
	}

	.layout-sidebar {
		width: 100%;

		&.is-collapsed {
			width: 100%;
		}
	}

	.layout-content {
		padding: 16px;
	}
}
</style>

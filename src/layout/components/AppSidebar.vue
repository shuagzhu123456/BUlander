<script setup>
// 侧边导航组件：负责过滤可访问菜单并渲染侧栏导航
import { computed } from "vue";
import { Fold, Expand } from "@element-plus/icons-vue";
import { useRoute, useRouter } from "vue-router";
import { useUserStore } from "../../store/modules/user";
import AppSidebarItem from "./AppSidebarItem.vue";

defineOptions({
	name: "AppSidebar",
});

const props = defineProps({
	collapsed: {
		type: Boolean,
		default: false,
	},
});

const emit = defineEmits(["toggle-collapse"]);

const route = useRoute();
const router = useRouter();
const userStore = useUserStore();

const menuItems = computed(() => userStore.menus);
const activeMenu = computed(() => route.path);
const defaultOpeneds = computed(() => (props.collapsed ? [] : findDashboardOpeneds(menuItems.value)));

function findDashboardOpeneds(menuList = [], parentIndexes = []) {
	for (const item of menuList) {
		const currentIndex = item.path || `menu-${item.id}`;

		if (item.path === "/dashboard") {
			return parentIndexes;
		}

		if (Array.isArray(item.children) && item.children.length > 0) {
			const result = findDashboardOpeneds(item.children, [...parentIndexes, currentIndex]);
			if (result.length) {
				return result;
			}
		}
	}

	return [];
}

function handleSelect(index) {
	if (!index || String(index).startsWith("menu-")) {
		return;
	}

	router.push(index);
}

function handleToggleCollapse() {
	emit("toggle-collapse");
}
</script>

<template>
	<div class="sidebar-shell">
		<!-- 品牌信息区：展示系统名称和技术栈 -->
		<div class="brand-panel" :class="{ 'is-collapsed': collapsed }">
			<button class="collapse-trigger" type="button" @click="handleToggleCollapse">
				<el-icon>
					<component :is="collapsed ? Expand : Fold" />
				</el-icon>
			</button>
			<p class="brand-kicker">Vue 3 Admin</p>
			<h2>商城运营后台</h2>
			<span>Vite + Vue Router + Pinia + Element Plus</span>
		</div>

		<!-- 菜单导航区：根据权限菜单渲染可访问页面 -->
		<div class="sidebar-menu-wrap">
			<el-menu
				:default-active="activeMenu"
				:default-openeds="defaultOpeneds"
				:collapse="collapsed"
				:collapse-transition="false"
				background-color="transparent"
				text-color="rgba(255, 255, 255, 0.72)"
				active-text-color="#ffffff"
				unique-opened
				@select="handleSelect">
				<AppSidebarItem v-for="item in menuItems" :key="item.id" :item="item" />
			</el-menu>
		</div>

		<el-empty v-if="menuItems.length === 0" description="暂无可用菜单" :image-size="72" />
	</div>
</template>

<style scoped lang="scss">
.sidebar-shell {
	display: flex;
	flex-direction: column;
	height: 100vh;
	padding: 20px 14px;
	overflow: hidden;
}

.brand-panel {
	position: relative;
	padding: 18px 16px;
	margin-bottom: 18px;
	background: rgba(255, 255, 255, 0.06);
	border: 1px solid rgba(255, 255, 255, 0.08);
	border-radius: 20px;

	h2 {
		margin: 8px 0 6px;
		font-size: 22px;
	}

	span {
		font-size: 12px;
		line-height: 1.6;
		color: rgba(255, 255, 255, 0.72);
	}
}

.brand-panel.is-collapsed {
	padding: 18px 10px 16px;
	text-align: center;

	h2,
	span,
	.brand-kicker {
		display: none;
	}
}

.brand-kicker {
	margin: 0;
	font-size: 12px;
	color: #93c5fd;
	letter-spacing: 0.14em;
	text-transform: uppercase;
}

.collapse-trigger {
	display: inline-flex;
	align-items: center;
	justify-content: center;
	width: 32px;
	height: 32px;
	margin-bottom: 14px;
	color: #fff;
	cursor: pointer;
	background: rgba(255, 255, 255, 0.08);
	border: 1px solid rgba(255, 255, 255, 0.12);
	border-radius: 10px;
	transition: background-color 0.2s ease, transform 0.2s ease;

	&:hover {
		background: rgba(255, 255, 255, 0.14);
		transform: translateY(-1px);
	}
}

.sidebar-menu-wrap {
	flex: 1;
	min-height: 0;
	overflow-y: auto;
	overflow-x: hidden;
	padding-right: 4px;
	scrollbar-gutter: stable;
}

.sidebar-menu-wrap::-webkit-scrollbar {
	width: 6px;
}

.sidebar-menu-wrap::-webkit-scrollbar-thumb {
	background: rgba(148, 163, 184, 0.32);
	border-radius: 999px;
}

.sidebar-menu-wrap::-webkit-scrollbar-track {
	background: transparent;
}

:deep(.el-menu) {
	border-right: none;
}

:deep(.el-menu--collapse) {
	width: 100%;
}

:deep(.el-menu-item),
:deep(.el-sub-menu__title) {
	margin-bottom: 8px;
	border-radius: 14px;
}

:deep(.el-menu-item.is-active),
:deep(.el-sub-menu.is-active > .el-sub-menu__title) {
	background: rgba(59, 130, 246, 0.22);
}

:deep(.el-sub-menu .el-menu-item) {
	min-width: auto;
}

:deep(.el-menu--collapse .el-sub-menu__title span),
:deep(.el-menu--collapse .el-menu-item span) {
	display: none;
}

:deep(.el-empty) {
	--el-empty-fill-color-0: rgba(255, 255, 255, 0.08);
	--el-empty-fill-color-1: rgba(255, 255, 255, 0.14);
	--el-empty-fill-color-2: rgba(255, 255, 255, 0.18);
	--el-empty-fill-color-3: rgba(255, 255, 255, 0.22);
	--el-empty-fill-color-4: rgba(255, 255, 255, 0.26);
	--el-empty-fill-color-5: rgba(255, 255, 255, 0.3);
	--el-empty-fill-color-6: rgba(255, 255, 255, 0.34);
	--el-empty-fill-color-7: rgba(255, 255, 255, 0.38);
	--el-empty-fill-color-8: rgba(255, 255, 255, 0.42);
	--el-empty-fill-color-9: rgba(255, 255, 255, 0.46);
	margin-top: 24px;
}

:deep(.el-empty__description p) {
	color: rgba(255, 255, 255, 0.62);
}

@media (max-width: 960px) {
	.sidebar-shell {
		height: auto;
		overflow: visible;
	}

	.sidebar-menu-wrap {
		overflow: visible;
		padding-right: 0;
	}
}
</style>

<script setup>
// 侧栏菜单项组件：负责递归渲染后端返回的菜单树
import { computed } from "vue";
import * as ElementPlusIconsVue from "@element-plus/icons-vue";
import { HelpFilled } from "@element-plus/icons-vue";

defineOptions({
	name: "AppSidebarItem",
});

const props = defineProps({
	item: {
		type: Object,
		required: true,
	},
});

const iconComponent = computed(() => {
	const iconName = props.item?.icon;
	return ElementPlusIconsVue[iconName] || HelpFilled;
});

const hasChildren = computed(() => Array.isArray(props.item?.children) && props.item.children.length > 0);
const menuIndex = computed(() => props.item.path || `menu-${props.item.id}`);
</script>

<template>
	<el-sub-menu v-if="hasChildren" :index="menuIndex">
		<template #title>
			<el-icon>
				<component :is="iconComponent" />
			</el-icon>
			<span>{{ item.title }}</span>
		</template>
		<AppSidebarItem v-for="child in item.children" :key="child.id" :item="child" />
	</el-sub-menu>

	<el-menu-item v-else :index="menuIndex">
		<el-icon>
			<component :is="iconComponent" />
		</el-icon>
		<span>{{ item.title }}</span>
	</el-menu-item>
</template>

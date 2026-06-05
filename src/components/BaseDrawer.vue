<script setup>
// 通用抽屉组件：负责统一封装 Element Plus 抽屉并暴露通用插槽与事件
import { computed } from "vue";

const props = defineProps({
	modelValue: {
		type: Boolean,
		default: false,
	},
	title: {
		type: String,
		default: "",
	},
	direction: {
		type: String,
		default: "rtl",
	},
	size: {
		type: [String, Number],
		default: "30%",
	},
	destroyOnClose: {
		type: Boolean,
		default: false,
	},
	beforeClose: {
		type: Function,
		default: undefined,
	},
	customClass: {
		type: String,
		default: "",
	},
});

const emit = defineEmits(["update:modelValue", "open", "opened", "close", "closed"]);

// 抽屉显隐代理：优先支持 v-model 双向绑定
const drawerVisible = computed({
	get() {
		return props.modelValue;
	},
	set(value) {
		emit("update:modelValue", value);
	},
});

function handleOpen() {
	emit("open");
}

function handleOpened() {
	emit("opened");
}

function handleClose() {
	emit("close");
}

function handleClosed() {
	emit("closed");
}
</script>

<template>
	<el-drawer
		v-model="drawerVisible"
		:title="title"
		:direction="direction"
		:size="size"
		:destroy-on-close="destroyOnClose"
		:before-close="beforeClose"
		:class="customClass"
		@open="handleOpen"
		@opened="handleOpened"
		@close="handleClose"
		@closed="handleClosed">
		<!-- 主体插槽：由业务组件定义抽屉内容 -->
		<slot />

		<!-- 底部插槽：由业务组件定义操作按钮 -->
		<template v-if="$slots.footer" #footer>
			<slot name="footer" />
		</template>
	</el-drawer>
</template>

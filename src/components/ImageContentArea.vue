<script setup>
// 图片内容区组件：负责卡片宫格展示、空状态渲染和卡片操作事件抛出
const props = defineProps({
	modelValue: {
		type: [String, Number],
		default: "",
	},
	list: {
		type: Array,
		default: () => [],
	},
	idKey: {
		type: String,
		default: "id",
	},
	titleKey: {
		type: String,
		default: "name",
	},
	imageKey: {
		type: String,
		default: "url",
	},
	emptyDescription: {
		type: String,
		default: "暂无数据",
	},
	renameText: {
		type: String,
		default: "重命名",
	},
	deleteText: {
		type: String,
		default: "删除",
	},
	imageSize: {
		type: Number,
		default: 96,
	},
});

const emit = defineEmits(["update:modelValue", "select", "rename", "delete"]);

function getItemId(item) {
	return item?.[props.idKey];
}

function getItemTitle(item) {
	return item?.[props.titleKey] ?? "";
}

function getItemImage(item) {
	return item?.[props.imageKey] ?? "";
}

function handleSelect(item) {
	const value = getItemId(item);
	emit("update:modelValue", value);
	emit("select", value, item);
}

function handleRename(item) {
	emit("rename", item);
}

function handleDelete(item) {
	emit("delete", item);
}
</script>

<template>
	<div class="image-content-area">
		<!-- 图片宫格区：用于展示卡片列表和当前选中状态 -->
		<el-row v-if="list.length > 0" :gutter="20">
			<el-col v-for="item in list" :key="getItemId(item)" :xs="24" :sm="12" :md="8" :xl="6">
				<div class="image-card" :class="{ 'is-active': modelValue === getItemId(item) }" @click="handleSelect(item)">
					<img :src="getItemImage(item)" :alt="getItemTitle(item)" class="image-card__preview" />
					<p class="image-card__name">{{ getItemTitle(item) }}</p>
					<div class="image-card__actions">
						<el-button text @click.stop="handleRename(item)">{{ renameText }}</el-button>
						<el-button text type="danger" @click.stop="handleDelete(item)">{{ deleteText }}</el-button>
					</div>
				</div>
			</el-col>
		</el-row>

		<!-- 空状态区：用于提示当前列表暂无可展示内容 -->
		<el-empty v-else :description="emptyDescription" :image-size="imageSize" />
	</div>
</template>

<style scoped lang="scss">
.image-content-area {
	flex: 1;
	min-height: 515px;
	max-height: 515px;
	overflow: hidden;
}

.image-card {
	display: flex;
	flex-direction: column;
	align-items: center;
	padding: 14px 14px 16px;
	margin-bottom: 20px;
	cursor: pointer;
	background: #fff;
	border: 1px solid #ebeef5;
	border-radius: 6px;
	transition:
		box-shadow 0.2s ease,
		transform 0.2s ease,
		border-color 0.2s ease;

	&:hover {
		box-shadow: 0 10px 24px rgba(15, 23, 42, 0.08);
		transform: translateY(-2px);
	}

	&.is-active {
		border-color: #409eff;
		box-shadow: 0 10px 24px rgba(64, 158, 255, 0.12);
	}
}

.image-card__preview {
	display: block;
	width: 100%;
	height: 170px;
	object-fit: cover;
	border-radius: 6px;
}

.image-card__name {
	width: 100%;
	margin: 14px 0 12px;
	overflow: hidden;
	font-size: 14px;
	color: #303133;
	text-align: center;
	text-overflow: ellipsis;
	white-space: nowrap;
}

.image-card__actions {
	display: flex;
	align-items: center;
	justify-content: center;
	gap: 10px;
	width: 100%;
}

@media (max-width: 768px) {
	.image-content-area {
		min-height: auto;
		max-height: none;
	}
}
</style>

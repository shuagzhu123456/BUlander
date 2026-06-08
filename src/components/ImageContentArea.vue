<script setup>
// 图片内容区组件：负责图片卡片展示、空状态渲染和卡片操作事件抛出
const props = defineProps({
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

const emit = defineEmits(["rename", "delete"]);

function getItemTitle(item) {
	return item?.[props.titleKey] ?? "";
}

function getItemImage(item) {
	return item?.[props.imageKey] ?? "";
}

// 预览组件要求传入图片数组
function getPreviewSrcList(item) {
	const imageUrl = getItemImage(item);
	return imageUrl ? [imageUrl] : [];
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
		<!-- 图片宫格区：用于展示图片卡片列表 -->
		<el-row v-if="list.length > 0" :gutter="20">
			<el-col v-for="item in list" :key="item?.[idKey]" :xs="24" :sm="12" :md="8" :xl="6">
				<div class="image-card">
					<el-image
						:src="getItemImage(item)"
						:alt="getItemTitle(item)"
						class="image-card__preview"
						fit="cover"
						:preview-src-list="getPreviewSrcList(item)"
						preview-teleported
						:initial-index="0" />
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
	padding: 10px;
	margin-bottom: 20px;
	background: #fff;
	border: 1px solid #ebeef5;
	border-radius: 6px;
	transition:
		box-shadow 0.2s ease,
		transform 0.2s ease;

	&:hover {
		box-shadow: 0 5px 10px rgba(15, 23, 42, 0.08);
		transform: translateY(-2px);
	}
}

.image-card__preview {
	display: block;
	width: 100%;
	height: 150px;
	object-fit: cover;
	border-radius: 6px;
}

.image-card__name {
	width: 100%;
	margin: 6px;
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

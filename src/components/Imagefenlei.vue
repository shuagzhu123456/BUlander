<script setup>
// 分类面板组件：负责分类列表展示、选中态切换和分页操作区域渲染
import { computed } from "vue";
import { Delete, EditPen } from "@element-plus/icons-vue";

const props = defineProps({
	modelValue: {
		type: [String, Number],
		default: "",
	},
	list: {
		type: Array,
		default: () => [],
	},
	currentPage: {
		type: Number,
		default: 1,
	},
	totalPages: {
		type: Number,
		default: 1,
	},
	idKey: {
		type: String,
		default: "id",
	},
	labelKey: {
		type: String,
		default: "name",
	},
	prevText: {
		type: String,
		default: "上一页",
	},
	nextText: {
		type: String,
		default: "下一页",
	},
});

const emit = defineEmits(["update:modelValue", "select", "rename", "delete", "prev-page", "next-page"]);

// 分类按钮状态：根据当前页与总页数计算分页按钮是否可用
const prevDisabled = computed(() => props.currentPage <= 1);
const nextDisabled = computed(() => props.currentPage >= props.totalPages);

function getItemId(item) {
	return item?.[props.idKey];
}

function getItemLabel(item) {
	return item?.[props.labelKey] ?? "";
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

function handlePrevPage() {
	if (prevDisabled.value) {
		return;
	}

	emit("prev-page");
}

function handleNextPage() {
	if (nextDisabled.value) {
		return;
	}

	emit("next-page");
}
</script>

<template>
	<div class="image-category-panel">
		<!-- 分类列表区：用于展示当前分页内的分类项和选中态 -->
		<div class="image-category-panel__body">
			<div
				v-for="item in list"
				:key="getItemId(item)"
				class="category-item"
				:class="{ 'is-active': modelValue === getItemId(item) }"
				@click="handleSelect(item)">
				<span>{{ getItemLabel(item) }}</span>
				<div class="category-item__actions">
					<el-button text circle @click.stop="handleRename(item)">
						<el-icon><EditPen /></el-icon>
					</el-button>
					<el-popconfirm title="确认删除当前分类吗？" confirm-button-text="确认" cancel-button-text="取消" @confirm="handleDelete(item)">
						<template #reference>
							<el-button text circle type="danger" @click.stop>
								<el-icon><Delete /></el-icon>
							</el-button>
						</template>
					</el-popconfirm>
				</div>
			</div>
		</div>

		<!-- 分类分页区：用于承载上一页和下一页操作 -->
		<div class="image-category-panel__footer">
			<el-button text :disabled="prevDisabled" @click="handlePrevPage">{{ prevText }}</el-button>
			<span>{{ currentPage }} / {{ totalPages }}</span>
			<el-button text :disabled="nextDisabled" @click="handleNextPage">{{ nextText }}</el-button>
		</div>
	</div>
</template>

<style scoped lang="scss">
.image-category-panel {
	display: flex;
	flex: 1;
	flex-direction: column;
	height: 100%;
	width: 100%;
}

.image-category-panel__body {
	display: flex;
	flex: 1;
	flex-direction: column;
	gap: 10px;
	min-height: 515px;
	max-height: 515px;
}

.category-item {
	display: flex;
	align-items: center;
	justify-content: space-between;
	height: 56px;
	padding: 0 16px;
	cursor: pointer;
	background: #f7f8fa;
	border: 1px solid transparent;
	border-radius: 6px;
	transition: all 0.2s ease;

	span {
		font-size: 14px;
		color: #303133;
	}

	&:hover {
		border-color: #c6e2ff;
		background: #ecf5ff;
	}

	&.is-active {
		border-color: #409eff;
		background: #ecf5ff;

		span {
			font-weight: 500;
			color: #409eff;
		}
	}
}

.category-item__actions {
	display: flex;
	align-items: center;
	gap: 4px;
	margin-left: 12px;
	flex-shrink: 0;

	:deep(.el-button) {
		width: 28px;
		height: 28px;
		padding: 0;
	}
}

.image-category-panel__footer {
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding-top: 16px;
	margin-top: 16px;
	border-top: 1px solid #ebeef5;

	span {
		font-size: 13px;
		color: #909399;
	}
}

@media (max-width: 768px) {
	.image-category-panel__body {
		min-height: auto;
		max-height: none;
	}
}
</style>

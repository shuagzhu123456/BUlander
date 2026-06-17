<script setup>
// 规格设置组件：负责展示规格组合表和规格字段录入表格
const props = defineProps({
	rows: {
		type: Array,
		default: () => [],
	},
	headers: {
		type: Array,
		default: () => [],
	},
	settingMap: {
		type: Object,
		default: () => ({}),
	},
	fieldColumns: {
		type: Array,
		default: () => [],
	},
	cardTitle: {
		type: String,
		default: "规格设置",
	},
	specGroupLabel: {
		type: String,
		default: "商品规格",
	},
	emptyDescription: {
		type: String,
		default: "请先填写规格名称和规格值",
	},
});

const emit = defineEmits(["input-change"]);

// 表格高度常量：统一左右表头总高度与表体行高，避免规格行错位
const TABLE_HEADER_TOTAL_HEIGHT = 56;
const TABLE_LEFT_HEADER_ROW_HEIGHT = TABLE_HEADER_TOTAL_HEIGHT / 2;
const TABLE_BODY_ROW_HEIGHT = 56;

// 规格表头文案：为空时兜底显示默认标题
function getHeaderLabel(option) {
	return option?.name || "未命名规格";
}

// 规格值查询：按规格项 ID 读取当前行的组合值
function getSpecValue(row, optionId) {
	return row?.specs?.find((item) => item.optionId === optionId)?.value || "-";
}

// 设置值查询：按行 key 和字段名读取当前输入值
function getSettingValue(rowKey, field) {
	return props.settingMap?.[rowKey]?.[field] ?? "";
}

// 输入变更：把行 key、字段和输入值统一抛给父级处理
function handleInputChange(rowKey, column, value) {
	emit("input-change", rowKey, column.field, value, column.allowDecimal !== false);
}

// 左侧表头样式：双层表头各占一半高度，确保和右侧单层表头总高度一致
function getLeftHeaderCellStyle({ rowIndex }) {
	return {
		height: `${TABLE_LEFT_HEADER_ROW_HEIGHT}px`,
		padding: "0",
	};
}

// 右侧表头样式：单层表头直接占满总高度
function getRightHeaderCellStyle() {
	return {
		height: `${TABLE_HEADER_TOTAL_HEIGHT}px`,
		padding: "0",
	};
}

// 表体样式：统一左右两侧每一行高度，保证规格值和输入框严格对齐
function getBodyCellStyle() {
	return {
		height: `${TABLE_BODY_ROW_HEIGHT}px`,
		padding: "0 12px",
	};
}
</script>

<template>
	<el-card shadow="never" class="goods-multi-spec__card">
		<!-- 卡片标题区：展示规格设置模块标题 -->
		<template #header>
			<div class="goods-multi-spec__card-title">{{ cardTitle }}</div>
		</template>

		<!-- 规格设置区：左侧显示规格组合，右侧录入规格字段 -->
		<div class="goods-multi-spec-setting">
			<div class="goods-multi-spec-setting__left">
				<el-table
					:data="rows"
					border
					class="goods-multi-spec-setting__table"
					:header-cell-style="getLeftHeaderCellStyle"
					:cell-style="getBodyCellStyle">
					<el-table-column :label="specGroupLabel" align="center">
						<el-table-column v-for="option in headers" :key="option.id" :label="getHeaderLabel(option)" align="center">
							<template #default="{ row }">
								{{ getSpecValue(row, option.id) }}
							</template>
						</el-table-column>
					</el-table-column>
				</el-table>
			</div>

			<div class="goods-multi-spec-setting__right">
				<el-table
					:data="rows"
					border
					class="goods-multi-spec-setting__table"
					:header-cell-style="getRightHeaderCellStyle"
					:cell-style="getBodyCellStyle">
					<el-table-column
						v-for="column in fieldColumns"
						:key="column.field"
						:label="column.label"
						:min-width="column.minWidth || 120"
						align="center">
						<template #default="{ row }">
							<el-input
								:model-value="getSettingValue(row.key, column.field)"
								:placeholder="column.placeholder || column.label"
								@input="(value) => handleInputChange(row.key, column, value)" />
						</template>
					</el-table-column>
				</el-table>
			</div>
		</div>

		<!-- 空状态区：规格组合为空时提示用户先填写规格项 -->
		<el-empty v-if="!rows.length" :description="emptyDescription" />
	</el-card>
</template>

<style lang="scss" scoped>
.goods-multi-spec__card {
	border: 1px solid #ebeef5;
	box-shadow: none;
}

.goods-multi-spec__card-title {
	font-size: 14px;
	font-weight: 600;
	color: #303133;
}

.goods-multi-spec-setting {
	display: flex;
	gap: 16px;
}

.goods-multi-spec-setting__left {
	flex: 0 0 36%;
	min-width: 280px;
}

.goods-multi-spec-setting__right {
	flex: 1;
	min-width: 0;
}

.goods-multi-spec-setting__table {
	width: 100%;
}

.goods-multi-spec-setting__table :deep(.el-table__header th) {
	background: #f8fafc;
}

.goods-multi-spec-setting__table :deep(.el-table__header-wrapper tr) {
	height: auto;
}

.goods-multi-spec-setting__table :deep(.el-table__body-wrapper tr) {
	height: 56px;
}

.goods-multi-spec-setting__table :deep(.cell) {
	display: flex;
	align-items: center;
	justify-content: center;
	min-height: 100%;
	line-height: 1.4;
}

.goods-multi-spec-setting__table :deep(.el-input) {
	min-width: 88px;
}

.goods-multi-spec-setting__table :deep(.el-input__wrapper) {
	min-height: 36px;
	width: 100%;
}

@media (max-width: 992px) {
	.goods-multi-spec-setting {
		flex-direction: column;
	}

	.goods-multi-spec-setting__left {
		min-width: 0;
	}
}
</style>

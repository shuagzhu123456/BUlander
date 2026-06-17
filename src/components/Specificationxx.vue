<script setup>
// 规格选项组件：负责多规格选项列表、规格值输入和排序删除交互渲染
import { computed } from "vue";
import { Delete, SortDown, SortUp } from "@element-plus/icons-vue";

// 组件入参：统一接收规格项数据、输入态和界面文案配置
const props = defineProps({
	modelValue: {
		type: Array,
		default: () => [],
	},
	inputState: {
		type: Object,
		default: () => ({}),
	},
	cardTitle: {
		type: String,
		default: "规格选项",
	},
	namePlaceholder: {
		type: String,
		default: "请输入规格名称，如颜色、尺码",
	},
	selectText: {
		type: String,
		default: "选择规格",
	},
	addValueText: {
		type: String,
		default: "+ 增加规格值",
	},
	appendText: {
		type: String,
		default: "添加规格选项",
	},
	showSelectButton: {
		type: Boolean,
		default: true,
	},
});

// 组件事件：对外抛出规格项编辑区的所有交互动作
const emit = defineEmits([
	"update:modelValue",
	"select-spec",
	"update-name",
	"move-up",
	"move-down",
	"delete-option",
	"remove-value",
	"show-value-input",
	"confirm-value",
	"add-option",
]);

// 规格项代理：优先支持 v-model 双向绑定规格项数组
const optionList = computed({
	get() {
		return props.modelValue;
	},
	set(value) {
		emit("update:modelValue", value);
	},
});

// 名称输入：更新指定规格项的名称，保持 v-model 数据同步
function handleOptionNameInput(index, value) {
	const nextOptions = optionList.value.map((item, itemIndex) =>
		itemIndex === index
			? {
					...item,
					name: value,
				}
			: item,
	);

	optionList.value = nextOptions;
}

// 名称失焦：通知父级按需持久化当前规格名称
function handleOptionNameBlur(option, index) {
	emit("update-name", option, index);
}

// 选择规格：通知父级处理预设规格选择逻辑
function handleSelectSpec(option) {
	emit("select-spec", option);
}

// 上移规格项：通知父级调整规格项顺序
function handleMoveUp(index) {
	emit("move-up", index);
}

// 下移规格项：通知父级调整规格项顺序
function handleMoveDown(index) {
	emit("move-down", index);
}

// 删除规格项：通知父级移除当前规格项
function handleDeleteOption(index) {
	emit("delete-option", index);
}

// 删除规格值：通知父级移除当前规格项中的标签值
function handleRemoveValue(option, value) {
	emit("remove-value", option, value);
}

// 显示输入框：通知父级展开当前规格项的规格值输入框
function handleShowValueInput(optionId) {
	emit("show-value-input", optionId);
}

// 确认规格值：通知父级把输入内容转为规格值标签
function handleConfirmValue(option) {
	emit("confirm-value", option);
}

// 添加规格项：通知父级追加新的规格项
function handleAddOption() {
	emit("add-option");
}
</script>

<template>
	<el-card shadow="never" class="goods-multi-spec__card">
		<!-- 卡片标题区：展示规格选项模块标题 -->
		<template #header>
			<div class="goods-multi-spec__card-title">{{ cardTitle }}</div>
		</template>

		<!-- 规格列表区：渲染规格名称、规格值和操作按钮 -->
		<div class="goods-multi-spec__options">
			<div v-for="(option, index) in optionList" :key="option.id" class="goods-multi-spec-option">
				<div class="goods-multi-spec-option__top">
					<!-- 规格主操作区：录入规格名称并触发预设规格选择 -->
					<div class="goods-multi-spec-option__main">
						<el-input
							:model-value="option.name"
							:placeholder="namePlaceholder"
							clearable
							class="goods-multi-spec-option__name"
							@update:model-value="(value) => handleOptionNameInput(index, value)"
							@blur="handleOptionNameBlur(option, index)" />
						<el-button v-if="showSelectButton" @click="handleSelectSpec(option)">{{ selectText }}</el-button>
					</div>

					<!-- 排序操作区：控制规格项上下移动和删除 -->
					<div class="goods-multi-spec-option__actions">
						<el-button circle :disabled="index === 0" @click="handleMoveUp(index)">
							<el-icon><SortUp /></el-icon>
						</el-button>
						<el-button circle :disabled="index === optionList.length - 1" @click="handleMoveDown(index)">
							<el-icon><SortDown /></el-icon>
						</el-button>
						<el-button circle type="danger" plain @click="handleDeleteOption(index)">
							<el-icon><Delete /></el-icon>
						</el-button>
					</div>
				</div>

				<!-- 规格值区：展示规格值标签并支持动态输入新增 -->
				<div class="goods-multi-spec-option__values">
					<el-tag
						v-for="value in option.values"
						:key="value"
						closable
						class="goods-multi-spec-option__tag"
						@close="handleRemoveValue(option, value)">
						{{ value }}
					</el-tag>

					<el-input
						v-if="inputState[option.id]?.visible"
						v-model="inputState[option.id].value"
						size="small"
						class="goods-multi-spec-option__input"
						@keyup.enter="handleConfirmValue(option)"
						@blur="handleConfirmValue(option)" />

					<el-button v-else class="goods-multi-spec-option__add" @click="handleShowValueInput(option.id)">
						{{ addValueText }}
					</el-button>
				</div>
			</div>

			<!-- 追加操作区：用于新增一个空白规格项 -->
			<el-button type="primary" plain class="goods-multi-spec__append" @click="handleAddOption">
				{{ appendText }}
			</el-button>
		</div>
	</el-card>
</template>

<style lang="scss" scoped>
// 卡片容器：统一规格选项区域的基础边框样式
.goods-multi-spec__card {
	border: 1px solid #ebeef5;
	box-shadow: none;
}

// 卡片标题：突出规格选项模块名称
.goods-multi-spec__card-title {
	font-size: 14px;
	font-weight: 600;
	color: #303133;
}

// 规格列表：控制规格卡片的纵向排列间距
.goods-multi-spec__options {
	display: flex;
	flex-direction: column;
	gap: 16px;
}

// 规格项卡片：承载单个规格名称、规格值和操作按钮
.goods-multi-spec-option {
	padding: 16px;
	background: #fafafa;
	border: 1px solid #ebeef5;
	border-radius: 8px;
}

// 规格项顶部：布局名称编辑区和排序操作区
.goods-multi-spec-option__top {
	display: flex;
	align-items: flex-start;
	justify-content: space-between;
	gap: 16px;
}

// 规格主内容：控制名称输入框和选择规格按钮布局
.goods-multi-spec-option__main {
	display: flex;
	flex: 1;
	flex-wrap: wrap;
	align-items: center;
	gap: 12px;
}

// 名称输入框：保证规格名称输入区有稳定宽度
.goods-multi-spec-option__name {
	flex: 1;
	min-width: 220px;
}

// 操作按钮组：控制上移、下移、删除按钮排列
.goods-multi-spec-option__actions {
	display: flex;
	align-items: center;
	gap: 8px;
}

// 规格值区域：承载标签列表和动态输入按钮
.goods-multi-spec-option__values {
	display: flex;
	flex-wrap: wrap;
	gap: 10px;
	padding-top: 16px;
}

// 规格值标签：清理默认外边距，保持排列紧凑
.goods-multi-spec-option__tag {
	margin: 0;
}

// 动态输入框：控制新增规格值输入宽度
.goods-multi-spec-option__input {
	width: 140px;
}

// 新增规格值按钮：用虚线样式弱化次级操作
.goods-multi-spec-option__add {
	border-style: dashed;
}

// 添加规格项按钮：保持按钮左对齐展示
.goods-multi-spec__append {
	align-self: flex-start;
}

@media (max-width: 768px) {
	// 移动端布局：规格项顶部改为纵向排列
	.goods-multi-spec-option__top {
		flex-direction: column;
	}

	// 移动端操作区：操作按钮在小屏下右对齐
	.goods-multi-spec-option__actions {
		width: 100%;
		justify-content: flex-end;
	}
}
</style>

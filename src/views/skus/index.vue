<script setup>
// 商品规格页面：负责规格列表渲染、多选、分页与抽屉交互
import { computed, nextTick, onMounted, reactive, ref } from "vue";
import { ElMessage } from "element-plus";
import BaseDrawer from "../../components/BaseDrawer.vue";
import {
	addGoodsSpecification,
	deleteGoodsSpecification,
	getGoodsSpecificationList,
	modifyGoodsSpecification,
	modifyGoodsSpecificationStatus,
} from "../../api/modules/auth";

const pageSize = 10;
const currentPage = ref(1);
const loading = ref(false);
const totalCount = ref(0);
const skuTableRef = ref();
const selectedSkuIds = ref([]);
const skuIdSeed = ref(1000);
const createSkuDrawerVisible = ref(false);
const createSkuSubmitting = ref(false);
const skuDrawerMode = ref("create");
const editingSkuId = ref(null);
const createSkuFormRef = ref();
const skuTagInputVisible = ref(false);
const skuTagInputValue = ref("");
const skuTagInputRef = ref();

// 规格列表：承接后端分页数据
const skuList = ref([]);

// 新增表单：承载规格新增所需字段
const createSkuForm = reactive({
	name: "",
	order: 0,
	status: true,
	values: [],
});

// 新增表单规则：校验规格名称与规格值必填
const createSkuRules = {
	name: [{ required: true, message: "请输入规格名称", trigger: "blur" }],
	values: [
		{
			validator: (rule, value, callback) => {
				if (!Array.isArray(createSkuForm.values) || !createSkuForm.values.length) {
					callback(new Error("请至少添加一个规格值"));
					return;
				}
				callback();
			},
			trigger: "change",
		},
	],
};

// 抽屉标题：按当前模式切换标题文案
const skuDrawerTitle = computed(() => {
	return skuDrawerMode.value === "edit" ? "修改规格" : "新增规格";
});

// 抽屉提交文案：按当前模式切换底部按钮文字
const skuDrawerSubmitText = computed(() => {
	return skuDrawerMode.value === "edit" ? "提交修改" : "提交";
});

// 当前页表格数据：列表接口已分页，这里直接消费当前页数据
const pagedSkuList = computed(() => skuList.value);

// 规格列表拉取：按页同步表格和总数
async function fetchSkuList(page = currentPage.value) {
	loading.value = true;

	try {
		const data = await getGoodsSpecificationList(page);

		skuList.value = Array.isArray(data?.list)
			? data.list.map((item) => ({
					id: item.id,
					name: item.name || "",
					values: item.default || "",
					order: Number(item.order || 0),
					status: Number(item.status) === 1,
					type: Number(item.type || 0),
					createTime: item.create_time || "",
					updateTime: item.update_time || "",
				}))
			: [];
		totalCount.value = Number(data?.totalCount || 0);

		const maxId = skuList.value.reduce((max, item) => Math.max(max, Number(item.id || 0)), 0);
		if (maxId > skuIdSeed.value) {
			skuIdSeed.value = maxId;
		}
	} catch (error) {
		ElMessage.error(error?.message || "规格列表加载失败");
	} finally {
		loading.value = false;
	}
}

onMounted(() => {
	fetchSkuList();
});

// 新增表单重置：关闭抽屉时恢复表单初始值
function resetCreateSkuForm() {
	skuDrawerMode.value = "create";
	editingSkuId.value = null;
	createSkuForm.name = "";
	createSkuForm.order = 0;
	createSkuForm.status = true;
	createSkuForm.values = [];
	skuTagInputVisible.value = false;
	skuTagInputValue.value = "";
	createSkuFormRef.value?.clearValidate();
}

// 规格值拆分：将表格字符串转换成动态标签数组
function parseSkuValues(values = "") {
	return String(values || "")
		.split(",")
		.map((item) => item.trim())
		.filter(Boolean);
}

// 新增入口：打开空白抽屉
function openCreateSkuDrawer() {
	resetCreateSkuForm();
	skuDrawerMode.value = "create";
	createSkuDrawerVisible.value = true;
}

// 修改入口：复用新增抽屉并回显当前规格数据
function openEditSkuDrawer(row) {
	resetCreateSkuForm();
	skuDrawerMode.value = "edit";
	editingSkuId.value = row?.id || null;
	createSkuForm.name = row?.name || "";
	createSkuForm.order = Number(row?.order || 0);
	createSkuForm.status = Boolean(row?.status);
	createSkuForm.values = parseSkuValues(row?.values || "");
	createSkuDrawerVisible.value = true;
}

// 抽屉关闭：处理关闭前的表单重置逻辑
function handleCloseCreateSkuDrawer(done) {
	resetCreateSkuForm();
	done();
}

// 抽屉取消：手动关闭并恢复新增表单
function handleCancelCreateSku() {
	createSkuDrawerVisible.value = false;
	resetCreateSkuForm();
}

// 新增入口：打开新增规格抽屉
function handleCreateSku() {
	openCreateSkuDrawer();
}

// 分页切换：同步更新当前页码并重新拉取列表
async function handlePageChange(page) {
	currentPage.value = page;
	await fetchSkuList(page);
}

// 多选变更：同步记录当前选中的规格 ID
function handleSelectionChange(rows) {
	selectedSkuIds.value = rows.map((item) => item.id);
}

// 状态切换：调用状态接口，失败时回滚界面值
async function handleStatusChange(row, value) {
	try {
		await modifyGoodsSpecificationStatus(row.id, {
			status: value ? 1 : 0,
		});
		ElMessage.success(`${row.name}状态已${value ? "启用" : "停用"}`);
	} catch (error) {
		row.status = !value;
		ElMessage.error(error?.message || "规格状态更新失败");
	}
}

// 修改入口：复用新增抽屉并回显当前规格数据
function handleEditSku(row) {
	if (!row?.id) {
		return;
	}

	openEditSkuDrawer(row);
}

// 标签移除：删除当前规格值标签
function handleRemoveSkuTag(tag) {
	createSkuForm.values = createSkuForm.values.filter((item) => item !== tag);
	createSkuFormRef.value?.validateField("values").catch(() => undefined);
}

// 标签输入框显示：点击后展示规格值输入框
async function showSkuTagInput() {
	skuTagInputVisible.value = true;
	await nextTick();
	skuTagInputRef.value?.focus?.();
}

// 标签确认：按回车或失焦后生成新的规格值标签
function handleSkuTagInputConfirm() {
	const value = String(skuTagInputValue.value || "").trim();

	if (value && !createSkuForm.values.includes(value)) {
		createSkuForm.values = [...createSkuForm.values, value];
	}

	skuTagInputVisible.value = false;
	skuTagInputValue.value = "";
	createSkuFormRef.value?.validateField("values").catch(() => undefined);
}

// 提交保存：新增和修改都走接口，并在成功后刷新列表
async function handleSubmitCreateSku() {
	if (!createSkuFormRef.value) {
		return;
	}

	const isValid = await createSkuFormRef.value.validate().catch(() => false);
	if (!isValid) {
		return;
	}

	createSkuSubmitting.value = true;

	try {
		const payload = {
			status: createSkuForm.status ? 1 : 0,
			name: createSkuForm.name.trim(),
			order: Number(createSkuForm.order || 0),
			default: createSkuForm.values.join(","),
		};

		if (skuDrawerMode.value === "edit" && editingSkuId.value) {
			await modifyGoodsSpecification(editingSkuId.value, payload);
			await fetchSkuList(currentPage.value);
			ElMessage.success(`${payload.name} 修改成功`);
		} else {
			await addGoodsSpecification(payload);
			currentPage.value = 1;
			await fetchSkuList(1);
			ElMessage.success(`${payload.name} 新增成功`);
		}

		createSkuDrawerVisible.value = false;
		resetCreateSkuForm();
	} catch (error) {
		ElMessage.error(error?.message || (skuDrawerMode.value === "edit" ? "规格修改失败" : "规格新增失败"));
	} finally {
		createSkuSubmitting.value = false;
	}
}

// 删除完成：统一处理数据移除、分页回退与选中状态清理
function removeSkuItems(ids = []) {
	skuList.value = skuList.value.filter((item) => !ids.includes(item.id));
	selectedSkuIds.value = selectedSkuIds.value.filter((id) => !ids.includes(id));
	totalCount.value = Math.max(0, totalCount.value - ids.length);

	skuTableRef.value?.clearSelection();
}

// 单条删除：确认后调用删除接口，并按当前分页刷新列表
async function handleDeleteSku(row) {
	if (!row?.id) {
		return;
	}

	try {
		await deleteGoodsSpecification({
			ids: [row.id],
		});

		removeSkuItems([row.id]);

		if (!skuList.value.length && currentPage.value > 1) {
			currentPage.value -= 1;
		}

		await fetchSkuList(currentPage.value);
		ElMessage.success("规格删除成功");
	} catch (error) {
		ElMessage.error(error?.message || "规格删除失败");
	}
}

// 批量删除：确认后调用接口，并按当前分页刷新列表
async function handleBatchDelete() {
	if (!selectedSkuIds.value.length) {
		ElMessage.warning("请选择要删除的规格");
		return;
	}

	const ids = [...selectedSkuIds.value];

	try {
		await deleteGoodsSpecification({
			ids,
		});

		removeSkuItems(ids);

		if (!skuList.value.length && currentPage.value > 1) {
			currentPage.value -= 1;
		}

		await fetchSkuList(currentPage.value);
		ElMessage.success("批量删除成功");
	} catch (error) {
		ElMessage.error(error?.message || "批量删除失败");
	}
}
</script>

<template>
	<section class="skus-page">
		<el-card shadow="never" class="skus-card skus-table-h">
			<!-- 顶部按钮区：保留新增与批量删除操作 -->
			<div class="skus-action skus-card__toolbar">
				<el-button type="primary" @click="handleCreateSku">新增</el-button>
				<el-popconfirm
					title="是否确认批量删除已选中的规格？"
					confirm-button-text="确认"
					cancel-button-text="取消"
					@confirm="handleBatchDelete">
					<template #reference>
						<el-button type="danger" plain>批量删除</el-button>
					</template>
				</el-popconfirm>
			</div>

			<!-- 内容区：展示可多选规格表格与分页 -->
			<el-table
				ref="skuTableRef"
				:data="pagedSkuList"
				border
				stripe
				v-loading="loading"
				@selection-change="handleSelectionChange">
				<el-table-column type="selection" width="55" align="center" />
				<el-table-column prop="name" label="规格名称" min-width="180" />
				<el-table-column prop="values" label="规格值" min-width="320" show-overflow-tooltip />
				<el-table-column prop="order" label="排序" width="100" align="center" />

				<el-table-column label="状态" width="120" align="center">
					<template #default="{ row }">
						<el-switch v-model="row.status" @change="(value) => handleStatusChange(row, value)" />
					</template>
				</el-table-column>

				<el-table-column label="操作" width="160" fixed="right" align="center">
					<template #default="{ row }">
						<el-button text type="primary" @click="handleEditSku(row)">修改</el-button>
						<el-popconfirm
							title="是否确认删除该规格？"
							confirm-button-text="确认"
							cancel-button-text="取消"
							@confirm="handleDeleteSku(row)">
							<template #reference>
								<el-button text type="danger">删除</el-button>
							</template>
						</el-popconfirm>
					</template>
				</el-table-column>
			</el-table>

			<div class="skus-table__pagination">
				<el-pagination
					background
					layout="prev, pager, next"
					:current-page="currentPage"
					:page-size="pageSize"
					:total="totalCount"
					@current-change="handlePageChange" />
			</div>
		</el-card>

		<!-- 规格抽屉：用于填写规格基础信息和动态规格值 -->
		<BaseDrawer
			v-model="createSkuDrawerVisible"
			:title="skuDrawerTitle"
			size="520px"
			destroy-on-close
			:before-close="handleCloseCreateSkuDrawer">
			<el-form
				ref="createSkuFormRef"
				:model="createSkuForm"
				:rules="createSkuRules"
				label-width="88px"
				class="skus-form">
				<el-form-item label="规格名称" prop="name">
					<el-input v-model="createSkuForm.name" placeholder="请输入规格名称" clearable />
				</el-form-item>

				<el-form-item label="排序" prop="order">
					<el-input-number v-model="createSkuForm.order" :min="0" :max="9999" />
				</el-form-item>

				<el-form-item label="状态">
					<el-switch v-model="createSkuForm.status" />
				</el-form-item>

				<el-form-item label="规格值" prop="values">
					<div class="skus-tags">
						<el-tag
							v-for="tag in createSkuForm.values"
							:key="tag"
							closable
							class="skus-tags__item"
							@close="handleRemoveSkuTag(tag)">
							{{ tag }}
						</el-tag>

						<el-input
							v-if="skuTagInputVisible"
							ref="skuTagInputRef"
							v-model="skuTagInputValue"
							class="skus-tags__input"
							size="small"
							@keyup.enter="handleSkuTagInputConfirm"
							@blur="handleSkuTagInputConfirm" />

						<el-button v-else class="skus-tags__button" @click="showSkuTagInput">+ 新增规格值</el-button>
					</div>
				</el-form-item>
			</el-form>

			<template #footer>
				<div class="skus-drawer__footer">
					<el-button @click="handleCancelCreateSku">取消</el-button>
					<el-button type="primary" :loading="createSkuSubmitting" @click="handleSubmitCreateSku">
						{{ skuDrawerSubmitText }}
					</el-button>
				</div>
			</template>
		</BaseDrawer>
	</section>
</template>

<style lang="scss" scoped>
.skus-page {
	display: flex;
	flex-direction: column;
}

.skus-card {
	border: 1px solid #ebeef5;
	border-radius: 6px;
	box-shadow: none;

	:deep(.el-card__body) {
		padding: 20px;
	}
}

.skus-action {
	display: flex;
	align-items: center;
	gap: 12px;
}

.skus-card__toolbar {
	padding-bottom: 16px;
	margin-bottom: 16px;
	border-bottom: 1px solid #ebeef5;
}

.skus-table-h {
	min-height: 625px;
}

.skus-table__pagination {
	display: flex;
	justify-content: flex-end;
	padding-top: 16px;
	margin-top: 16px;
	border-top: 1px solid #ebeef5;
}

.skus-form {
	padding-right: 12px;
}

.skus-tags {
	display: flex;
	flex-wrap: wrap;
	gap: 10px;
	width: 100%;
}

.skus-tags__item {
	margin: 0;
}

.skus-tags__input {
	width: 140px;
}

.skus-tags__button {
	border-style: dashed;
}

.skus-drawer__footer {
	display: flex;
	justify-content: flex-end;
	gap: 12px;
	width: 100%;
}

@media (max-width: 768px) {
	.skus-action {
		flex-wrap: wrap;
	}

	.skus-table__pagination {
		justify-content: center;
	}
}
</style>

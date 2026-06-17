<script setup>
// 优惠券管理页：负责列表展示、分页、优惠券新增与修改抽屉联动
import { computed, onMounted, reactive, ref } from "vue";
import { ElMessage } from "element-plus";
import BaseDrawer from "../../components/BaseDrawer.vue";
import { addCoupon, deleteCoupon, getCouponList, invalidCoupon, modifyCoupon } from "../../api/modules/auth";

const pageSize = 10;
const currentPage = ref(1);
const loading = ref(false);
const totalCount = ref(0);
const createCouponDrawerVisible = ref(false);
const createCouponSubmitting = ref(false);
const createCouponFormRef = ref();
const couponDrawerMode = ref("create");
const editingCouponId = ref(null);

// 优惠券列表：承接后端分页数据
const couponList = ref([]);

// 抽屉表单：新增和修改共用同一份表单状态
const createCouponForm = reactive({
	name: "",
	type: "fullReduction",
	sendCount: 1,
	amount: 1,
	minimumSpend: "",
	sort: 0,
	activityTime: [],
	description: "",
});

// 表单规则：校验优惠券必填项与活动时间完整性
const createCouponRules = {
	name: [{ required: true, message: "请输入优惠券名称", trigger: "blur" }],
	type: [{ required: true, message: "请选择优惠券类型", trigger: "change" }],
	sendCount: [{ required: true, message: "请输入发行量", trigger: "change" }],
	amount: [{ required: true, message: "请输入面值", trigger: "change" }],
	activityTime: [
		{
			validator: (rule, value, callback) => {
				if (!Array.isArray(value) || value.length !== 2 || !value[0] || !value[1]) {
					callback(new Error("请选择活动时间"));
					return;
				}

				callback();
			},
			trigger: "change",
		},
	],
};

// 状态文案：统一控制表格状态显示
const statusLabelMap = {
	pending: "未开始",
	receiving: "领取中",
	invalid: "已失效",
	ended: "已结束",
};

// 状态标签：按业务状态映射不同颜色
const statusTagTypeMap = {
	pending: "info",
	receiving: "danger",
	invalid: "info",
	ended: "info",
};

// 优惠券类型：供表单单选框复用
const couponTypeOptions = [
	{ label: "满减", value: "fullReduction" },
	{ label: "折扣", value: "discount" },
];

// 面值单位：根据类型显示元或折
const couponAmountUnit = computed(() => {
	return createCouponForm.type === "discount" ? "折" : "元";
});

// 抽屉标题：根据新增或修改模式切换文案
const couponDrawerTitle = computed(() => {
	return couponDrawerMode.value === "edit" ? "修改优惠券" : "新增优惠券";
});

// 抽屉提交按钮文案：根据模式切换显示内容
const couponDrawerSubmitText = computed(() => {
	return couponDrawerMode.value === "edit" ? "提交修改" : "提交";
});

// 当前页数据：列表接口已分页，这里直接消费当前页结果
const pagedCouponList = computed(() => couponList.value);

// 列表拉取：按页获取优惠券列表并转换为页面展示结构
async function fetchCouponList(page = currentPage.value) {
	loading.value = true;

	try {
		const data = await getCouponList(page);

		couponList.value = Array.isArray(data?.list)
			? data.list.map((item) => {
					const type = Number(item.type) === 1 ? "discount" : "fullReduction";
					const startDate = item.start_time || "";
					const endDate = item.end_time || "";

					return {
						id: item.id,
						name: item.name || "",
						type,
						status: resolveCouponStatus(startDate, endDate, item.status),
						discountText: buildCouponDiscountTextByItem(type, item.value, item.min_price),
						sendCount: Number(item.total || 0),
						usedCount: Number(item.used || 0),
						amount: Number(item.value || 0),
						minimumSpend: String(item.min_price || ""),
						sort: Number(item.order || 0),
						description: item.desc || "",
						startDate,
						endDate,
						rawStatus: Number(item.status || 0),
					};
				})
			: [];
		totalCount.value = Number(data?.totalCount || 0);
	} catch (error) {
		ElMessage.error(error?.message || "优惠券列表加载失败");
	} finally {
		loading.value = false;
	}
}

onMounted(() => {
	fetchCouponList();
});

// 时间格式化：统一输出表格展示所需日期文本
function formatDateTime(value) {
	const date = new Date(value);
	const year = date.getFullYear();
	const month = `${date.getMonth() + 1}`.padStart(2, "0");
	const day = `${date.getDate()}`.padStart(2, "0");
	const hours = `${date.getHours()}`.padStart(2, "0");
	const minutes = `${date.getMinutes()}`.padStart(2, "0");
	const seconds = `${date.getSeconds()}`.padStart(2, "0");
	return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
}

// 时间转时间戳：提交接口时转换为秒级时间戳
function toUnixTimestamp(value) {
	return Math.floor(new Date(value).getTime() / 1000);
}

// 提交参数组装：统一生成新增和修改接口的请求体
function buildCouponSubmitPayload() {
	const [startTime, endTime] = createCouponForm.activityTime;

	return {
		name: createCouponForm.name.trim(),
		type: createCouponForm.type === "discount" ? 1 : 0,
		value: Number(createCouponForm.amount || 0),
		total: Number(createCouponForm.sendCount || 0),
		min_price: Number(createCouponForm.minimumSpend || 0),
		start_time: toUnixTimestamp(startTime),
		end_time: toUnixTimestamp(endTime),
		order: Number(createCouponForm.sort || 0),
	};
}

// 表单重置：关闭抽屉时恢复表单初始状态
function resetCreateCouponForm() {
	couponDrawerMode.value = "create";
	editingCouponId.value = null;
	createCouponForm.name = "";
	createCouponForm.type = "fullReduction";
	createCouponForm.sendCount = 1;
	createCouponForm.amount = 1;
	createCouponForm.minimumSpend = "";
	createCouponForm.sort = 0;
	createCouponForm.activityTime = [];
	createCouponForm.description = "";
	createCouponFormRef.value?.clearValidate();
}

// 抽屉关闭前：先重置表单再继续关闭流程
function handleCloseCreateCouponDrawer(done) {
	resetCreateCouponForm();
	done();
}

// 抽屉取消：手动关闭并清空本次填写内容
function handleCancelCreateCoupon() {
	createCouponDrawerVisible.value = false;
	resetCreateCouponForm();
}

// 新增入口：打开空白优惠券抽屉
function handleCreateCoupon() {
	resetCreateCouponForm();
	createCouponDrawerVisible.value = true;
}

// 编辑回显：将当前行数据带入抽屉表单
function openEditCouponDrawer(row) {
	resetCreateCouponForm();
	couponDrawerMode.value = "edit";
	editingCouponId.value = row.id;
	createCouponForm.name = row.name || "";
	createCouponForm.type = row.type || "fullReduction";
	createCouponForm.sendCount = Number(row.sendCount || 1);
	createCouponForm.amount = Number(row.amount || 1);
	createCouponForm.minimumSpend = String(row.minimumSpend || "");
	createCouponForm.sort = Number(row.sort || 0);
	createCouponForm.activityTime = [new Date(row.startDate), new Date(row.endDate)];
	createCouponForm.description = row.description || "";
	createCouponDrawerVisible.value = true;
}

// 分页切换：更新当前页码并重新拉取列表
async function handlePageChange(page) {
	currentPage.value = page;
	await fetchCouponList(page);
}

// 状态文本获取：根据状态返回中文描述
function getCouponStatusLabel(status) {
	return statusLabelMap[status] || "未知状态";
}

// 状态标签类型：根据状态返回 tag 颜色类型
function getCouponStatusTagType(status) {
	return statusTagTypeMap[status] || "info";
}

// 高亮判断：领取中的优惠券使用红色高亮卡片
function isReceivingCoupon(status) {
	return status === "receiving";
}

// 状态计算：根据后端开始结束时间和状态字段推导页面状态
function resolveCouponStatus(startDate, endDate, status) {
	if (Number(status) === 0) {
		return "invalid";
	}

	const now = Date.now();
	const start = new Date(startDate).getTime();
	const end = new Date(endDate).getTime();

	if (Number.isFinite(start) && now < start) {
		return "pending";
	}

	if (Number.isFinite(end) && now > end) {
		return "ended";
	}

	return "receiving";
}

// 优惠文案：按类型生成满减或折扣展示文本
function buildCouponDiscountText(form) {
	if (form.type === "discount") {
		return `${Number(form.amount)}折`;
	}

	const minimumSpend = String(form.minimumSpend || "").trim() || "0";
	return `满${minimumSpend}减${Number(form.amount)}元`;
}

// 列表优惠文案：按后端字段转换为表格展示文本
function buildCouponDiscountTextByItem(type, value, minimumSpend) {
	if (type === "discount") {
		return `${Number(value || 0)}折`;
	}

	return `满${String(minimumSpend || "0")}减${Number(value || 0)}元`;
}

// 抽屉提交：按当前模式调用新增或修改接口
async function handleSubmitCreateCoupon() {
	if (!createCouponFormRef.value) {
		return;
	}

	const isValid = await createCouponFormRef.value.validate().catch(() => false);
	if (!isValid) {
		return;
	}

	createCouponSubmitting.value = true;

	try {
		const submitPayload = buildCouponSubmitPayload();
		const couponName = createCouponForm.name.trim();

		if (couponDrawerMode.value === "edit" && editingCouponId.value) {
			await modifyCoupon(editingCouponId.value, submitPayload);
			await fetchCouponList(currentPage.value);
			ElMessage.success(`${couponName} 修改成功`);
		} else {
			await addCoupon(submitPayload);
			currentPage.value = 1;
			await fetchCouponList(1);
			ElMessage.success(`${couponName} 新增成功`);
		}

		createCouponDrawerVisible.value = false;
		resetCreateCouponForm();
	} catch (error) {
		ElMessage.error(error?.message || (couponDrawerMode.value === "edit" ? "优惠券修改失败" : "优惠券新增失败"));
	} finally {
		createCouponSubmitting.value = false;
	}
}

// 失效操作：将领取中的优惠券标记为失效
async function handleInvalidateCoupon(row) {
	try {
		await invalidCoupon(row.id, { status: 0 });
		await fetchCouponList(currentPage.value);
		ElMessage.success(`${row.name} 已设为失效`);
	} catch (error) {
		ElMessage.error(error?.message || "优惠券失效失败");
	}
}

// 删除操作：移除当前优惠券并处理分页回退
async function handleDeleteCoupon(row) {
	try {
		await deleteCoupon(row.id);

		const nextTotalCount = Math.max(0, totalCount.value - 1);
		const nextMaxPage = Math.max(1, Math.ceil(nextTotalCount / pageSize));

		if (currentPage.value > nextMaxPage) {
			currentPage.value = nextMaxPage;
		}

		await fetchCouponList(currentPage.value);
		ElMessage.success(`${row.name} 已删除`);
	} catch (error) {
		ElMessage.error(error?.message || "优惠券删除失败");
	}
}

// 操作按钮集合：按状态控制每行展示的按钮
function getCouponActions(row) {
	if (row.status === "pending") {
		return ["edit", "delete"];
	}

	if (row.status === "receiving") {
		return ["invalidate"];
	}

	return ["delete"];
}
</script>

<template>
	<section class="coupon-page">
		<el-card shadow="never" class="coupon-card coupon-table-h">
			<div class="coupon-action coupon-card__toolbar">
				<el-button type="primary" @click="handleCreateCoupon">新增优惠券</el-button>
			</div>

			<el-table :data="pagedCouponList" border stripe v-loading="loading">
				<el-table-column label="优惠券名称" min-width="320">
					<template #default="{ row }">
						<div class="coupon-name-card" :class="{ 'coupon-name-card--active': isReceivingCoupon(row.status) }">
							<div class="coupon-name-card__main">
								<div class="coupon-name-card__title">{{ row.name }}</div>
								<div class="coupon-name-card__date">{{ row.startDate }} 到 {{ row.endDate }}</div>
							</div>
						</div>
					</template>
				</el-table-column>

				<el-table-column label="状态" width="120" align="center">
					<template #default="{ row }">
						<el-tag :type="getCouponStatusTagType(row.status)" effect="light">
							{{ getCouponStatusLabel(row.status) }}
						</el-tag>
					</template>
				</el-table-column>

				<el-table-column prop="discountText" label="优惠" min-width="150" />
				<el-table-column prop="sendCount" label="发放数量" width="120" align="center" />
				<el-table-column prop="usedCount" label="已使用" width="120" align="center" />

				<el-table-column label="操作" width="160" fixed="right" align="center">
					<template #default="{ row }">
						<el-button
							v-if="getCouponActions(row).includes('edit')"
							text
							type="primary"
							@click="openEditCouponDrawer(row)">
							修改
						</el-button>

						<el-popconfirm
							v-if="getCouponActions(row).includes('delete')"
							title="是否确认删除该优惠券？"
							confirm-button-text="确认"
							cancel-button-text="取消"
							@confirm="handleDeleteCoupon(row)">
							<template #reference>
								<el-button text type="danger">删除</el-button>
							</template>
						</el-popconfirm>

						<el-popconfirm
							v-if="getCouponActions(row).includes('invalidate')"
							title="是否确认失效该优惠券？"
							confirm-button-text="确认"
							cancel-button-text="取消"
							@confirm="handleInvalidateCoupon(row)">
							<template #reference>
								<el-button text type="warning">失效</el-button>
							</template>
						</el-popconfirm>
					</template>
				</el-table-column>
			</el-table>

			<div class="coupon-table__pagination">
				<el-pagination
					background
					layout="prev, pager, next"
					:current-page="currentPage"
					:page-size="pageSize"
					:total="totalCount"
					@current-change="handlePageChange" />
			</div>
		</el-card>

		<BaseDrawer
			v-model="createCouponDrawerVisible"
			:title="couponDrawerTitle"
			size="560px"
			destroy-on-close
			:before-close="handleCloseCreateCouponDrawer">
			<el-form
				ref="createCouponFormRef"
				:model="createCouponForm"
				:rules="createCouponRules"
				label-width="96px"
				class="coupon-form">
				<el-form-item label="优惠券名称" prop="name">
					<el-input v-model="createCouponForm.name" placeholder="请输入优惠券名称" clearable />
				</el-form-item>

				<el-form-item label="类型" prop="type">
					<el-radio-group v-model="createCouponForm.type">
						<el-radio-button v-for="option in couponTypeOptions" :key="option.value" :label="option.value">
							{{ option.label }}
						</el-radio-button>
					</el-radio-group>
				</el-form-item>

				<el-form-item label="发行量" prop="sendCount">
					<el-input-number v-model="createCouponForm.sendCount" :min="1" :max="99999" />
				</el-form-item>

				<el-form-item label="面值" prop="amount">
					<el-input v-model="createCouponForm.amount" class="coupon-form__amount" placeholder="请输入面值" clearable>
						<template #append>{{ couponAmountUnit }}</template>
					</el-input>
				</el-form-item>

				<el-form-item label="最低使用" prop="minimumSpend">
					<el-input v-model="createCouponForm.minimumSpend" placeholder="请输入最低使用金额" clearable />
				</el-form-item>

				<el-form-item label="排序" prop="sort">
					<el-input-number v-model="createCouponForm.sort" :min="0" :max="9999" />
				</el-form-item>

				<el-form-item label="活动时间" prop="activityTime">
					<el-date-picker
						v-model="createCouponForm.activityTime"
						type="datetimerange"
						start-placeholder="开始时间"
						end-placeholder="结束时间"
						range-separator="至"
						class="coupon-form__daterange" />
				</el-form-item>

				<el-form-item label="描述" prop="description">
					<el-input v-model="createCouponForm.description" type="textarea" :rows="4" placeholder="请输入优惠券描述" />
				</el-form-item>
			</el-form>

			<template #footer>
				<div class="coupon-drawer__footer">
					<el-button @click="handleCancelCreateCoupon">取消</el-button>
					<el-button type="primary" :loading="createCouponSubmitting" @click="handleSubmitCreateCoupon">
						{{ couponDrawerSubmitText }}
					</el-button>
				</div>
			</template>
		</BaseDrawer>
	</section>
</template>

<style lang="scss" scoped>
.coupon-page {
	display: flex;
	flex-direction: column;
}

.coupon-card {
	border: 1px solid #ebeef5;
	border-radius: 6px;
	box-shadow: none;

	:deep(.el-card__body) {
		padding: 20px;
	}
}

.coupon-action {
	display: flex;
	align-items: center;
	gap: 12px;
}

.coupon-card__toolbar {
	padding-bottom: 16px;
	margin-bottom: 16px;
	border-bottom: 1px solid #ebeef5;
}

.coupon-table-h {
	min-height: 625px;
}

.coupon-table__pagination {
	display: flex;
	justify-content: flex-end;
	padding-top: 16px;
	margin-top: 16px;
	border-top: 1px solid #ebeef5;
}

.coupon-name-card {
	display: flex;
	align-items: center;
	min-height: 78px;
	padding: 14px 16px;
	background: #f5f7fa;
	border: 1px dashed #c0c4cc;
	border-radius: 8px;
	transition: all 0.2s ease;
}

.coupon-name-card--active {
	background: #fff1f0;
	border-color: #f56c6c;
}

.coupon-name-card__main {
	display: flex;
	flex-direction: column;
	gap: 8px;
	min-width: 0;
}

.coupon-name-card__title {
	font-size: 14px;
	font-weight: 600;
	line-height: 1.4;
	color: #606266;
	word-break: break-all;
}

.coupon-name-card__date {
	font-size: 12px;
	line-height: 1.4;
	color: #909399;
}

.coupon-name-card--active .coupon-name-card__title,
.coupon-name-card--active .coupon-name-card__date {
	color: #f56c6c;
}

.coupon-form {
	padding-right: 12px;
}

.coupon-form__unit {
	display: inline-flex;
	align-items: center;
	padding-right: 4px;
	color: #606266;
}

.coupon-form__daterange {
	width: 100%;
}

.coupon-drawer__footer {
	display: flex;
	justify-content: flex-end;
	gap: 12px;
	width: 100%;
}

@media (max-width: 768px) {
	.coupon-action {
		flex-wrap: wrap;
	}

	.coupon-table__pagination {
		justify-content: center;
	}
}
</style>

<script setup>
// 商品管理页面：负责列表查询、标签切换、分页展示与商品基础抽屉交互
import { computed, onMounted, reactive, ref } from "vue";
import { ElMessage } from "element-plus";
import { Plus } from "@element-plus/icons-vue";
import BaseDrawer from "../../components/BaseDrawer.vue";
import ImageContentArea from "../../components/ImageContentArea.vue";
import Imagefenlei from "../../components/Imagefenlei.vue";
import GoodsSkuDrawer from "./components/GoodsSkuDrawer.vue";
import imagePlaceholder from "../../assets/mr-1.jpg";
import {
	addGoods,
	deleteGoods,
	getClassifiedImages,
	getGoodsList,
	getImageliebiao,
	modifyGoods,
} from "../../api/modules/auth";

const pageSize = 10;
const categoryPageSize = 6;
const imagePageSize = 8;

const currentPage = ref(1);
const activeTab = ref("all");
const goodsTableRef = ref();
const selectedGoodsIds = ref([]);
const goodsList = ref([]);
const totalCount = ref(0);
const categoryOptions = ref([]);
const loading = ref(false);

const createGoodsDrawerVisible = ref(false);
const createGoodsSubmitting = ref(false);
const createGoodsFormRef = ref();
const goodsDrawerMode = ref("create");
const editingGoodsId = ref(null);
const goodsSkuDrawerVisible = ref(false);
const currentGoodsSkuSource = ref(null);
const imageSelectorDialogVisible = ref(false);
const imageSelectorLoading = ref(false);
const imageSelectorSubmitting = ref(false);

const currentImageCategoryPage = ref(1);
const currentImagePage = ref(1);
const imageCategoryTotalCount = ref(0);
const imageTotalCount = ref(0);
const imageCategories = ref([]);
const imageList = ref([]);
const activeImageCategoryId = ref("");
const selectedImageId = ref("");
const selectedImageItem = ref(null);

let imageCategoryRequestId = 0;
let imageListRequestId = 0;

// 顶部标签：用于切换商品列表场景
const goodsTabs = [
	{ label: "全部", value: "all" },
	{ label: "审核中", value: "checking" },
	{ label: "出售中", value: "saling" },
	{ label: "已下架", value: "off" },
	{ label: "库存预警", value: "min_stock" },
	{ label: "回收站", value: "delete" },
];

// 搜索表单：维护关键词和商品分类筛选条件
const searchForm = reactive({
	keyword: "",
	category: "",
});

// 新增商品表单：维护抽屉中的录入状态
const createGoodsForm = reactive({
	name: "",
	cover: "",
	categoryId: "",
	description: "",
	unit: "",
	stock: "",
	stockWarning: "",
	sellPrice: "",
	marketPrice: "",
	stockVisible: "show",
	putOnSale: "warehouse",
});

// 新增商品规则：校验本次接口要求的关键字段
const createGoodsRules = {
	name: [{ required: true, message: "请输入商品名称", trigger: "blur" }],
	cover: [{ required: true, message: "请选择商品封面", trigger: "change" }],
	categoryId: [{ required: true, message: "请选择商品分类", trigger: "change" }],
	unit: [{ required: true, message: "请输入单位", trigger: "blur" }],
	stock: [{ required: true, message: "请输入总库存", trigger: "blur" }],
	sellPrice: [{ required: true, message: "请输入最低销售价", trigger: "blur" }],
};

// 商品状态映射：统一表格状态标签展示
const goodsStatusMap = {
	onSale: { label: "上架", type: "success" },
	warehouse: { label: "仓库", type: "info" },
};

// 审核状态映射：统一审核状态标签展示
const auditStatusMap = {
	auditing: { label: "审核中", type: "warning" },
	approved: { label: "通过", type: "success" },
	rejected: { label: "拒绝", type: "danger" },
};

// 审核列显示：回收站不展示审核列
const showAuditColumn = computed(() => activeTab.value !== "delete");

// 行内操作显示：回收站不展示常规行操作
const showRowActions = computed(() => activeTab.value !== "delete");

// 工具栏操作：按当前标签控制可用批量操作
const visibleToolbarActions = computed(() => {
	const actionMap = {
		all: ["create", "batchDelete"],
		checking: ["create", "batchDelete"],
		saling: ["create", "batchDelete", "takeOffSale"],
		off: ["create", "batchDelete", "putOnSale"],
		min_stock: ["create", "batchDelete"],
		delete: ["create", "restore", "destroy"],
	};

	return actionMap[activeTab.value] || actionMap.all;
});

// 当前页商品数据：接口已分页，这里直接消费当前页列表
const pagedGoodsList = computed(() => goodsList.value);

// 图库分类总页数：用于左侧分类分页控制
const totalImageCategoryPages = computed(() =>
	Math.max(1, Math.ceil(imageCategoryTotalCount.value / categoryPageSize)),
);

// 当前图库分类：直接消费后端当前页返回结果
const pagedImageCategories = computed(() => imageCategories.value);

// 当前图库图片：直接消费后端当前页返回结果
const pagedCurrentImages = computed(() => imageList.value);

// 抽屉标题：按新增或修改模式切换文案
const goodsDrawerTitle = computed(() => (goodsDrawerMode.value === "edit" ? "修改商品" : "新增商品"));

// 抽屉提交文案：按新增或修改模式切换底部按钮文字
const goodsDrawerSubmitText = computed(() => (goodsDrawerMode.value === "edit" ? "提交修改" : "提交"));

// 商品字段格式化：把后端结构映射为页面现有展示结构
function formatGoodsItem(item = {}) {
	const stock = Number(item.stock || 0);
	const minStock = Number(item.min_stock || 0);
	const isChecked = Number(item.ischeck || 0);
	const status = Number(item.status || 0);

	let scene = activeTab.value;
	if (stock > 0 && minStock > 0 && stock <= minStock) {
		scene = "min_stock";
	}
	if (item.delete_time) {
		scene = "delete";
	}

	return {
		id: item.id,
		name: item.title || "",
		cover: item.cover || "",
		sellPrice: item.min_price || "0.00",
		marketPrice: item.min_oprice || "0.00",
		category: item.category?.name || "",
		createTime: item.create_time || "",
		sales: Number(item.sale_count || 0),
		goodsStatus: status === 1 ? "onSale" : "warehouse",
		auditStatus: isChecked === 1 ? "approved" : "auditing",
		scene,
		stock,
		raw: item,
	};
}

// 分类格式化：兼容现有下拉选择结构
function formatCategoryOptions(cates = []) {
	return (Array.isArray(cates) ? cates : []).map((item) => ({
		label: item.name || "",
		value: item.id,
	}));
}

// 图片格式化：统一图库选图所需字段结构
function formatImageItem(item = {}) {
	return {
		id: item.id,
		name: item.name || item.path || "未命名图片",
		url: item.url || imagePlaceholder,
		path: item.path || "",
		categoryId: item.image_class_id,
		raw: item,
	};
}

// 当前已选封面：供封面选择卡片区域回显
const selectedCoverPreview = computed(() => ({
	name: selectedImageItem.value?.name || "商品封面",
	url: createGoodsForm.cover || "",
}));

// 列表拉取：统一承接商品列表、总数和分类数据
async function fetchGoodsList(page = currentPage.value) {
	loading.value = true;

	try {
		const requestParams = {
			tab: activeTab.value,
			title: searchForm.keyword.trim(),
			limit: pageSize,
		};

		// 分类参数：仅在用户明确选择分类时传递
		if (searchForm.category !== "" && searchForm.category !== null && searchForm.category !== undefined) {
			requestParams.category_id = searchForm.category;
		}

		const data = await getGoodsList(page, requestParams);
		const list = Array.isArray(data?.list) ? data.list : [];

		goodsList.value = list.map(formatGoodsItem);
		totalCount.value = Number(data?.totalCount || 0);

		if (Array.isArray(data?.cates) && data.cates.length) {
			categoryOptions.value = formatCategoryOptions(data.cates);
		}
	} catch (error) {
		ElMessage.error(error?.message || "商品列表加载失败");
	} finally {
		loading.value = false;
	}
}

// 图库分类拉取：按页获取左侧分类数据并联动默认选中项
async function fetchImageCategories(page = currentImageCategoryPage.value) {
	const requestId = ++imageCategoryRequestId;
	imageSelectorLoading.value = true;

	try {
		const data = await getImageliebiao(page, {
			limit: String(categoryPageSize),
		});

		if (requestId !== imageCategoryRequestId) {
			return;
		}

		imageCategories.value = Array.isArray(data?.list) ? data.list : [];
		imageCategoryTotalCount.value = Number(data?.totalCount || 0);

		if (!imageCategories.value.length) {
			activeImageCategoryId.value = "";
			imageList.value = [];
			imageTotalCount.value = 0;
			return;
		}

		const hasActiveCategory = imageCategories.value.some((item) => item.id === activeImageCategoryId.value);
		if (!hasActiveCategory) {
			activeImageCategoryId.value = imageCategories.value[0].id;
			currentImagePage.value = 1;
		}

		await fetchClassifiedImageList(activeImageCategoryId.value, currentImagePage.value);
	} catch (error) {
		if (requestId !== imageCategoryRequestId) {
			return;
		}

		ElMessage.error(error?.message || "图片分类加载失败");
	} finally {
		if (requestId === imageCategoryRequestId) {
			imageSelectorLoading.value = false;
		}
	}
}

// 图库图片拉取：根据当前分类和页码联动右侧图片内容区
async function fetchClassifiedImageList(categoryId = activeImageCategoryId.value, page = currentImagePage.value) {
	const requestId = ++imageListRequestId;

	if (!categoryId) {
		imageList.value = [];
		imageTotalCount.value = 0;
		return;
	}

	imageSelectorLoading.value = true;

	try {
		const data = await getClassifiedImages(categoryId, page, {
			limit: String(imagePageSize),
		});

		if (requestId !== imageListRequestId) {
			return;
		}

		imageList.value = Array.isArray(data?.list) ? data.list.map(formatImageItem) : [];
		imageTotalCount.value = Number(data?.totalCount || 0);

		// 单选回显：如果当前页已不包含选中项，则清空本次弹窗选择态
		if (selectedImageId.value && !imageList.value.some((item) => item.id === selectedImageId.value)) {
			selectedImageId.value = "";
		}
	} catch (error) {
		if (requestId !== imageListRequestId) {
			return;
		}

		ElMessage.error(error?.message || "分类图片加载失败");
	} finally {
		if (requestId === imageListRequestId) {
			imageSelectorLoading.value = false;
		}
	}
}

onMounted(() => {
	fetchGoodsList();
});

// 标签切换：切换后回到第一页并重新拉取
async function handleTabChange() {
	currentPage.value = 1;
	clearGoodsSelection();
	await fetchGoodsList(1);
}

// 搜索提交：带当前筛选条件重新拉取第一页
async function handleSearch() {
	currentPage.value = 1;
	clearGoodsSelection();
	await fetchGoodsList(1);
}

// 条件重置：恢复初始条件并重新查询
async function handleReset() {
	searchForm.keyword = "";
	searchForm.category = "";
	currentPage.value = 1;
	clearGoodsSelection();
	await fetchGoodsList(1);
}

// 分页切换：按页重新请求接口
async function handlePageChange(page) {
	currentPage.value = page;
	clearGoodsSelection();
	await fetchGoodsList(page);
}

// 表格多选：同步当前选中的商品 ID
function handleSelectionChange(rows) {
	selectedGoodsIds.value = rows.map((item) => item.id);
}

// 清空多选：用于分页和筛选切换后的选中重置
function clearGoodsSelection() {
	selectedGoodsIds.value = [];
	goodsTableRef.value?.clearSelection();
}

// 商品状态文案：根据状态返回展示文本
function getGoodsStatusLabel(status) {
	return goodsStatusMap[status]?.label || "未知状态";
}

// 商品状态类型：根据状态返回标签类型
function getGoodsStatusType(status) {
	return goodsStatusMap[status]?.type || "info";
}

// 审核状态文案：根据状态返回展示文本
function getAuditStatusLabel(status) {
	return auditStatusMap[status]?.label || "未知状态";
}

// 审核状态类型：根据状态返回标签类型
function getAuditStatusType(status) {
	return auditStatusMap[status]?.type || "info";
}

// 审核按钮显示：审核中的商品展示通过和拒绝按钮
function shouldShowAuditButtons(row) {
	if (!showAuditColumn.value) {
		return false;
	}

	return row.auditStatus === "auditing";
}

// 审核结果显示：非审核中的商品展示审核结果标签
function shouldShowAuditResult(row) {
	if (!showAuditColumn.value) {
		return false;
	}

	return row.auditStatus !== "auditing";
}

// 表单重置：统一恢复新增商品抽屉初始状态
function resetCreateGoodsForm() {
	goodsDrawerMode.value = "create";
	editingGoodsId.value = null;
	createGoodsForm.name = "";
	createGoodsForm.cover = "";
	createGoodsForm.categoryId = "";
	createGoodsForm.description = "";
	createGoodsForm.unit = "";
	createGoodsForm.stock = "";
	createGoodsForm.stockWarning = "";
	createGoodsForm.sellPrice = "";
	createGoodsForm.marketPrice = "";
	createGoodsForm.stockVisible = "show";
	createGoodsForm.putOnSale = "warehouse";
	createGoodsFormRef.value?.clearValidate();
	resetImageSelectorState();
	selectedImageItem.value = null;
}

// 编辑回显：点击修改时复用新增抽屉并回填当前商品数据
function openEditGoodsDrawer(row) {
	resetCreateGoodsForm();
	goodsDrawerMode.value = "edit";
	editingGoodsId.value = row?.id || null;
	createGoodsForm.name = row?.name || "";
	createGoodsForm.cover = row?.cover || "";
	createGoodsForm.categoryId = row?.raw?.category_id ?? row?.raw?.category?.id ?? "";
	createGoodsForm.description = row?.raw?.desc || "";
	createGoodsForm.unit = row?.raw?.unit || "";
	createGoodsForm.stock = String(row?.raw?.stock ?? row?.stock ?? "");
	createGoodsForm.stockWarning = String(row?.raw?.min_stock ?? "");
	createGoodsForm.sellPrice = String(row?.raw?.min_price ?? row?.sellPrice ?? "");
	createGoodsForm.marketPrice = String(row?.raw?.min_oprice ?? row?.marketPrice ?? "");
	createGoodsForm.stockVisible = Number(row?.raw?.stock_display ?? 1) === 1 ? "show" : "hide";
	createGoodsForm.putOnSale = row?.goodsStatus === "onSale" ? "sale" : "warehouse";
	selectedImageItem.value = row?.cover
		? {
				id: row?.id || "",
				name: row?.name || "商品封面",
				url: row.cover,
			}
		: null;
	createGoodsDrawerVisible.value = true;
}

// 选图状态重置：用于关闭对话框后恢复本轮图库选择态
function resetImageSelectorState() {
	currentImageCategoryPage.value = 1;
	currentImagePage.value = 1;
	imageCategoryTotalCount.value = 0;
	imageTotalCount.value = 0;
	imageCategories.value = [];
	imageList.value = [];
	activeImageCategoryId.value = "";
	selectedImageId.value = "";
}

// 新增商品参数构建：统一完成表单字段映射和类型转换
function buildCreateGoodsPayload() {
	return {
		title: createGoodsForm.name.trim(),
		category_id: Number(createGoodsForm.categoryId),
		cover: createGoodsForm.cover.trim(),
		desc: createGoodsForm.description.trim(),
		unit: createGoodsForm.unit.trim(),
		stock: Number(createGoodsForm.stock || 0),
		min_stock: Number(createGoodsForm.stockWarning || 0),
		status: createGoodsForm.putOnSale === "sale" ? 1 : 0,
		stock_display: createGoodsForm.stockVisible === "show" ? 1 : 0,
		min_price: Number(createGoodsForm.sellPrice || 0),
		min_oprice: Number(createGoodsForm.marketPrice || 0),
	};
}

// 抽屉关闭前：先清空表单，再继续关闭流程
function handleCloseCreateGoodsDrawer(done) {
	resetCreateGoodsForm();
	done();
}

// 抽屉取消：手动关闭并重置表单
function handleCancelCreateGoods() {
	createGoodsDrawerVisible.value = false;
	resetCreateGoodsForm();
}

// 新增入口：打开空白商品抽屉
function handleCreateGoods() {
	resetCreateGoodsForm();
	goodsDrawerMode.value = "create";
	createGoodsDrawerVisible.value = true;
}

// 商品规格入口：打开商品规格抽屉，后续承接单规格与多规格配置
function handleOpenGoodsSkuDrawer(row) {
	currentGoodsSkuSource.value = row?.raw || row || null;
	goodsSkuDrawerVisible.value = true;
}

// 封面上传点击：打开图库选图对话框并拉取左侧分类与右侧图片
async function handleOpenImageSelector() {
	imageSelectorDialogVisible.value = true;
	resetImageSelectorState();
	await fetchImageCategories(1);
}

// 选图弹窗关闭：仅重置本轮图库选择态，不清空已回填封面
function handleCloseImageSelectorDialog() {
	imageSelectorDialogVisible.value = false;
	resetImageSelectorState();
}

// 图库分类选择：切换分类时联动右侧图片列表
async function handleSelectImageCategory(categoryId) {
	activeImageCategoryId.value = categoryId;
	currentImagePage.value = 1;
	selectedImageId.value = "";
	await fetchClassifiedImageList(categoryId, 1);
}

// 图库分类上一页：切换左侧分类分页并重新拉取
async function handlePrevImageCategoryPage() {
	if (currentImageCategoryPage.value <= 1) {
		return;
	}

	currentImageCategoryPage.value -= 1;
	await fetchImageCategories(currentImageCategoryPage.value);
}

// 图库分类下一页：切换左侧分类分页并重新拉取
async function handleNextImageCategoryPage() {
	if (currentImageCategoryPage.value >= totalImageCategoryPages.value) {
		return;
	}

	currentImageCategoryPage.value += 1;
	await fetchImageCategories(currentImageCategoryPage.value);
}

// 图库图片分页：翻页时联动当前分类下的后端图片列表
async function handleImageSelectorPageChange(page) {
	currentImagePage.value = page;
	await fetchClassifiedImageList(activeImageCategoryId.value, page);
}

// 图片单选：记录本轮选中的图片对象
function handleSelectImage(imageId, item) {
	selectedImageId.value = imageId;
	selectedImageItem.value = item || null;
}

// 选中确认：将图片 URL 回填到新增商品封面
function handleConfirmSelectedImage() {
	if (!selectedImageItem.value?.url) {
		ElMessage.warning("请先选择一张图片");
		return;
	}

	createGoodsForm.cover = selectedImageItem.value.url;
	imageSelectorDialogVisible.value = false;
	createGoodsFormRef.value?.validateField("cover").catch(() => false);
	resetImageSelectorState();
}

// 抽屉提交：校验后按当前模式执行新增或修改
async function handleSubmitCreateGoods() {
	if (!createGoodsFormRef.value) {
		return;
	}

	const isValid = await createGoodsFormRef.value.validate().catch(() => false);
	if (!isValid) {
		return;
	}

	createGoodsSubmitting.value = true;

	try {
		const payload = buildCreateGoodsPayload();
		const goodsName = payload.title;

		if (goodsDrawerMode.value === "edit" && editingGoodsId.value) {
			await modifyGoods(editingGoodsId.value, payload);
		} else {
			await addGoods(payload);
		}

		const refreshPage = activeTab.value === "all" ? 1 : currentPage.value;
		currentPage.value = refreshPage;
		await fetchGoodsList(refreshPage);

		ElMessage.success(`${goodsName} ${goodsDrawerMode.value === "edit" ? "修改成功" : "新增成功"}`);
		createGoodsDrawerVisible.value = false;
		resetCreateGoodsForm();
	} catch (error) {
		ElMessage.error(error?.message || (goodsDrawerMode.value === "edit" ? "商品修改失败" : "商品新增失败"));
	} finally {
		createGoodsSubmitting.value = false;
	}
}

// 单条删除：暂保留原有占位交互
function handleDeleteGoods(row) {
	ElMessage.info(`${row.name} 删除功能待接入`);
}

// 批量删除：调用批量删除接口并在成功后刷新当前列表
async function handleBatchDelete() {
	if (!selectedGoodsIds.value.length) {
		ElMessage.warning("请先选择要删除的商品");
		return;
	}

	try {
		await deleteGoods({
			ids: [...selectedGoodsIds.value],
		});

		const nextTotal = Math.max(0, totalCount.value - selectedGoodsIds.value.length);
		const maxPage = Math.max(1, Math.ceil(nextTotal / pageSize));
		const refreshPage = Math.min(currentPage.value, maxPage);

		currentPage.value = refreshPage;
		clearGoodsSelection();
		await fetchGoodsList(refreshPage);

		ElMessage.success("批量删除成功");
	} catch (error) {
		ElMessage.error(error?.message || "批量删除失败");
	}
}

// 恢复商品：暂保留原有占位交互
function handleRestoreGoods() {
	if (!selectedGoodsIds.value.length) {
		ElMessage.warning("请先选择要恢复的商品");
		return;
	}

	ElMessage.info("恢复商品功能待接入");
}

// 彻底删除：暂保留原有占位交互
function handleDestroyGoods() {
	if (!selectedGoodsIds.value.length) {
		ElMessage.warning("请先选择要彻底删除的商品");
		return;
	}

	ElMessage.info("彻底删除功能待接入");
}

// 批量上架：暂保留原有占位交互
function handleBatchPutOnSale() {
	if (!selectedGoodsIds.value.length) {
		ElMessage.warning("请先选择要上架的商品");
		return;
	}

	ElMessage.info("批量上架功能待接入");
}

// 批量下架：暂保留原有占位交互
function handleBatchTakeOffSale() {
	if (!selectedGoodsIds.value.length) {
		ElMessage.warning("请先选择要下架的商品");
		return;
	}

	ElMessage.info("批量下架功能待接入");
}

// 审核通过：暂保留原有占位交互
function handleApproveGoods(row) {
	ElMessage.info(`${row.name} 审核通过功能待接入`);
}

// 审核拒绝：暂保留原有占位交互
function handleRejectGoods(row) {
	ElMessage.info(`${row.name} 审核拒绝功能待接入`);
}

// 其他操作：统一承接尚未接入的按钮
function handleGoodsActionPlaceholder(action, row) {
	const actionLabelMap = {
		sku: "商品规格",
		banner: "设置轮播图",
		detail: "商品详情",
	};

	ElMessage.info(`${row.name} 的${actionLabelMap[action] || "操作"}功能待接入`);
}

</script>

<template>
	<section class="goods-page">
		<!-- 顶部标签区：用于切换商品列表场景 -->
		<el-tabs v-model="activeTab" class="goods-tabs" @tab-change="handleTabChange">
			<el-tab-pane v-for="item in goodsTabs" :key="item.value" :label="item.label" :name="item.value" />
		</el-tabs>

		<!-- 底部卡片：统一承载搜索区、按钮区、表格区与分页 -->
		<el-card shadow="never" class="goods-card goods-table-h">
			<!-- 搜索区：提供关键词与商品分类筛选 -->
			<el-form :inline="true" :model="searchForm" class="goods-search goods-card__toolbar">
				<el-form-item label="关键词">
					<el-input
						v-model="searchForm.keyword"
						placeholder="请输入商品名称、分类或 ID"
						clearable
						@keyup.enter="handleSearch" />
				</el-form-item>

				<el-form-item label="商品分类">
					<el-select v-model="searchForm.category" placeholder="请选择商品分类" clearable class="goods-search__select">
						<el-option v-for="item in categoryOptions" :key="item.value" :label="item.label" :value="item.value" />
					</el-select>
				</el-form-item>

				<el-form-item>
					<el-button type="primary" @click="handleSearch">搜索</el-button>
					<el-button @click="handleReset">重置</el-button>
				</el-form-item>
			</el-form>

			<!-- 按钮区：按当前标签动态展示可用批量操作 -->
			<div class="goods-action goods-card__toolbar">
				<template v-if="visibleToolbarActions.length">
					<el-button v-if="visibleToolbarActions.includes('create')" type="primary" @click="handleCreateGoods">
						新增
					</el-button>

					<el-popconfirm
						v-if="visibleToolbarActions.includes('batchDelete')"
						title="是否确认批量删除已选中的商品？"
						confirm-button-text="确认"
						cancel-button-text="取消"
						@confirm="handleBatchDelete">
						<template #reference>
							<el-button type="danger" plain>批量删除</el-button>
						</template>
					</el-popconfirm>

					<el-button v-if="visibleToolbarActions.includes('putOnSale')" @click="handleBatchPutOnSale">上架</el-button>
					<el-button v-if="visibleToolbarActions.includes('takeOffSale')" @click="handleBatchTakeOffSale"
						>下架</el-button
					>
					<el-button v-if="visibleToolbarActions.includes('restore')" @click="handleRestoreGoods">恢复商品</el-button>
					<el-popconfirm
						v-if="visibleToolbarActions.includes('destroy')"
						title="是否确认彻底删除已选中的商品？"
						confirm-button-text="确认"
						cancel-button-text="取消"
						@confirm="handleDestroyGoods">
						<template #reference>
							<el-button type="danger">彻底删除</el-button>
						</template>
					</el-popconfirm>
				</template>

				<span v-else class="goods-action__empty">暂无操作</span>
			</div>

			<!-- 表格区：展示商品信息、状态、审核和行内操作 -->
			<el-table
				ref="goodsTableRef"
				v-loading="loading"
				:data="pagedGoodsList"
				border
				stripe
				@selection-change="handleSelectionChange">
				<el-table-column type="selection" width="55" align="center" />

				<el-table-column label="商品" min-width="360">
					<template #default="{ row }">
						<div class="goods-item">
							<el-image :src="row.cover" fit="cover" class="goods-item__image">
								<template #error>
									<div class="goods-item__image-placeholder">无图</div>
								</template>
							</el-image>

							<div class="goods-item__meta">
								<p class="goods-item__name">{{ row.name }}</p>
								<div class="goods-item__price">
									<span class="goods-item__sell-price">￥{{ row.sellPrice }}</span>
									<span class="goods-item__market-price">￥{{ row.marketPrice }}</span>
								</div>
								<p class="goods-item__text">分类：{{ row.category || "-" }}</p>
								<p class="goods-item__text">创建时间：{{ row.createTime || "-" }}</p>
							</div>
						</div>
					</template>
				</el-table-column>

				<el-table-column prop="sales" label="实际销量" width="120" align="center" />

				<el-table-column label="商品状态" width="120" align="center">
					<template #default="{ row }">
						<el-tag :type="getGoodsStatusType(row.goodsStatus)" effect="light">
							{{ getGoodsStatusLabel(row.goodsStatus) }}
						</el-tag>
					</template>
				</el-table-column>

				<el-table-column v-if="showAuditColumn" label="审核状态" width="200" align="center">
					<template #default="{ row }">
						<div v-if="shouldShowAuditButtons(row)" class="goods-audit-actions">
							<el-button text type="success" @click="handleApproveGoods(row)">审核通过</el-button>
							<el-button text type="danger" @click="handleRejectGoods(row)">审核拒绝</el-button>
						</div>

						<el-tag v-else-if="shouldShowAuditResult(row)" :type="getAuditStatusType(row.auditStatus)" effect="light">
							{{ getAuditStatusLabel(row.auditStatus) }}
						</el-tag>

						<el-tag v-else :type="getAuditStatusType(row.auditStatus)" effect="light">
							{{ getAuditStatusLabel(row.auditStatus) }}
						</el-tag>
					</template>
				</el-table-column>

				<el-table-column prop="stock" label="总库存" width="100" align="center" />

				<el-table-column label="操作" min-width="260" fixed="right" align="center">
					<template #default="{ row }">
						<template v-if="showRowActions">
							<el-button text type="primary" @click="openEditGoodsDrawer(row)">修改</el-button>
							<el-button text type="primary" @click="handleOpenGoodsSkuDrawer(row)">商品规格</el-button>
							<el-button text type="primary" @click="handleGoodsActionPlaceholder('banner', row)">设置轮播图</el-button>
							<el-button text type="primary" @click="handleGoodsActionPlaceholder('detail', row)">商品详情</el-button>
							<el-popconfirm
								title="是否确认删除该商品？"
								confirm-button-text="确认"
								cancel-button-text="取消"
								@confirm="handleDeleteGoods(row)">
								<template #reference>
									<el-button text type="danger">删除</el-button>
								</template>
							</el-popconfirm>
						</template>

						<span v-else class="goods-action__empty">暂无操作</span>
					</template>
				</el-table-column>
			</el-table>

			<div class="goods-table__pagination">
				<el-pagination
					background
					layout="prev, pager, next"
					:current-page="currentPage"
					:page-size="pageSize"
					:total="totalCount"
					@current-change="handlePageChange" />
			</div>
		</el-card>

		<!-- 商品抽屉：用于承载新增商品表单 -->
		<BaseDrawer
			v-model="createGoodsDrawerVisible"
			:title="goodsDrawerTitle"
			size="800px"
			destroy-on-close
			:before-close="handleCloseCreateGoodsDrawer">
			<el-form
				ref="createGoodsFormRef"
				:model="createGoodsForm"
				:rules="createGoodsRules"
				label-width="100px"
				label-position="right"
				class="goods-form">
				<!-- 基础信息：录入商品标题、封面和分类 -->
				<el-form-item label="商品名称" prop="name">
					<el-input v-model="createGoodsForm.name" placeholder="请输入商品名称" clearable />
				</el-form-item>

				<el-form-item label="封面上传" prop="cover">
					<div class="goods-cover-upload" @click="handleOpenImageSelector">
						<div v-if="createGoodsForm.cover" class="goods-cover-upload__preview">
							<img :src="selectedCoverPreview.url" :alt="selectedCoverPreview.name" class="goods-cover-upload__image" />
						</div>
						<div v-else class="goods-cover-upload__placeholder">
							<el-icon class="goods-cover-upload__icon"><Plus /></el-icon>
						</div>
					</div>
				</el-form-item>

				<el-form-item label="商品分类" prop="categoryId">
					<el-select v-model="createGoodsForm.categoryId" placeholder="请选择商品分类" class="goods-form__select">
						<el-option v-for="item in categoryOptions" :key="item.value" :label="item.label" :value="item.value" />
					</el-select>
				</el-form-item>

				<el-form-item label="商品描述">
					<el-input v-model="createGoodsForm.description" type="textarea" :rows="4" placeholder="请输入商品描述" />
				</el-form-item>

				<el-form-item label="单位" prop="unit">
					<el-input v-model="createGoodsForm.unit" placeholder="请输入单位" clearable />
				</el-form-item>

				<!-- 库存价格：保持现有复合输入结构 -->
				<el-form-item label="总库存" prop="stock">
					<el-input v-model="createGoodsForm.stock" placeholder="请输入总库存" clearable>
						<template #append>件</template>
					</el-input>
				</el-form-item>

				<el-form-item label="库存预警">
					<el-input v-model="createGoodsForm.stockWarning" placeholder="请输入库存预警" clearable>
						<template #append>件</template>
					</el-input>
				</el-form-item>

				<el-form-item label="最低销售价" prop="sellPrice">
					<el-input v-model="createGoodsForm.sellPrice" placeholder="请输入最低销售价" clearable>
						<template #append>元</template>
					</el-input>
				</el-form-item>

				<el-form-item label="最低原价">
					<el-input v-model="createGoodsForm.marketPrice" placeholder="请输入最低原价" clearable>
						<template #append>元</template>
					</el-input>
				</el-form-item>

				<!-- 展示与状态：控制库存显示方式和上架去向 -->
				<el-form-item label="库存显示">
					<el-radio-group v-model="createGoodsForm.stockVisible">
						<el-radio label="hide">隐藏</el-radio>
						<el-radio label="show">显示</el-radio>
					</el-radio-group>
				</el-form-item>

				<el-form-item label="是否上架">
					<el-radio-group v-model="createGoodsForm.putOnSale">
						<el-radio label="warehouse">放入仓库</el-radio>
						<el-radio label="sale">立即上架</el-radio>
					</el-radio-group>
				</el-form-item>
			</el-form>

			<template #footer>
				<div class="goods-drawer__footer">
					<el-button @click="handleCancelCreateGoods">取消</el-button>
					<el-button type="primary" :loading="createGoodsSubmitting" @click="handleSubmitCreateGoods">
						{{ goodsDrawerSubmitText }}
					</el-button>
				</div>
			</template>
		</BaseDrawer>

		<!-- 商品规格抽屉：独立承接单规格与多规格配置逻辑 -->
		<GoodsSkuDrawer v-model="goodsSkuDrawerVisible" :goods-data="currentGoodsSkuSource" />

		<!-- 图片选择对话框：用于在图库中单选商品封面 -->
		<el-dialog
			v-model="imageSelectorDialogVisible"
			title="选择商品封面"
			width="1100px"
			destroy-on-close
			@close="handleCloseImageSelectorDialog">
			<div v-loading="imageSelectorLoading" class="goods-image-selector">
				<div class="goods-image-selector__sidebar">
					<Imagefenlei
						v-model="activeImageCategoryId"
						:list="pagedImageCategories"
						:current-page="currentImageCategoryPage"
						:total-pages="totalImageCategoryPages"
						@select="handleSelectImageCategory"
						@prev-page="handlePrevImageCategoryPage"
						@next-page="handleNextImageCategoryPage" />
				</div>

				<div class="goods-image-selector__content">
					<ImageContentArea
						v-model="selectedImageId"
						:list="pagedCurrentImages"
						empty-description="当前分类暂无图片"
						:selectable="true"
						:show-actions="false"
						@select="handleSelectImage" />

					<div class="goods-image-selector__footer">
						<el-pagination
							background
							layout="prev, pager, next"
							:current-page="currentImagePage"
							:page-size="imagePageSize"
							:total="imageTotalCount"
							@current-change="handleImageSelectorPageChange" />
					</div>
				</div>
			</div>

			<template #footer>
				<div class="goods-image-selector__dialog-footer">
					<el-button @click="handleCloseImageSelectorDialog">取消</el-button>
					<el-button type="primary" :loading="imageSelectorSubmitting" @click="handleConfirmSelectedImage"
						>确定</el-button
					>
				</div>
			</template>
		</el-dialog>
	</section>
</template>

<style lang="scss" scoped>
.goods-page {
	display: flex;
	flex-direction: column;
	gap: 20px;
}

.goods-tabs {
	:deep(.el-tabs__header) {
		margin: 0;
	}
}

.goods-card {
	border: 1px solid #ebeef5;
	border-radius: 6px;
	box-shadow: none;

	:deep(.el-card__body) {
		padding: 20px;
	}
}

.goods-card__toolbar {
	padding-bottom: 16px;
	margin-bottom: 16px;
	border-bottom: 1px solid #ebeef5;
}

.goods-table-h {
	min-height: 720px;
}

.goods-search {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	column-gap: 12px;

	:deep(.el-form-item) {
		margin-bottom: 0;
	}
}

.goods-search__select {
	width: 180px;
}

.goods-action {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: 12px;
}

.goods-action__empty {
	font-size: 14px;
	color: #909399;
}

.goods-item {
	display: flex;
	align-items: center;
	gap: 14px;
}

.goods-item__image {
	width: 88px;
	height: 88px;
	border-radius: 8px;
	flex-shrink: 0;
	overflow: hidden;
	background: #f5f7fa;
}

.goods-item__image-placeholder {
	display: flex;
	align-items: center;
	justify-content: center;
	width: 100%;
	height: 100%;
	font-size: 12px;
	color: #909399;
	background: #f5f7fa;
}

.goods-item__meta {
	display: flex;
	flex: 1;
	flex-direction: column;
	gap: 8px;
	min-width: 0;
}

.goods-item__name,
.goods-item__text {
	margin: 0;
}

.goods-item__name {
	font-size: 14px;
	font-weight: 600;
	line-height: 1.5;
	color: #303133;
	word-break: break-all;
}

.goods-item__price {
	display: flex;
	align-items: center;
	gap: 16px;
}

.goods-item__sell-price {
	font-size: 14px;
	font-weight: 600;
	color: #f56c6c;
}

.goods-item__market-price,
.goods-item__text {
	font-size: 12px;
	color: #909399;
}

.goods-audit-actions {
	display: flex;
	align-items: center;
	justify-content: center;
	gap: 8px;
}

.goods-table__pagination {
	display: flex;
	justify-content: flex-end;
	padding-top: 16px;
	margin-top: 16px;
	border-top: 1px solid #ebeef5;
}

.goods-form {
	padding-right: 12px;
}

.goods-form__select {
	width: 100%;
}

.goods-cover-upload {
	display: inline-flex;
	align-items: center;
	justify-content: center;
	width: 120px;
	height: 120px;
	overflow: hidden;
	cursor: pointer;
	background: #fbfdff;
	border: 1px dashed #c0ccda;
	border-radius: 6px;
	transition:
		border-color 0.2s ease,
		background-color 0.2s ease;

	&:hover {
		background: #f5f7fa;
		border-color: #409eff;
	}
}

.goods-cover-upload__placeholder,
.goods-cover-upload__preview {
	display: flex;
	align-items: center;
	justify-content: center;
	width: 100%;
	height: 100%;
}

.goods-cover-upload__image {
	display: block;
	width: 100%;
	height: 100%;
	object-fit: cover;
}

.goods-cover-upload__icon {
	font-size: 24px;
	color: #909399;
}

.goods-drawer__footer,
.goods-image-selector__dialog-footer {
	display: flex;
	justify-content: flex-end;
	gap: 12px;
	width: 100%;
}

.goods-image-selector {
	display: flex;
	gap: 20px;
	min-height: 620px;
}

.goods-image-selector__sidebar {
	flex: 0 0 260px;
	padding: 20px;
	background: #fff;
	border: 1px solid #ebeef5;
	border-radius: 6px;
}

.goods-image-selector__content {
	display: flex;
	flex: 1;
	flex-direction: column;
	padding: 20px;
	background: #fff;
	border: 1px solid #ebeef5;
	border-radius: 6px;
}

.goods-image-selector__footer {
	display: flex;
	align-items: center;
	justify-content: center;
	padding-top: 16px;
	margin-top: 16px;
	border-top: 1px solid #ebeef5;
}

@media (max-width: 992px) {
	.goods-image-selector {
		flex-direction: column;
	}

	.goods-image-selector__sidebar {
		flex-basis: auto;
	}
}

@media (max-width: 768px) {
	.goods-search {
		flex-direction: column;
		align-items: stretch;
	}

	.goods-search__select {
		width: 100%;
	}

	.goods-table__pagination {
		justify-content: center;
	}
}
</style>

<script setup>
// 图库页面：负责图片分类浏览、分类维护和右侧图片联动展示
import { computed, onMounted, reactive, ref } from "vue";
import { ElMessage } from "element-plus";
import BaseDrawer from "../../components/BaseDrawer.vue";
import ImageContentArea from "../../components/ImageContentArea.vue";
import Imagefenlei from "../../components/Imagefenlei.vue";
import Upload from "../../components/Upload.vue";
import imagePlaceholder from "../../assets/mr-1.jpg";
import {
	addGallery,
	deleteGallery,
	deleteImage,
	getClassifiedImages,
	getImageliebiao,
	modifyGallery,
	uploadImage,
} from "../../api/modules/auth";

const categoryPageSize = 6;
const imagePageSize = 8;
let categoryRequestId = 0;
let imageRequestId = 0;

// 页面状态：维护左右两侧分页和当前选中分类
const currentCategoryPage = ref(1);
const currentImagePage = ref(1);
const activeCategoryId = ref("");
const categoryTotalCount = ref(0);
const imageTotalCount = ref(0);

// 抽屉与弹窗状态：控制新增、编辑和上传弹层
const createCategoryDrawerVisible = ref(false);
const editCategoryDrawerVisible = ref(false);
const uploadDialogVisible = ref(false);
const createCategorySubmitting = ref(false);
const editCategorySubmitting = ref(false);
const uploadSubmitting = ref(false);
const editingCategoryId = ref("");
const uploadFileList = ref([]);
const pendingUploadCount = ref(0);

// 表单引用：用于新增和编辑分类表单校验
const createCategoryFormRef = ref();
const editCategoryFormRef = ref();

// 分类表单：维护新增和编辑分类的名称与排序
const createCategoryForm = reactive({
	name: "",
	sort: 50,
});

const editCategoryForm = reactive({
	name: "",
	sort: 50,
});

// 表单规则：限制分类名称必填
const createCategoryRules = {
	name: [{ required: true, message: "请输入分类名称", trigger: "blur" }],
};

const editCategoryRules = {
	name: [{ required: true, message: "请输入分类名称", trigger: "blur" }],
};

// 分类列表：承接左侧后端分类分页数据
const categories = ref([]);

// 图片列表：承接右侧后端图片分页数据
const imageList = ref([]);

// 分类分页：根据后端总数计算页数
const totalCategoryPages = computed(() => Math.max(1, Math.ceil(categoryTotalCount.value / categoryPageSize)));

// 分类列表：直接消费当前页后端返回的数据
const pagedCategories = computed(() => categories.value);

// 图片列表：直接消费当前分类当前页后端返回的数据
const pagedCurrentImages = computed(() => imageList.value);

// 分类列表拉取：按页获取左侧分类数据并同步默认选中项
async function fetchImageCategories(page = currentCategoryPage.value) {
	const requestId = ++categoryRequestId;

	try {
		const data = await getImageliebiao(page, {
			limit: String(categoryPageSize),
		});

		if (requestId !== categoryRequestId) {
			return;
		}

		categories.value = Array.isArray(data?.list) ? data.list : [];
		categoryTotalCount.value = Number(data?.totalCount || 0);

		if (!categories.value.length) {
			activeCategoryId.value = "";
			imageList.value = [];
			imageTotalCount.value = 0;
			return;
		}

		const hasActiveCategory = categories.value.some((item) => item.id === activeCategoryId.value);
		if (!hasActiveCategory) {
			activeCategoryId.value = categories.value[0].id;
			currentImagePage.value = 1;
		}

		await fetchClassifiedImages(activeCategoryId.value, currentImagePage.value);
	} catch (error) {
		if (requestId !== categoryRequestId) {
			return;
		}

		ElMessage.error(error?.message || "图片分类加载失败");
	}
}

// 图片列表拉取：根据当前分类和页码联动右侧图片内容区
async function fetchClassifiedImages(categoryId = activeCategoryId.value, page = currentImagePage.value) {
	const requestId = ++imageRequestId;

	if (!categoryId) {
		imageList.value = [];
		imageTotalCount.value = 0;
		return;
	}

	try {
		const data = await getClassifiedImages(categoryId, page, {
			limit: String(imagePageSize),
		});

		if (requestId !== imageRequestId) {
			return;
		}

		imageList.value = Array.isArray(data?.list)
			? data.list.map((item) => ({
					id: item.id,
					name: item.name || item.path || "未命名图片",
					url: item.url || imagePlaceholder,
					path: item.path || "",
					categoryId: item.image_class_id,
				}))
			: [];
		imageTotalCount.value = Number(data?.totalCount || 0);
	} catch (error) {
		if (requestId !== imageRequestId) {
			return;
		}

		ElMessage.error(error?.message || "分类图片加载失败");
	}
}

onMounted(() => {
	fetchImageCategories();
});

// 分类选择：切换分类时联动右侧图片列表并重置分页
async function handleSelectCategory(categoryId) {
	activeCategoryId.value = categoryId;
	currentImagePage.value = 1;
	await fetchClassifiedImages(categoryId, 1);
}

// 分类上一页：切换左侧分类分页并重新拉取接口数据
async function handlePrevCategoryPage() {
	if (currentCategoryPage.value <= 1) {
		return;
	}

	currentCategoryPage.value -= 1;
	await fetchImageCategories(currentCategoryPage.value);
}

// 分类下一页：切换左侧分类分页并重新拉取接口数据
async function handleNextCategoryPage() {
	if (currentCategoryPage.value >= totalCategoryPages.value) {
		return;
	}

	currentCategoryPage.value += 1;
	await fetchImageCategories(currentCategoryPage.value);
}

// 新增分类入口：打开新增分类抽屉
function handleCreateCategory() {
	createCategoryDrawerVisible.value = true;
}

// 编辑分类入口：回填当前分类数据并打开编辑抽屉
function handleRenameCategory(item) {
	editingCategoryId.value = item?.id || "";
	editCategoryForm.name = item?.name || "";
	editCategoryForm.sort = Number(item?.order ?? 50);
	editCategoryDrawerVisible.value = true;
}

// 删除分类入口：确认后调用删除接口并刷新当前分类页
async function handleDeleteCategory(item) {
	if (!item?.id) {
		return;
	}

	try {
		await deleteGallery(item.id);
		ElMessage.success(`${item.name || "图片分类"} 删除成功`);

		if (categories.value.length === 1 && currentCategoryPage.value > 1) {
			currentCategoryPage.value -= 1;
		}

		await fetchImageCategories(currentCategoryPage.value);
	} catch (error) {
		ElMessage.error(error?.message || "图片分类删除失败");
	}
}

// 上传图片入口：点击后打开上传对话框
function handleUploadImage() {
	if (!activeCategoryId.value) {
		ElMessage.warning("请先选择左侧图片分类");
		return;
	}

	uploadDialogVisible.value = true;
}

// 图片重命名入口：暂保留示例提示
function handleRenameImage(imageName) {
	ElMessage.success(`已触发“${imageName}”重命名示例操作`);
}

// 图片删除入口：调用删除接口并刷新当前分类下的图片列表
async function handleDeleteImage(item) {
	if (!item?.id) {
		return;
	}

	try {
		await deleteImage({
			ids: [item.id],
		});

		ElMessage.success(`${item.name || "图片"} 删除成功`);

		if (imageList.value.length === 1 && currentImagePage.value > 1) {
			currentImagePage.value -= 1;
		}

		await fetchClassifiedImages(activeCategoryId.value, currentImagePage.value);
	} catch (error) {
		ElMessage.error(error?.message || "图片删除失败");
	}
}

// 图片分页切换：翻页时联动当前分类下的后端图片列表
async function handleImagePageChange(page) {
	currentImagePage.value = page;
	await fetchClassifiedImages(activeCategoryId.value, page);
}

// 图片卡片重命名：适配子组件事件参数
function handleRenameImageCard(item) {
	handleRenameImage(item.name);
}

// 图片卡片删除：适配子组件事件参数
function handleDeleteImageCard(item) {
	handleDeleteImage(item);
}

// 图片上传提交：选择文件后调用上传接口
async function handleUploadRequest(options) {
	if (!activeCategoryId.value) {
		ElMessage.warning("请先选择左侧图片分类");
		options.onError?.(new Error("未选择图片分类"));
		return;
	}

	const formData = new FormData();
	formData.append("image_class_id", activeCategoryId.value);
	formData.append("img[]", options.file);
	pendingUploadCount.value += 1;
	uploadSubmitting.value = true;

	try {
		const data = await uploadImage(formData);
		options.onSuccess?.(data);
		ElMessage.success("图片上传成功");
	} catch (error) {
		options.onError?.(error);
		ElMessage.error(error?.message || "图片上传失败");
	} finally {
		pendingUploadCount.value = Math.max(0, pendingUploadCount.value - 1);
		uploadSubmitting.value = pendingUploadCount.value > 0;
	}
}

// 上传成功收尾：等待本轮文件全部上传完成后再刷新并关闭弹窗
async function handleUploadSuccess(response, file, fileList) {
	if (fileList?.some((item) => item.status === "uploading")) {
		return;
	}

	currentImagePage.value = 1;
	await fetchClassifiedImages(activeCategoryId.value, 1);
	uploadFileList.value = [];
	uploadDialogVisible.value = false;
}

// 新增表单重置：关闭抽屉时恢复新增表单初始值
function resetCreateCategoryForm() {
	createCategoryForm.name = "";
	createCategoryForm.sort = 50;
	createCategoryFormRef.value?.clearValidate();
}

// 编辑表单重置：关闭抽屉时恢复编辑表单初始值
function resetEditCategoryForm() {
	editingCategoryId.value = "";
	editCategoryForm.name = "";
	editCategoryForm.sort = 50;
	editCategoryFormRef.value?.clearValidate();
}

function handleCloseCreateCategoryDrawer(done) {
	resetCreateCategoryForm();
	done();
}

function handleCloseEditCategoryDrawer(done) {
	resetEditCategoryForm();
	done();
}

function handleCancelCreateCategory() {
	createCategoryDrawerVisible.value = false;
	resetCreateCategoryForm();
}

function handleCancelEditCategory() {
	editCategoryDrawerVisible.value = false;
	resetEditCategoryForm();
}

// 上传弹窗关闭：清理上传状态和文件列表
function handleCloseUploadDialog() {
	if (uploadSubmitting.value) {
		return;
	}

	pendingUploadCount.value = 0;
	uploadFileList.value = [];
	uploadDialogVisible.value = false;
}

// 新增分类提交：校验通过后调用新增接口并刷新左侧分类列表
async function handleSubmitCreateCategory() {
	if (!createCategoryFormRef.value) {
		return;
	}

	const isValid = await createCategoryFormRef.value.validate().catch(() => false);
	if (!isValid) {
		return;
	}

	createCategorySubmitting.value = true;

	try {
		const data = await addGallery({
			name: createCategoryForm.name,
			order: Number(createCategoryForm.sort),
		});

		ElMessage.success(`${data?.name || createCategoryForm.name} 创建成功`);
		currentCategoryPage.value = 1;
		currentImagePage.value = 1;
		activeCategoryId.value = Number(data?.id || activeCategoryId.value);
		await fetchImageCategories(1);
		handleCancelCreateCategory();
	} catch (error) {
		ElMessage.error(error?.message || "图片分类创建失败");
	} finally {
		createCategorySubmitting.value = false;
	}
}

// 编辑分类提交：校验通过后调用修改接口并刷新当前分类列表
async function handleSubmitEditCategory() {
	if (!editCategoryFormRef.value || !editingCategoryId.value) {
		return;
	}

	const isValid = await editCategoryFormRef.value.validate().catch(() => false);
	if (!isValid) {
		return;
	}

	editCategorySubmitting.value = true;

	try {
		await modifyGallery(editingCategoryId.value, {
			name: editCategoryForm.name,
			order: Number(editCategoryForm.sort),
		});

		ElMessage.success(`${editCategoryForm.name} 修改成功`);
		await fetchImageCategories(currentCategoryPage.value);
		handleCancelEditCategory();
	} catch (error) {
		ElMessage.error(error?.message || "图片分类修改失败");
	} finally {
		editCategorySubmitting.value = false;
	}
}
</script>

<template>
	<section class="image-page">
		<!-- 顶部操作区：提供分类新增和图片上传入口 -->
		<el-card shadow="never" class="image-toolbar-card">
			<div class="image-toolbar">
				<el-button type="primary" @click="handleCreateCategory">新增图片分类</el-button>
				<el-button @click="handleUploadImage">上传图片</el-button>
			</div>
		</el-card>

		<!-- 图库主体区：左侧分类列表，右侧图片卡片宫格 -->
		<el-row :gutter="20" class="image-content-row">
			<el-col :xs="24" :lg="6">
				<el-card shadow="never" class="image-panel image-category-panel">
					<Imagefenlei
						v-model="activeCategoryId"
						:list="pagedCategories"
						:current-page="currentCategoryPage"
						:total-pages="totalCategoryPages"
						@select="handleSelectCategory"
						@rename="handleRenameCategory"
						@delete="handleDeleteCategory"
						@prev-page="handlePrevCategoryPage"
						@next-page="handleNextCategoryPage" />
				</el-card>
			</el-col>

			<el-col :xs="24" :lg="18">
				<el-card shadow="never" class="image-panel image-gallery-panel">
					<ImageContentArea
						:list="pagedCurrentImages"
						empty-description="当前分类暂无图片"
						@rename="handleRenameImageCard"
						@delete="handleDeleteImageCard" />

					<div class="image-gallery-panel__footer">
						<el-pagination
							background
							layout="prev, pager, next"
							:current-page="currentImagePage"
							:page-size="imagePageSize"
							:total="imageTotalCount"
							@current-change="handleImagePageChange" />
					</div>
				</el-card>
			</el-col>
		</el-row>

		<!-- 新增分类抽屉：用于录入新分类名称和排序 -->
		<BaseDrawer
			v-model="createCategoryDrawerVisible"
			title="新增图片分类"
			size="520px"
			destroy-on-close
			:before-close="handleCloseCreateCategoryDrawer">
			<el-form
				ref="createCategoryFormRef"
				:model="createCategoryForm"
				:rules="createCategoryRules"
				label-width="88px"
				class="create-category-form">
				<el-form-item label="分类名称" prop="name">
					<el-input v-model="createCategoryForm.name" placeholder="请输入分类名称" clearable />
				</el-form-item>

				<el-form-item label="排序" prop="sort">
					<el-input-number v-model="createCategoryForm.sort" :min="0" :max="9999" controls-position="right" />
				</el-form-item>
			</el-form>

			<template #footer>
				<div class="create-category-drawer__footer">
					<el-button @click="handleCancelCreateCategory">取消</el-button>
					<el-button type="primary" :loading="createCategorySubmitting" @click="handleSubmitCreateCategory">确定</el-button>
				</div>
			</template>
		</BaseDrawer>

		<!-- 编辑分类抽屉：用于修改当前分类名称和排序 -->
		<BaseDrawer
			v-model="editCategoryDrawerVisible"
			title="修改分类名称"
			size="520px"
			destroy-on-close
			:before-close="handleCloseEditCategoryDrawer">
			<el-form
				ref="editCategoryFormRef"
				:model="editCategoryForm"
				:rules="editCategoryRules"
				label-width="88px"
				class="create-category-form">
				<el-form-item label="分类名称" prop="name">
					<el-input v-model="editCategoryForm.name" placeholder="请输入分类名称" clearable />
				</el-form-item>

				<el-form-item label="排序" prop="sort">
					<el-input-number v-model="editCategoryForm.sort" :min="0" :max="9999" controls-position="right" />
				</el-form-item>
			</el-form>

			<template #footer>
				<div class="create-category-drawer__footer">
					<el-button @click="handleCancelEditCategory">取消</el-button>
					<el-button type="primary" :loading="editCategorySubmitting" @click="handleSubmitEditCategory">确定</el-button>
				</div>
			</template>
		</BaseDrawer>

		<!-- 上传对话框：用于承载图片上传组件 -->
		<el-dialog v-model="uploadDialogVisible" title="上传图片" width="640px" destroy-on-close @close="handleCloseUploadDialog">
			<Upload
				v-model:file-list="uploadFileList"
				action=""
				name="img"
				accept="image/*"
				multiple
				:limit="9"
				:disabled="uploadSubmitting"
				:http-request="handleUploadRequest"
				description="支持拖拽或点击上传图片"
				tip="请选择图片后自动上传到当前分类"
				@success="handleUploadSuccess" />
		</el-dialog>
	</section>
</template>

<style lang="scss" scoped>
.image-page {
	display: flex;
	flex-direction: column;
	gap: 20px;
}

.image-toolbar-card,
.image-panel {
	border: 1px solid #ebeef5;
	border-radius: 6px;
	box-shadow: none;

	:deep(.el-card__body) {
		padding: 20px;
	}
}

.image-toolbar {
	display: flex;
	gap: 12px;
}

.create-category-form {
	padding-right: 12px;
}

.create-category-drawer__footer {
	display: flex;
	justify-content: flex-end;
	gap: 12px;
	width: 100%;
}

.image-content-row {
	margin-bottom: 0;
}

.image-category-panel {
	height: 100%;

	:deep(.el-card__body) {
		display: flex;
		height: 100%;
	}
}

.image-gallery-panel {
	height: 100%;

	:deep(.el-card__body) {
		display: flex;
		flex-direction: column;
		height: 100%;
	}
}

.image-gallery-panel__footer {
	display: flex;
	align-items: center;
	justify-content: center;
	padding-top: 16px;
	margin-top: 16px;
	border-top: 1px solid #ebeef5;
}

@media (max-width: 1200px) {
	.image-content-row :deep(.el-col) {
		margin-bottom: 20px;
	}
}

@media (max-width: 768px) {
	.image-toolbar {
		flex-wrap: wrap;
	}
}
</style>

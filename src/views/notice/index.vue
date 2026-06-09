<script setup>
// 公告列表页面：负责公告分页展示、新增、修改和删除
import { onMounted, reactive, ref } from "vue";
import { ElMessage } from "element-plus";
import BaseDrawer from "../../components/BaseDrawer.vue";
import {
	addNotification,
	deleteNotification,
	getAnnouncement,
	modifyNotification,
} from "../../api/modules/auth";

const pageSize = 9;
const currentPage = ref(1);
const loading = ref(false);
const totalCount = ref(0);
const noticeList = ref([]);
const createNoticeDrawerVisible = ref(false);
const createNoticeSubmitting = ref(false);
const createNoticeFormRef = ref();
const editingNoticeId = ref("");
const isEditingNotice = ref(false);

const createNoticeForm = reactive({
	title: "",
	content: "",
});

const createNoticeRules = {
	title: [{ required: true, message: "请输入公告标题", trigger: "blur" }],
	content: [{ required: true, message: "请输入公告内容", trigger: "blur" }],
};

// 公告列表拉取：根据页码同步表格和总数
async function fetchAnnouncementList(page = currentPage.value) {
	loading.value = true;

	try {
		const data = await getAnnouncement(page, {
			page,
		});

		noticeList.value = Array.isArray(data?.list)
			? data.list.map((item) => ({
					id: item.id,
					title: item.title || "",
					publishTime: item.create_time || item.update_time || "",
					content: item.content || "",
					order: Number(item.order || 0),
				}))
			: [];
		totalCount.value = Number(data?.totalCount || 0);
	} catch (error) {
		ElMessage.error(error?.message || "公告列表加载失败");
	} finally {
		loading.value = false;
	}
}

onMounted(() => {
	fetchAnnouncementList();
});

// 分页切换：更新当前页并重新拉取列表
async function handlePageChange(page) {
	currentPage.value = page;
	await fetchAnnouncementList(page);
}

// 新增入口：打开新增公告抽屉
function handleCreateNotice() {
	isEditingNotice.value = false;
	editingNoticeId.value = "";
	createNoticeForm.title = "";
	createNoticeForm.content = "";
	createNoticeDrawerVisible.value = true;
}

// 修改入口：回填当前公告并打开编辑抽屉
function handleEditNotice(item) {
	isEditingNotice.value = true;
	editingNoticeId.value = item?.id || "";
	createNoticeForm.title = item?.title || "";
	createNoticeForm.content = item?.content || "";
	createNoticeDrawerVisible.value = true;
}

// 表单重置：关闭抽屉时恢复默认状态
function resetCreateNoticeForm() {
	isEditingNotice.value = false;
	editingNoticeId.value = "";
	createNoticeForm.title = "";
	createNoticeForm.content = "";
	createNoticeFormRef.value?.clearValidate();
}

function handleCloseCreateNoticeDrawer(done) {
	resetCreateNoticeForm();
	done();
}

function handleCancelCreateNotice() {
	createNoticeDrawerVisible.value = false;
	resetCreateNoticeForm();
}

// 提交保存：校验通过后按新增或修改模式提交表单
async function handleSubmitCreateNotice() {
	if (!createNoticeFormRef.value) {
		return;
	}

	const isValid = await createNoticeFormRef.value.validate().catch(() => false);
	if (!isValid) {
		return;
	}

	createNoticeSubmitting.value = true;

	try {
		if (isEditingNotice.value && editingNoticeId.value) {
			await modifyNotification(editingNoticeId.value, {
				title: createNoticeForm.title,
				content: createNoticeForm.content,
			});
			ElMessage.success(`${createNoticeForm.title} 修改成功`);
			await fetchAnnouncementList(currentPage.value);
		} else {
			await addNotification({
				title: createNoticeForm.title,
				content: createNoticeForm.content,
			});

			ElMessage.success(`${createNoticeForm.title} 新增成功`);
			currentPage.value = 1;
			await fetchAnnouncementList(1);
		}

		handleCancelCreateNotice();
	} catch (error) {
		ElMessage.error(error?.message || (isEditingNotice.value ? "公告修改失败" : "公告新增失败"));
	} finally {
		createNoticeSubmitting.value = false;
	}
}

// 删除公告：确认后调用接口，并刷新当前页列表
async function handleDeleteNotice(row) {
	if (!row?.id) {
		return;
	}

	try {
		await deleteNotification(row.id);
		ElMessage.success(`${row.title || "公告"} 删除成功`);

		const nextPage =
			noticeList.value.length === 1 && currentPage.value > 1 ? currentPage.value - 1 : currentPage.value;
		currentPage.value = nextPage;
		await fetchAnnouncementList(nextPage);
	} catch (error) {
		ElMessage.error(error?.message || "公告删除失败");
	}
}
</script>

<template>
	<section class="notice-page">
		<!-- 顶部操作区：提供新增入口 -->
		<el-card shadow="never" class="notice-toolbar-card">
			<div class="notice-toolbar">
				<el-button type="primary" @click="handleCreateNotice">新增</el-button>
			</div>
		</el-card>

		<!-- 内容区：展示公告列表和分页 -->
		<el-card shadow="never" class="notice-table-card notice-table-h" v-loading="loading">
			<el-table :data="noticeList" border stripe>
				<el-table-column prop="title" label="公告标题" min-width="260" />
				<el-table-column prop="publishTime" label="发布时间" min-width="180" />
				<el-table-column label="操作" width="160" fixed="right" align="center">
					<template #default="{ row }">
						<el-button text type="primary" @click="handleEditNotice(row)">修改</el-button>
						<el-popconfirm
							title="是否确认删除？"
							confirm-button-text="是"
							cancel-button-text="否"
							@confirm="handleDeleteNotice(row)">
							<template #reference>
								<el-button text type="danger">删除</el-button>
							</template>
						</el-popconfirm>
					</template>
				</el-table-column>
			</el-table>

			<div class="notice-table__pagination">
				<el-pagination
					background
					layout="prev, pager, next"
					:current-page="currentPage"
					:page-size="pageSize"
					:total="totalCount"
					@current-change="handlePageChange" />
			</div>
		</el-card>

		<!-- 公告抽屉：用于新增和修改公告 -->
		<BaseDrawer
			v-model="createNoticeDrawerVisible"
			:title="isEditingNotice ? '修改公告' : '新增公告'"
			size="520px"
			destroy-on-close
			:before-close="handleCloseCreateNoticeDrawer">
			<el-form
				ref="createNoticeFormRef"
				:model="createNoticeForm"
				:rules="createNoticeRules"
				label-width="88px"
				class="notice-form">
				<el-form-item label="公告标题" prop="title">
					<el-input v-model="createNoticeForm.title" placeholder="请输入公告标题" clearable />
				</el-form-item>

				<el-form-item label="公告内容" prop="content">
					<el-input
						v-model="createNoticeForm.content"
						type="textarea"
						:rows="6"
						placeholder="请输入公告内容" />
				</el-form-item>
			</el-form>

			<template #footer>
				<div class="notice-drawer__footer">
					<el-button @click="handleCancelCreateNotice">取消</el-button>
					<el-button type="primary" :loading="createNoticeSubmitting" @click="handleSubmitCreateNotice">
						{{ isEditingNotice ? "提交修改" : "提交" }}
					</el-button>
				</div>
			</template>
		</BaseDrawer>
	</section>
</template>

<style lang="scss" scoped>
.notice-page {
	display: flex;
	flex-direction: column;
	gap: 20px;
}

.notice-toolbar-card,
.notice-table-card {
	border: 1px solid #ebeef5;
	border-radius: 6px;
	box-shadow: none;

	:deep(.el-card__body) {
		padding: 20px;
	}
}

.notice-table-h {
	height: 625px;
}

.notice-toolbar {
	display: flex;
	justify-content: flex-start;
}

.notice-form {
	padding-right: 12px;
}

.notice-drawer__footer {
	display: flex;
	justify-content: flex-end;
	gap: 12px;
	width: 100%;
}

.notice-table__pagination {
	display: flex;
	justify-content: end;
	padding-top: 16px;
	margin-top: 16px;
	border-top: 1px solid #ebeef5;
}
</style>

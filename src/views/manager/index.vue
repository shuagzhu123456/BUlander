<script setup>
// 管理员管理页面：负责管理员列表展示、搜索、状态切换以及新增/修改/删除交互
import { onMounted, reactive, ref } from "vue";
import { ElMessage } from "element-plus";
import BaseDrawer from "../../components/BaseDrawer.vue";
import Upload from "../../components/Upload.vue";
import { addAdmin, deleteAdmin, getAdminList, modifyAdmin, modifyAdminStatus } from "../../api/modules/auth";

const pageSize = 10;
const currentPage = ref(1);
const loading = ref(false);
const totalCount = ref(0);
const managerList = ref([]);
const roleOptions = ref([]);

const searchForm = reactive({
	keyword: "",
});

const createManagerDrawerVisible = ref(false);
const createManagerSubmitting = ref(false);
const createManagerFormRef = ref();
const createManagerUploadList = ref([]);
const editingManagerId = ref("");
const isEditingManager = ref(false);

const createManagerForm = reactive({
	username: "",
	password: "",
	avatar: "",
	roleId: "",
	status: true,
});

const createManagerRules = {
	username: [{ required: true, message: "请输入用户名", trigger: "blur" }],
	roleId: [{ required: true, message: "请选择所属角色", trigger: "change" }],
};

// 管理员列表拉取：根据页码和关键词同步表格、总数和角色选项
async function fetchManagerList(page = currentPage.value) {
	loading.value = true;

	try {
		const data = await getAdminList(page, {
			limit: pageSize,
			keyword: searchForm.keyword.trim(),
		});

		managerList.value = Array.isArray(data?.list)
			? data.list.map((item) => ({
					id: item.id,
					name: item.username || "",
					role: item.role?.name || "",
					status: Number(item.status) === 1,
					avatar: item.avatar || "",
					roleId: item.role_id || "",
					super: Number(item.super || 0),
					createTime: item.create_time || "",
					updateTime: item.update_time || "",
				}))
			: [];
		totalCount.value = Number(data?.totalCount || 0);
		roleOptions.value = Array.isArray(data?.roles) ? data.roles : [];
	} catch (error) {
		ElMessage.error(error?.message || "管理员列表加载失败");
	} finally {
		loading.value = false;
	}
}

onMounted(() => {
	fetchManagerList();
});

// 搜索提交：重置到第一页并重新拉取列表
async function handleSearch() {
	currentPage.value = 1;
	await fetchManagerList(1);
}

// 条件重置：清空关键词并恢复第一页数据
async function handleReset() {
	searchForm.keyword = "";
	currentPage.value = 1;
	await fetchManagerList(1);
}

// 分页切换：按页拉取后端列表
async function handlePageChange(page) {
	currentPage.value = page;
	await fetchManagerList(page);
}

// 状态切换：同步管理员启用状态，失败时回滚界面值
async function handleStatusChange(row, value) {
	const nextStatus = value ? 1 : 0;

	try {
		await modifyAdminStatus(row.id, {
			status: nextStatus,
		});
		ElMessage.success(`${row.name || "管理员"}状态更新成功`);
	} catch (error) {
		row.status = !value;
		ElMessage.error(error?.message || "管理员状态更新失败");
	}
}

// 新建入口：打开新增管理员抽屉
function handleCreateManager() {
	isEditingManager.value = false;
	editingManagerId.value = "";
	createManagerDrawerVisible.value = true;
}

// 修改入口：回填当前管理员信息并打开编辑抽屉
function handleEditManager(row) {
	isEditingManager.value = true;
	editingManagerId.value = row?.id || "";
	createManagerForm.username = row?.name || "";
	createManagerForm.password = "";
	createManagerForm.avatar = row?.avatar || "";
	createManagerForm.roleId = row?.roleId || "";
	createManagerForm.status = Boolean(row?.status);
	createManagerUploadList.value = row?.avatar
		? [
				{
					name: "当前头像",
					url: row.avatar,
					status: "success",
				},
			]
		: [];
	createManagerDrawerVisible.value = true;
}

// 上传变化：同步头像文件列表并暂存展示值
function handleAvatarChange(file, fileList) {
	createManagerUploadList.value = fileList;
	createManagerForm.avatar = file?.url || file?.name || createManagerForm.avatar;
}

// 上传移除：清空头像占位值
function handleAvatarRemove(file, fileList) {
	createManagerUploadList.value = fileList || [];
	if (!createManagerUploadList.value.length) {
		createManagerForm.avatar = "";
	}
}

// 表单重置：关闭抽屉时恢复表单默认状态
function resetCreateManagerForm() {
	isEditingManager.value = false;
	editingManagerId.value = "";
	createManagerForm.username = "";
	createManagerForm.password = "";
	createManagerForm.avatar = "";
	createManagerForm.roleId = "";
	createManagerForm.status = true;
	createManagerUploadList.value = [];
	createManagerFormRef.value?.clearValidate();
}

function handleCloseCreateManagerDrawer(done) {
	resetCreateManagerForm();
	done();
}

function handleCancelCreateManager() {
	createManagerDrawerVisible.value = false;
	resetCreateManagerForm();
}

// 提交保存：按新增或修改模式执行管理员保存
async function handleSubmitCreateManager() {
	if (!createManagerFormRef.value) {
		return;
	}

	const isValid = await createManagerFormRef.value.validate().catch(() => false);
	if (!isValid) {
		return;
	}

	if (!isEditingManager.value && !createManagerForm.password) {
		ElMessage.warning("请输入密码");
		return;
	}

	createManagerSubmitting.value = true;

	try {
		if (isEditingManager.value && editingManagerId.value) {
			const payload = {
				username: createManagerForm.username,
				avatar: createManagerForm.avatar,
				role_id: createManagerForm.roleId,
				status: createManagerForm.status ? 1 : 0,
			};

			if (createManagerForm.password) {
				payload.password = createManagerForm.password;
			}

			await modifyAdmin(editingManagerId.value, payload);
			ElMessage.success(`${createManagerForm.username} 修改成功`);
			await fetchManagerList(currentPage.value);
		} else {
			await addAdmin({
				username: createManagerForm.username,
				password: createManagerForm.password,
				role_id: createManagerForm.roleId,
				status: createManagerForm.status ? 1 : 0,
				avatar: createManagerForm.avatar || "",
			});
			ElMessage.success(`${createManagerForm.username} 新增成功`);
			currentPage.value = 1;
			await fetchManagerList(1);
		}

		handleCancelCreateManager();
	} catch (error) {
		ElMessage.error(error?.message || (isEditingManager.value ? "管理员修改失败" : "管理员新增失败"));
	} finally {
		createManagerSubmitting.value = false;
	}
}

// 删除管理员：确认后调用接口，并刷新当前页列表
async function handleDeleteManager(row) {
	if (!row?.id) {
		return;
	}

	try {
		await deleteAdmin(row.id);
		ElMessage.success(`${row.name || "管理员"} 删除成功`);

		const nextPage =
			managerList.value.length === 1 && currentPage.value > 1 ? currentPage.value - 1 : currentPage.value;
		currentPage.value = nextPage;
		await fetchManagerList(nextPage);
	} catch (error) {
		ElMessage.error(error?.message || "管理员删除失败");
	}
}
</script>

<template>
	<section class="manager-page">
		<!-- 顶部搜索区：左侧关键词输入，右侧查询和重置 -->
		<el-card shadow="never" class="manager-search-card">
			<div class="manager-search">
				<div class="manager-search__left">
					<el-input
						v-model="searchForm.keyword"
						placeholder="请输入管理员名称或 ID"
						clearable
						@keyup.enter="handleSearch" />
				</div>

				<div class="manager-search__right">
					<el-button type="primary" @click="handleSearch">搜索</el-button>
					<el-button @click="handleReset">重置</el-button>
				</div>
			</div>
		</el-card>

		<!-- 内容区：展示管理员列表和分页 -->
		<el-card shadow="never" class="manager-table-card manager-table-h" v-loading="loading">
			<div class="manager-action manager-table__toolbar">
				<el-button type="primary" @click="handleCreateManager">新增管理员</el-button>
			</div>

			<el-table :data="managerList" border stripe>
				<el-table-column label="管理员" min-width="260">
					<template #default="{ row }">
						<div class="manager-user">
							<el-avatar :size="48" :src="row.avatar">
								{{ row.name?.slice(0, 1) || "A" }}
							</el-avatar>
							<div class="manager-user__meta">
								<p class="manager-user__name">{{ row.name }}</p>
								<p class="manager-user__id">ID：{{ row.id }}</p>
							</div>
						</div>
					</template>
				</el-table-column>

				<el-table-column prop="role" label="所属角色" min-width="180" />

				<el-table-column label="状态" width="120" align="center">
					<template #default="{ row }">
						<el-switch v-model="row.status" @change="(value) => handleStatusChange(row, value)" />
					</template>
				</el-table-column>

				<el-table-column label="操作" width="160" fixed="right" align="center">
					<template #default="{ row }">
						<el-button text type="primary" @click="handleEditManager(row)">修改</el-button>
						<el-popconfirm
							title="是否确认删除？"
							confirm-button-text="是"
							cancel-button-text="否"
							@confirm="handleDeleteManager(row)">
							<template #reference>
								<el-button text type="danger">删除</el-button>
							</template>
						</el-popconfirm>
					</template>
				</el-table-column>
			</el-table>

			<div class="manager-table__pagination">
				<el-pagination
					background
					layout="prev, pager, next"
					:current-page="currentPage"
					:page-size="pageSize"
					:total="totalCount"
					@current-change="handlePageChange" />
			</div>
		</el-card>

		<!-- 管理员抽屉：用于新增和修改管理员 -->
		<BaseDrawer
			v-model="createManagerDrawerVisible"
			:title="isEditingManager ? '修改管理员' : '新增管理员'"
			size="520px"
			destroy-on-close
			:before-close="handleCloseCreateManagerDrawer">
			<el-form
				ref="createManagerFormRef"
				:model="createManagerForm"
				:rules="createManagerRules"
				label-width="88px"
				class="manager-form">
				<el-form-item label="用户名" prop="username">
					<el-input v-model="createManagerForm.username" placeholder="请输入用户名" clearable />
				</el-form-item>

				<el-form-item label="密码" prop="password">
					<el-input
						v-model="createManagerForm.password"
						type="password"
						show-password
						:placeholder="isEditingManager ? '留空则不修改密码' : '请输入密码'" />
				</el-form-item>

				<el-form-item label="头像">
					<Upload
						v-model:file-list="createManagerUploadList"
						action=""
						:limit="1"
						accept="image/*"
						:auto-upload="false"
						:show-file-list="true"
						description="支持拖拽或点击选择头像"
						tip="当前仅保留头像选择结果，未接入头像上传接口"
						@change="handleAvatarChange"
						@remove="handleAvatarRemove" />
				</el-form-item>

				<el-form-item label="所属角色" prop="roleId">
					<el-select v-model="createManagerForm.roleId" placeholder="请选择所属角色" class="manager-form__select">
						<el-option
							v-for="item in roleOptions"
							:key="item.id"
							:label="item.name || ''"
							:value="item.id" />
					</el-select>
				</el-form-item>

				<el-form-item label="状态">
					<el-switch v-model="createManagerForm.status" />
				</el-form-item>
			</el-form>

			<template #footer>
				<div class="manager-drawer__footer">
					<el-button @click="handleCancelCreateManager">取消</el-button>
					<el-button type="primary" :loading="createManagerSubmitting" @click="handleSubmitCreateManager">
						{{ isEditingManager ? "提交修改" : "提交" }}
					</el-button>
				</div>
			</template>
		</BaseDrawer>
	</section>
</template>

<style lang="scss" scoped>
.manager-page {
	display: flex;
	flex-direction: column;
	gap: 20px;
}

.manager-search-card,
.manager-table-card {
	border: 1px solid #ebeef5;
	border-radius: 6px;
	box-shadow: none;

	:deep(.el-card__body) {
		padding: 20px;
	}
}

.manager-search {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 16px;
}

.manager-search__left {
	flex: 1;
	max-width: 360px;
}

.manager-search__right,
.manager-action {
	display: flex;
	align-items: center;
	gap: 12px;
}

.manager-table__toolbar {
	padding-bottom: 16px;
	margin-bottom: 16px;
	border-bottom: 1px solid #ebeef5;
}

.manager-table-h {
	min-height: 625px;
}

.manager-user {
	display: flex;
	align-items: center;
	gap: 12px;
}

.manager-user__meta {
	display: flex;
	flex-direction: column;
	gap: 4px;
}

.manager-user__name,
.manager-user__id {
	margin: 0;
}

.manager-user__name {
	font-size: 14px;
	font-weight: 600;
	color: #303133;
}

.manager-user__id {
	font-size: 12px;
	color: #909399;
}

.manager-form {
	padding-right: 12px;
}

.manager-form__select {
	width: 100%;
}

.manager-drawer__footer {
	display: flex;
	justify-content: flex-end;
	gap: 12px;
	width: 100%;
}

.manager-table__pagination {
	display: flex;
	justify-content: flex-end;
	padding-top: 16px;
	margin-top: 16px;
	border-top: 1px solid #ebeef5;
}

@media (max-width: 768px) {
	.manager-search {
		flex-direction: column;
		align-items: stretch;
	}

	.manager-search__left {
		max-width: none;
	}

	.manager-search__right {
		justify-content: flex-end;
	}
}
</style>

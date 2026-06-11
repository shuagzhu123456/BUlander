<script setup>
// 角色管理页面：负责角色列表渲染、分页与权限分配抽屉交互
import { nextTick, onMounted, ref } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import BaseDrawer from "../../components/BaseDrawer.vue";
import { getMenuList, getRoleList } from "../../api/modules/auth";

const pageSize = 10;
const currentPage = ref(1);
const loading = ref(false);
const totalCount = ref(0);
const roleList = ref([]);
const assignPermissionDrawerVisible = ref(false);
const assignPermissionSubmitting = ref(false);
const permissionTreeLoading = ref(false);
const permissionTreeRef = ref();
const permissionTree = ref([]);
const currentRole = ref(null);
const checkedPermissionKeys = ref([]);

// 权限树配置：声明树形控件字段映射关系
const permissionTreeProps = {
	label: "label",
	children: "children",
};

// 角色列表拉取：按页同步角色表格和总数
async function fetchRoleList(page = currentPage.value) {
	loading.value = true;

	try {
		const data = await getRoleList(page);

		roleList.value = Array.isArray(data?.list)
			? data.list.map((item) => ({
					id: item.id,
					name: item.name || "",
					desc: item.desc || "",
					status: Number(item.status) === 1,
					rules: Array.isArray(item.rules) ? item.rules : [],
					createTime: item.create_time || "",
					updateTime: item.update_time || "",
				}))
			: [];
		totalCount.value = Number(data?.totalCount || 0);
	} catch (error) {
		ElMessage.error(error?.message || "角色列表加载失败");
	} finally {
		loading.value = false;
	}
}

onMounted(() => {
	fetchRoleList();
});

// 权限树转换：将菜单接口结构整理成角色页可勾选树节点
function normalizePermissionTree(list = [], level = 1) {
	return (Array.isArray(list) ? list : []).map((item) => ({
		id: item.id,
		label: item.name || item.desc || item.condition || `节点${item.id}`,
		level,
		menu: Number(item.menu) === 1 ? 1 : 0,
		children: normalizePermissionTree(item.child || [], level + 1),
		raw: item,
	}));
}

// 已选权限归一化：兼容角色接口返回的多种规则字段结构
function normalizeCheckedPermissionKeys(rules = []) {
	return (Array.isArray(rules) ? rules : [])
		.map((item) => {
			if (typeof item === "number" || typeof item === "string") {
				return Number(item);
			}

			if (item && typeof item === "object") {
				return Number(item.id || item.rule_id || item.ruleId || 0);
			}

			return 0;
		})
		.filter((item) => Number.isFinite(item) && item > 0);
}

// 权限树拉取：复用权限页同源菜单接口获取可勾选权限数据
async function fetchPermissionTree() {
	permissionTreeLoading.value = true;

	try {
		const data = await getMenuList();
		permissionTree.value = normalizePermissionTree(data?.list || []);
	} catch (error) {
		ElMessage.error(error?.message || "权限树加载失败");
	} finally {
		permissionTreeLoading.value = false;
	}
}

// 新增入口：当前阶段保留前端占位提示
function handleCreateRole() {
	ElMessage.info("新增角色功能待接入");
}

// 分页切换：同步更新当前页码并重新拉取列表
async function handlePageChange(page) {
	currentPage.value = page;
	await fetchRoleList(page);
}

// 状态切换：当前阶段保留本地切换提示
function handleStatusChange(row, value) {
	row.status = value;
	ElMessage.success(`${row.name}状态已${value ? "启用" : "停用"}`);
}

// 抽屉重置：关闭权限分配时清理当前角色和勾选结果
function resetAssignPermissionState() {
	currentRole.value = null;
	checkedPermissionKeys.value = [];
	permissionTreeRef.value?.setCheckedKeys([]);
}

// 抽屉关闭：处理关闭前的状态清理逻辑
function handleCloseAssignPermissionDrawer(done) {
	resetAssignPermissionState();
	done();
}

// 抽屉取消：手动关闭并恢复初始状态
function handleCancelAssignPermission() {
	assignPermissionDrawerVisible.value = false;
	resetAssignPermissionState();
}

// 权限分配入口：打开抽屉并回显当前角色已有权限
async function handleAssignPermission(row) {
	currentRole.value = row;
	checkedPermissionKeys.value = normalizeCheckedPermissionKeys(row?.rules || []);
	assignPermissionDrawerVisible.value = true;

	if (!permissionTree.value.length) {
		await fetchPermissionTree();
	}

	await nextTick();
	permissionTreeRef.value?.setCheckedKeys(checkedPermissionKeys.value);
}

// 权限提交：收集当前勾选结果并做前端模拟保存
async function handleSubmitAssignPermission() {
	if (!currentRole.value) {
		return;
	}

	assignPermissionSubmitting.value = true;

	try {
		const checkedKeys = permissionTreeRef.value?.getCheckedKeys(false) || [];
		const halfCheckedKeys = permissionTreeRef.value?.getHalfCheckedKeys() || [];
		const mergedKeys = Array.from(new Set([...checkedKeys, ...halfCheckedKeys]));

		currentRole.value.rules = mergedKeys;
		checkedPermissionKeys.value = mergedKeys;
		assignPermissionDrawerVisible.value = false;
		ElMessage.success(`${currentRole.value.name} 的权限分配已更新`);
		resetAssignPermissionState();
	} finally {
		assignPermissionSubmitting.value = false;
	}
}

// 修改入口：当前阶段保留前端占位提示
function handleEditRole(row) {
	ElMessage.info(`${row.name} 的修改功能待接入`);
}

// 删除操作：当前阶段保留本地删除演示并兼容分页回退
async function handleDeleteRole(row) {
	if (!row?.id) {
		return;
	}

	try {
		await ElMessageBox.confirm(`是否确认删除角色“${row.name}”？`, "删除确认", {
			type: "warning",
			confirmButtonText: "确认",
			cancelButtonText: "取消",
		});

		roleList.value = roleList.value.filter((item) => item.id !== row.id);
		totalCount.value = Math.max(0, totalCount.value - 1);

		if (!roleList.value.length && currentPage.value > 1) {
			currentPage.value -= 1;
			await fetchRoleList(currentPage.value);
		}

		ElMessage.success(`${row.name} 删除成功`);
	} catch (error) {
		// 用户取消时不提示错误
	}
}
</script>

<template>
	<section class="role-page">
		<el-card shadow="never" class="role-card role-table-h">
			<!-- 顶部按钮区：保留新增角色主操作 -->
			<div class="role-action role-card__toolbar">
				<el-button type="primary" @click="handleCreateRole">新增角色</el-button>
			</div>

			<!-- 内容区：展示角色表格和分页 -->
			<el-table :data="roleList" border stripe v-loading="loading">
				<el-table-column prop="name" label="角色名称" min-width="180" />
				<el-table-column prop="desc" label="角色描述" min-width="320" show-overflow-tooltip />

				<el-table-column label="状态" width="120" align="center">
					<template #default="{ row }">
						<el-switch v-model="row.status" @change="(value) => handleStatusChange(row, value)" />
					</template>
				</el-table-column>

				<el-table-column label="操作" width="280" fixed="right" align="center">
					<template #default="{ row }">
						<el-button text type="primary" @click="handleAssignPermission(row)">权限分配</el-button>
						<el-button text type="primary" @click="handleEditRole(row)">修改</el-button>
						<el-popconfirm
							title="是否确认删除该角色？"
							confirm-button-text="确认"
							cancel-button-text="取消"
							@confirm="handleDeleteRole(row)">
							<template #reference>
								<el-button text type="danger">删除</el-button>
							</template>
						</el-popconfirm>
					</template>
				</el-table-column>
			</el-table>

			<div class="role-table__pagination">
				<el-pagination
					background
					layout="prev, pager, next"
					:current-page="currentPage"
					:page-size="pageSize"
					:total="totalCount"
					@current-change="handlePageChange" />
			</div>
		</el-card>

		<!-- 权限分配抽屉：用于展示当前角色的可勾选权限树 -->
		<BaseDrawer
			v-model="assignPermissionDrawerVisible"
			:title="`${currentRole?.name || '当前角色'} 权限分配`"
			size="520px"
			destroy-on-close
			:before-close="handleCloseAssignPermissionDrawer">
			<div v-loading="permissionTreeLoading" class="role-permission">
				<el-tree
					ref="permissionTreeRef"
					:data="permissionTree"
					:props="permissionTreeProps"
					node-key="id"
					show-checkbox
					default-expand-all
					check-on-click-node
					class="role-permission__tree" />
			</div>

			<template #footer>
				<div class="role-drawer__footer">
					<el-button @click="handleCancelAssignPermission">取消</el-button>
					<el-button type="primary" :loading="assignPermissionSubmitting" @click="handleSubmitAssignPermission">
						提交
					</el-button>
				</div>
			</template>
		</BaseDrawer>
	</section>
</template>

<style lang="scss" scoped>
.role-page {
	display: flex;
	flex-direction: column;
}

.role-card {
	border: 1px solid #ebeef5;
	border-radius: 6px;
	box-shadow: none;

	:deep(.el-card__body) {
		padding: 20px;
	}
}

.role-action {
	display: flex;
	align-items: center;
	gap: 12px;
}

.role-card__toolbar {
	padding-bottom: 16px;
	margin-bottom: 16px;
	border-bottom: 1px solid #ebeef5;
}

.role-table-h {
	min-height: 625px;
}

.role-table__pagination {
	display: flex;
	justify-content: flex-end;
	padding-top: 16px;
	margin-top: 16px;
	border-top: 1px solid #ebeef5;
}

.role-permission {
	min-height: 420px;
	padding-right: 12px;
}

.role-permission__tree {
	border: 1px solid #ebeef5;
	border-radius: 6px;
	padding: 12px;
	background: #fff;
}

.role-drawer__footer {
	display: flex;
	justify-content: flex-end;
	gap: 12px;
	width: 100%;
}

@media (max-width: 768px) {
	.role-table__pagination {
		justify-content: center;
	}
}
</style>

<script setup>
// 权限分配页面：负责渲染权限树、节点行内操作与新增权限抽屉
import { computed, onMounted, reactive, ref } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import * as ElementPlusIconsVue from "@element-plus/icons-vue";
import { Document, HelpFilled } from "@element-plus/icons-vue";
import BaseDrawer from "../../components/BaseDrawer.vue";
import { getMenuList } from "../../api/modules/auth";

// 自增种子：用于本地模拟新增节点时生成临时 ID
const idSeed = ref(1000);

// 权限树数据：由后端菜单权限树转换而来
const permissionTree = ref([]);

// 当前高亮节点：用于同步树节点选中态
const selectedNodeId = ref(null);

// 树组件配置：声明节点字段映射关系
const treeProps = {
	label: "label",
	children: "children",
};

// 新增抽屉显隐：控制权限新增表单的打开与关闭
const createPermissionDrawerVisible = ref(false);

// 抽屉提交态：用于提交按钮加载反馈
const createPermissionSubmitting = ref(false);

// 抽屉模式：区分新增、增加与修改三种场景
const permissionDrawerMode = ref("create");

// 当前编辑节点：用于修改场景定位被编辑的树节点
const editingPermissionNodeId = ref(null);

// 抽屉表单引用：用于表单校验与重置
const createPermissionFormRef = ref();

// 图标选项：提供菜单图标下拉可选项
const iconOptions = [
	"Menu",
	"Setting",
	"Goods",
	"List",
	"Operation",
	"Document",
	"Tickets",
	"Monitor",
	"Promotion",
	"User",
	"UserFilled",
	"Grid",
	"FolderOpened",
	"Lock",
	"HelpFilled",
];

// 请求方式选项：提供规则节点的请求方法下拉
const methodOptions = ["GET", "POST", "PUT", "DELETE", "PATCH"];

// 新增表单：承载菜单与规则新增所需字段
const createPermissionForm = reactive({
	parentIds: [],
	menuRule: 1,
	name: "",
	icon: "",
	frontpath: "",
	condition: "",
	method: "GET",
	order: 50,
});

// 抽屉表单规则：只校验当前模式下的关键字段
const createPermissionRules = {
	name: [{ required: true, message: "请输入名称", trigger: "blur" }],
	icon: [
		{
			validator: (rule, value, callback) => {
				if (Number(createPermissionForm.menuRule) === 1 && !String(value || "").trim()) {
					callback(new Error("请选择菜单图标"));
					return;
				}
				callback();
			},
			trigger: "change",
		},
	],
	condition: [
		{
			validator: (rule, value, callback) => {
				if (Number(createPermissionForm.menuRule) === 0 && !String(value || "").trim()) {
					callback(new Error("请输入后端规则"));
					return;
				}
				callback();
			},
			trigger: "blur",
		},
	],
	method: [
		{
			validator: (rule, value, callback) => {
				if (Number(createPermissionForm.menuRule) === 0 && !String(value || "").trim()) {
					callback(new Error("请选择请求方式"));
					return;
				}
				callback();
			},
			trigger: "change",
		},
	],
};

// 抽屉标题：按当前场景切换抽屉标题文案
const permissionDrawerTitle = computed(() => {
	if (permissionDrawerMode.value === "edit") {
		return "修改权限";
	}

	return "新增权限";
});

// 提交按钮文案：按当前场景切换底部按钮文字
const permissionDrawerSubmitText = computed(() => {
	return permissionDrawerMode.value === "edit" ? "提交修改" : "提交";
});

// 级联选项：从菜单树提取可作为上级菜单的节点，修改时排除当前节点及其子树
const parentMenuOptions = computed(() => buildCascaderOptions(permissionTree.value, editingPermissionNodeId.value));

// 是否已选择上级菜单：用于控制前端路由字段显隐
const hasSelectedParentMenu = computed(
	() => Array.isArray(createPermissionForm.parentIds) && createPermissionForm.parentIds.length > 0,
);

// 当前表单是否为菜单模式：用于切换表单字段
const isMenuRule = computed(() => Number(createPermissionForm.menuRule) === 1);

// 图标名转换：将接口图标名转成 Element Plus 组件名
function toPascalCase(value = "") {
	return String(value)
		.split(/[-_\s]+/)
		.filter(Boolean)
		.map((segment) => segment.charAt(0).toUpperCase() + segment.slice(1))
		.join("");
}

// 图标解析：按侧边栏同规则获取图标组件，缺省时回退兜底图标
function resolveIconComponent(iconName = "") {
	return ElementPlusIconsVue[String(iconName || "")] || HelpFilled;
}

// 节点图标：供树节点与下拉项统一渲染图标
function getNodeIcon(node) {
	return resolveIconComponent(node?.icon) || Document;
}

// 菜单树转换：将接口返回结构转成当前树组件所需结构
function normalizePermissionTree(list = [], level = 1) {
	return (Array.isArray(list) ? list : []).map((item) => {
		const children = normalizePermissionTree(item.child || [], level + 1);
		const menu = Number(item.menu) === 1 ? 1 : 0;
		const status = Number(item.status) === 1 ? 1 : 0;

		return {
			id: item.id,
			parentId: item.rule_id || 0,
			label: item.name || item.desc || item.condition || `节点${item.id}`,
			type: menu === 1 ? "menu" : "permission",
			level,
			menu,
			icon: toPascalCase(item.icon || ""),
			status,
			enabled: status === 1,
			path: item.frontpath || "",
			method: item.method || "",
			condition: item.condition || "",
			order: Number(item.order || 0),
			raw: item,
			children,
		};
	});
}

// 级联构建：仅保留菜单节点作为可选上级菜单
function buildCascaderOptions(list = [], excludedId = null) {
	return (Array.isArray(list) ? list : [])
		.filter((item) => Number(item.id) !== Number(excludedId || 0))
		.filter((item) => Number(item.menu) === 1)
		.map((item) => ({
			value: item.id,
			label: item.label,
			children: buildCascaderOptions(item.children || [], excludedId),
		}));
}

// 权限树拉取：加载后端树形菜单并同步默认选中节点
async function fetchPermissionTree() {
	try {
		const data = await getMenuList();
		const treeData = normalizePermissionTree(data?.list || []);

		permissionTree.value = treeData;
		selectedNodeId.value = treeData.length ? treeData[0].id : null;
		syncIdSeed(treeData);
	} catch (error) {
		ElMessage.error(error?.message || "权限树加载失败");
	}
}

onMounted(() => {
	fetchPermissionTree();
});

// 种子同步：确保本地新增 ID 不与现有树节点冲突
function syncIdSeed(tree = []) {
	let maxId = idSeed.value;

	const walk = (list) => {
		list.forEach((item) => {
			maxId = Math.max(maxId, Number(item.id || 0));
			if (Array.isArray(item.children) && item.children.length) {
				walk(item.children);
			}
		});
	};

	walk(tree);
	idSeed.value = maxId;
}

// 节点定位：递归查找指定 ID 的节点
function findNodeById(tree, id) {
	for (const node of tree) {
		if (node.id === id) {
			return node;
		}

		if (Array.isArray(node.children) && node.children.length) {
			const result = findNodeById(node.children, id);
			if (result) {
				return result;
			}
		}
	}

	return null;
}

// 节点定位：递归查找目标节点及其父节点、所在列表
function findNodeWithParent(tree, id, parent = null) {
	for (const node of tree) {
		if (node.id === id) {
			return {
				node,
				parent,
				list: tree,
			};
		}

		if (Array.isArray(node.children) && node.children.length) {
			const result = findNodeWithParent(node.children, id, node);
			if (result) {
				return result;
			}
		}
	}

	return null;
}

// ID 生成：返回下一个可用节点 ID
function getNextId() {
	idSeed.value += 1;
	return idSeed.value;
}

// 表单重置：关闭抽屉时恢复新增表单初始值
function resetCreatePermissionForm() {
	permissionDrawerMode.value = "create";
	editingPermissionNodeId.value = null;
	createPermissionForm.parentIds = [];
	createPermissionForm.menuRule = 1;
	createPermissionForm.name = "";
	createPermissionForm.icon = "";
	createPermissionForm.frontpath = "";
	createPermissionForm.condition = "";
	createPermissionForm.method = "GET";
	createPermissionForm.order = 50;
	createPermissionFormRef.value?.clearValidate();
}

// 抽屉关闭：处理关闭前的表单重置逻辑
function handleCloseCreatePermissionDrawer(done) {
	resetCreatePermissionForm();
	done();
}

// 抽屉取消：手动关闭并恢复新增表单
function handleCancelCreatePermission() {
	createPermissionDrawerVisible.value = false;
	resetCreatePermissionForm();
}

// 表单回填：根据指定节点信息回显抽屉表单内容
function fillPermissionFormByNode(targetNode, mode = "edit") {
	const parentPath = targetNode?.parentId ? buildNodePath(permissionTree.value, targetNode.parentId) : [];

	createPermissionForm.parentIds = parentPath;
	createPermissionForm.menuRule = Number(targetNode?.menu) === 1 ? 1 : 0;
	createPermissionForm.name = targetNode?.label || "";
	createPermissionForm.icon = targetNode?.icon || "";
	createPermissionForm.frontpath = targetNode?.path || "";
	createPermissionForm.condition = targetNode?.condition || "";
	createPermissionForm.method = targetNode?.method || "GET";
	createPermissionForm.order = Number(targetNode?.order || 0);
	permissionDrawerMode.value = mode;
	editingPermissionNodeId.value = targetNode?.id || null;
}

// 新增入口：打开抽屉，并按当前场景预填表单
function openCreatePermissionDrawer(mode = "create", targetNode = null) {
	resetCreatePermissionForm();
	permissionDrawerMode.value = mode;

	if (mode === "edit" && targetNode?.id) {
		fillPermissionFormByNode(targetNode, "edit");
		selectedNodeId.value = targetNode.id;
		createPermissionDrawerVisible.value = true;
		return;
	}

	if (targetNode?.id) {
		if (Number(targetNode.menu) !== 1) {
			ElMessage.warning("权限节点不能作为上级菜单");
			return;
		}

		createPermissionForm.parentIds = buildNodePath(permissionTree.value, targetNode.id);
		const nextLevel = Number(targetNode.level || 0) + 1;
		createPermissionForm.menuRule = nextLevel >= 3 ? 0 : 1;
	}

	selectedNodeId.value = targetNode?.id || selectedNodeId.value;
	createPermissionDrawerVisible.value = true;
}

// 顶部新增：打开一级权限新增抽屉
function handleCreateRootPermission() {
	openCreatePermissionDrawer("create");
}

// 行内新增：按当前节点作为默认上级菜单打开抽屉
function handleAddChildNode(targetNode) {
	if (!targetNode) {
		ElMessage.warning("请先选择要新增的节点");
		return;
	}

	openCreatePermissionDrawer("append", targetNode);
}

// 路径构建：为级联选择器生成节点路径数组
function buildNodePath(tree, targetId, path = []) {
	for (const node of tree) {
		const nextPath = [...path, node.id];
		if (node.id === targetId) {
			return nextPath;
		}

		if (Array.isArray(node.children) && node.children.length) {
			const result = buildNodePath(node.children, targetId, nextPath);
			if (result.length) {
				return result;
			}
		}
	}

	return [];
}

// 字段联动：切换规则类型时同步清理非当前模式字段
function handleRuleTypeChange(value) {
	if (Number(value) === 1) {
		createPermissionForm.condition = "";
		createPermissionForm.method = "GET";
	} else {
		createPermissionForm.icon = "";
		createPermissionForm.frontpath = "";
	}
	createPermissionFormRef.value?.clearValidate();
}

// 新增提交：基于表单内容向树中追加菜单或规则节点
async function handleSubmitCreatePermission() {
	if (!createPermissionFormRef.value) {
		return;
	}

	const isValid = await createPermissionFormRef.value.validate().catch(() => false);
	if (!isValid) {
		return;
	}

	createPermissionSubmitting.value = true;

	try {
		const parentId =
			Array.isArray(createPermissionForm.parentIds) && createPermissionForm.parentIds.length
				? createPermissionForm.parentIds[createPermissionForm.parentIds.length - 1]
				: 0;
		const parentNode = parentId ? findNodeById(permissionTree.value, parentId) : null;
		const nextLevel = parentNode ? Number(parentNode.level || 0) + 1 : 1;
		const menu = Number(createPermissionForm.menuRule) === 1 ? 1 : 0;
		const nodePayload = {
			parentId,
			label: createPermissionForm.name.trim(),
			type: menu === 1 ? "menu" : "permission",
			level: nextLevel,
			menu,
			icon: menu === 1 ? toPascalCase(createPermissionForm.icon || "") : "",
			status: 1,
			enabled: true,
			path: menu === 1 ? String(createPermissionForm.frontpath || "").trim() : "",
			method: menu === 0 ? createPermissionForm.method : "",
			condition: menu === 0 ? String(createPermissionForm.condition || "").trim() : "",
			order: Number(createPermissionForm.order || 0),
			raw: null,
		};

		if (permissionDrawerMode.value === "edit" && editingPermissionNodeId.value) {
			const currentTarget = findNodeWithParent(permissionTree.value, editingPermissionNodeId.value);
			if (!currentTarget?.node) {
				ElMessage.warning("未找到要修改的节点");
				return;
			}

			const updatedNode = {
				...currentTarget.node,
				...nodePayload,
				id: currentTarget.node.id,
				children: currentTarget.node.children || [],
			};

			currentTarget.list.splice(
				currentTarget.list.findIndex((item) => item.id === currentTarget.node.id),
				1,
			);

			if (parentNode) {
				if (!Array.isArray(parentNode.children)) {
					parentNode.children = [];
				}
				parentNode.children = [...parentNode.children, updatedNode];
			} else {
				permissionTree.value = [...permissionTree.value, updatedNode];
			}

			permissionTree.value = [...permissionTree.value];
			selectedNodeId.value = updatedNode.id;
			createPermissionDrawerVisible.value = false;
			resetCreatePermissionForm();
			ElMessage.success(menu === 1 ? "菜单修改成功" : "规则修改成功");
		} else {
			const newNode = {
				id: getNextId(),
				...nodePayload,
				children: [],
			};

			if (parentNode) {
				if (!Array.isArray(parentNode.children)) {
					parentNode.children = [];
				}
				parentNode.children = [...parentNode.children, newNode];
			} else {
				permissionTree.value = [...permissionTree.value, newNode];
			}

			permissionTree.value = [...permissionTree.value];
			selectedNodeId.value = newNode.id;
			createPermissionDrawerVisible.value = false;
			resetCreatePermissionForm();
			ElMessage.success(menu === 1 ? "菜单新增成功" : "规则新增成功");
		}
	} catch (error) {
		ElMessage.error(error?.message || (permissionDrawerMode.value === "edit" ? "修改权限失败" : "新增权限失败"));
	} finally {
		createPermissionSubmitting.value = false;
	}
}

// 节点修改：打开抽屉并回显当前节点数据
function handleEditNode(targetNode) {
	if (!targetNode) {
		ElMessage.warning("请先选择要修改的节点");
		return;
	}

	openCreatePermissionDrawer("edit", targetNode);
}

// 节点删除：确认后移除节点并回退选中项
async function handleDeleteNode(targetNode) {
	if (!targetNode) {
		ElMessage.warning("请先选择要删除的节点");
		return;
	}

	try {
		await ElMessageBox.confirm(`确认删除“${targetNode.label}”吗？`, "删除确认", {
			type: "warning",
			confirmButtonText: "确认",
			cancelButtonText: "取消",
		});

		const target = findNodeWithParent(permissionTree.value, targetNode.id);
		if (!target) {
			return;
		}

		target.list.splice(
			target.list.findIndex((item) => item.id === targetNode.id),
			1,
		);

		if (target.parent) {
			selectedNodeId.value = target.parent.id;
		} else if (permissionTree.value.length) {
			selectedNodeId.value = permissionTree.value[0].id;
		} else {
			selectedNodeId.value = null;
		}

		permissionTree.value = [...permissionTree.value];
		ElMessage.success("节点已删除");
	} catch (error) {
		// 用户取消时不提示错误
	}
}
</script>

<template>
	<section class="access-page">
		<el-card shadow="never" class="access-card">
			<!-- 顶部操作区：保留新增权限主入口 -->
			<div class="access-toolbar">
				<el-button type="primary" @click="handleCreateRootPermission">新增权限</el-button>
			</div>

			<!-- 树内容区：展示权限树与每行节点操作 -->
			<div class="access-content">
				<el-tree
					:data="permissionTree"
					:props="treeProps"
					node-key="id"
					highlight-current
					:expand-on-click-node="false"
					:current-node-key="selectedNodeId"
					@node-click="(data) => (selectedNodeId.value = data.id)">
					<template #default="{ node, data }">
						<div class="access-tree-node">
							<div class="access-tree-node__main">
								<span
									:class="[
										'access-tree-node__tag',
										Number(data.menu) === 1 ? 'access-tree-node__tag--primary' : 'access-tree-node__tag--info',
									]">
									{{ Number(data.menu) === 1 ? "菜单" : "权限" }}
								</span>

								<el-icon class="access-tree-node__icon">
									<component :is="getNodeIcon(data)" />
								</el-icon>

								<span class="access-tree-node__label" :title="node.label">
									{{ node.label }}
								</span>
							</div>

							<div class="access-tree-node__actions">
								<span class="access-tree-node__status-text">状态</span>
								<el-switch
									v-model="data.enabled"
									@click.stop
									@change="
										(value) => {
											data.status = value ? 1 : 0;
											selectedNodeId.value = data.id;
										}
									" />
								<button
									type="button"
									class="access-tree-node__action access-tree-node__action--primary"
									@click.stop="handleEditNode(data)">
									修改
								</button>
								<button
									type="button"
									class="access-tree-node__action access-tree-node__action--primary"
									@click.stop="handleAddChildNode(data)">
									增加
								</button>
								<button
									type="button"
									class="access-tree-node__action access-tree-node__action--danger"
									@click.stop="handleDeleteNode(data)">
									删除
								</button>
							</div>
						</div>
					</template>
				</el-tree>
			</div>
		</el-card>

		<!-- 新增权限抽屉：承载菜单与规则动态表单 -->
		<BaseDrawer
			v-model="createPermissionDrawerVisible"
			:title="permissionDrawerTitle"
			size="560px"
			destroy-on-close
			:before-close="handleCloseCreatePermissionDrawer">
			<el-form
				ref="createPermissionFormRef"
				:model="createPermissionForm"
				:rules="createPermissionRules"
				label-width="88px"
				class="access-form">
				<!-- 上级菜单：按菜单树生成级联选项 -->
				<el-form-item label="上级菜单" prop="parentIds">
					<el-cascader
						v-model="createPermissionForm.parentIds"
						:options="parentMenuOptions"
						:props="{ checkStrictly: true, emitPath: true, value: 'value', label: 'label', children: 'children' }"
						clearable
						placeholder="请选择上级菜单"
						class="access-form__control" />
				</el-form-item>

				<!-- 菜单规则：切换菜单与规则两种新增模式 -->
				<el-form-item label="菜单规则" prop="menuRule">
					<el-radio-group v-model="createPermissionForm.menuRule" @change="handleRuleTypeChange">
						<el-radio-button :label="1">菜单</el-radio-button>
						<el-radio-button :label="0">规则</el-radio-button>
					</el-radio-group>
				</el-form-item>

				<!-- 菜单表单：展示菜单模式下的新增字段 -->
				<template v-if="isMenuRule">
					<el-form-item label="名称" prop="name">
						<el-input v-model="createPermissionForm.name" placeholder="请输入菜单名称" clearable />
					</el-form-item>

					<el-form-item v-if="hasSelectedParentMenu" label="前端路由" prop="frontpath">
						<el-input v-model="createPermissionForm.frontpath" placeholder="请输入前端路由" clearable />
					</el-form-item>

					<el-form-item label="菜单图标" prop="icon">
						<el-select
							v-model="createPermissionForm.icon"
							placeholder="请选择菜单图标"
							clearable
							class="access-form__control">
							<el-option v-for="item in iconOptions" :key="item" :label="item" :value="item">
								<div class="access-select-option">
									<el-icon class="access-select-option__icon">
										<component :is="resolveIconComponent(item)" />
									</el-icon>
									<span>{{ item }}</span>
								</div>
							</el-option>
						</el-select>
					</el-form-item>

					<el-form-item label="排序" prop="order">
						<el-input-number v-model="createPermissionForm.order" :min="0" :max="9999" />
					</el-form-item>
				</template>

				<!-- 规则表单：展示规则模式下的新增字段 -->
				<template v-else>
					<el-form-item label="名称" prop="name">
						<el-input v-model="createPermissionForm.name" placeholder="请输入规则名称" clearable />
					</el-form-item>

					<el-form-item label="后端规则" prop="condition">
						<el-input v-model="createPermissionForm.condition" placeholder="请输入后端规则" clearable />
					</el-form-item>

					<el-form-item label="请求方式" prop="method">
						<el-select v-model="createPermissionForm.method" placeholder="请选择请求方式" class="access-form__control">
							<el-option v-for="item in methodOptions" :key="item" :label="item" :value="item" />
						</el-select>
					</el-form-item>

					<el-form-item label="排序" prop="order">
						<el-input-number v-model="createPermissionForm.order" :min="0" :max="9999" />
					</el-form-item>
				</template>
			</el-form>

			<template #footer>
				<div class="access-drawer__footer">
					<el-button @click="handleCancelCreatePermission">取消</el-button>
					<el-button type="primary" :loading="createPermissionSubmitting" @click="handleSubmitCreatePermission">
						{{ permissionDrawerSubmitText }}
					</el-button>
				</div>
			</template>
		</BaseDrawer>
	</section>
</template>

<style lang="scss" scoped>
.access-page {
	display: flex;
	flex-direction: column;
}

.access-card {
	border: 1px solid #ebeef5;
	border-radius: 6px;
	box-shadow: none;

	:deep(.el-card__body) {
		padding: 20px;
	}
}

.access-toolbar {
	display: flex;
	align-items: center;
	gap: 12px;
	padding-bottom: 16px;
	margin-bottom: 16px;
	border-bottom: 1px solid #ebeef5;
}

.access-content {
	border: 1px solid #ebeef5;
	border-radius: 6px;
	padding: 12px;
	background: #fff;
	min-height: 560px;

	:deep(.el-tree-node__content) {
		height: 52px;
		border-radius: 6px;
		padding-left: 0;
		padding-right: 12px;
	}

	:deep(.el-tree-node.is-current > .el-tree-node__content) {
		background-color: #ecf5ff;
	}

	:deep(.el-tree) {
		background: transparent;
	}
}

.access-tree-node {
	display: flex;
	align-items: center;
	justify-content: space-between;
	width: 100%;
	min-width: 0;
	gap: 16px;
}

.access-tree-node__main {
	display: flex;
	align-items: center;
	min-width: 0;
	gap: 10px;
}

.access-tree-node__tag {
	display: inline-flex;
	align-items: center;
	justify-content: center;
	height: 22px;
	padding: 0 8px;
	font-size: 12px;
	border-radius: 11px;
	line-height: 1;
	white-space: nowrap;
}

.access-tree-node__tag--primary {
	color: #409eff;
	background: #ecf5ff;
}

.access-tree-node__tag--info {
	color: #909399;
	background: #f4f4f5;
}

.access-tree-node__icon {
	display: inline-flex;
	align-items: center;
	color: #606266;
	font-size: 16px;
}

.access-tree-node__label {
	flex: 1;
	min-width: 0;
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
	color: #303133;
}

.access-tree-node__actions {
	display: flex;
	align-items: center;
	justify-content: flex-end;
	gap: 12px;
	flex-shrink: 0;
}

.access-tree-node__status-text {
	font-size: 13px;
	color: #909399;
}

.access-tree-node__action {
	padding: 0;
	border: none;
	background: transparent;
	font-size: 14px;
	line-height: 1;
	cursor: pointer;
}

.access-tree-node__action--primary {
	color: #409eff;
}

.access-tree-node__action--danger {
	color: #f56c6c;
}

.access-form {
	padding-right: 12px;
}

.access-form__control {
	width: 100%;
}

.access-select-option {
	display: flex;
	align-items: center;
	gap: 8px;
}

.access-select-option__icon {
	color: #606266;
}

.access-drawer__footer {
	display: flex;
	justify-content: flex-end;
	gap: 12px;
	width: 100%;
}

@media (max-width: 768px) {
	.access-tree-node {
		align-items: flex-start;
		flex-direction: column;
	}

	.access-tree-node__actions {
		flex-wrap: wrap;
		justify-content: flex-start;
	}
}
</style>

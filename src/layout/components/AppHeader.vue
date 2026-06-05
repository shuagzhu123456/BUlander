<script setup>
// 顶部栏组件：负责展示管理员头像资料，并通过下拉菜单承载退出登录操作
import { reactive, ref } from "vue";
import { ArrowDown } from "@element-plus/icons-vue";
import { ElMessage, ElMessageBox } from "element-plus";
import { useRouter } from "vue-router";
import BaseDrawer from "../../components/BaseDrawer.vue";
import { useUserStore } from "../../store/modules/user";

const router = useRouter();
const userStore = useUserStore();

// 默认头像：用于后端未返回头像时的界面兜底
const defaultAvatar = "https://cube.elemecdn.com/e/fd/0fc7d20532fdaf769a25683617711png.png";

// 修改密码抽屉：维护抽屉显隐与表单数据
const passwordDrawerVisible = ref(false);
const passwordFormRef = ref();
const passwordForm = reactive({
	oldPassword: "",
	newPassword: "",
	confirmPassword: "",
});

const passwordRules = {
	oldPassword: [{ required: true, message: "请输入旧密码", trigger: "blur" }],
	newPassword: [
		{ required: true, message: "请输入新密码", trigger: "blur" },
		{ min: 6, message: "新密码长度不能少于 6 位", trigger: "blur" },
	],
	confirmPassword: [
		{ required: true, message: "请输入确认密码", trigger: "blur" },
		{
			validator: (rule, value, callback) => {
				if (!value) {
					callback(new Error("请输入确认密码"));
					return;
				}

				if (value !== passwordForm.newPassword) {
					callback(new Error("两次输入的密码不一致"));
					return;
				}

				callback();
			},
			trigger: "blur",
		},
	],
};

function resetPasswordForm() {
	passwordForm.oldPassword = "";
	passwordForm.newPassword = "";
	passwordForm.confirmPassword = "";
	passwordFormRef.value?.clearValidate();
}

function openPasswordDrawer() {
	passwordDrawerVisible.value = true;
}

function closePasswordDrawer() {
	passwordDrawerVisible.value = false;
}

function cancelPasswordDrawer() {
	closePasswordDrawer();
	resetPasswordForm();
}

function handlePasswordDrawerClose(done) {
	resetPasswordForm();
	done();
}

async function submitPasswordForm() {
	if (!passwordFormRef.value) {
		return;
	}

	const isValid = await passwordFormRef.value.validate().catch(() => false);
	if (!isValid) {
		return;
	}

	ElMessage.success("修改密码表单校验通过，待接入提交接口");
	cancelPasswordDrawer();
}

// 下拉菜单命令：统一处理用户菜单点击行为
async function handleCommand(command) {
	if (command === "change-password") {
		openPasswordDrawer();
		return;
	}

	if (command !== "logout") {
		return;
	}

	try {
		await ElMessageBox.confirm("确认退出当前账号吗？", "退出提示", {
			type: "warning",
		});

		await userStore.logout();
		ElMessage.success("已退出登录");
		router.push("/login");
	} catch (error) {
		if (error !== "cancel" && error !== "close") {
			ElMessage.error("退出失败，请稍后重试");
		}
	}
}
</script>

<template>
	<header class="app-header">
		<!-- 左侧品牌区：展示后台标识 -->
		<div class="header-left">
			<span class="header-badge">Mall Admin</span>
		</div>

		<!-- 右侧操作区：展示管理员头像、资料和下拉菜单 -->
		<div class="header-right">
			<el-dropdown trigger="click" @command="handleCommand">
				<div class="user-entry">
					<el-avatar class="user-avatar" :size="40" :src="userStore.userInfo.avatar || defaultAvatar" />
					<div class="user-meta">
						<strong>{{ userStore.userInfo.name || "未登录用户" }}</strong>
						<span>{{ userStore.userInfo.deptName || "待分配角色" }}</span>
					</div>
					<el-icon class="user-arrow">
						<ArrowDown />
					</el-icon>
				</div>

				<template #dropdown>
					<el-dropdown-menu>
						<el-dropdown-item command="change-password">修改密码</el-dropdown-item>
						<el-dropdown-item command="logout">退出登录</el-dropdown-item>
					</el-dropdown-menu>
				</template>
			</el-dropdown>
		</div>
	</header>

	<BaseDrawer
		v-model="passwordDrawerVisible"
		title="修改密码"
		direction="rtl"
		size="680px"
		:destroy-on-close="true"
		:before-close="handlePasswordDrawerClose"
		custom-class="password-drawer">
		<div class="password-drawer__body">
			<el-form
				ref="passwordFormRef"
				:model="passwordForm"
				:rules="passwordRules"
				label-width="88px"
				class="password-form">
				<el-form-item label="旧密码" prop="oldPassword" required>
					<el-input v-model="passwordForm.oldPassword" type="password" show-password clearable />
				</el-form-item>

				<el-form-item label="新密码" prop="newPassword" required>
					<el-input v-model="passwordForm.newPassword" type="password" show-password clearable />
				</el-form-item>

				<el-form-item label="确认密码" prop="confirmPassword" required>
					<el-input v-model="passwordForm.confirmPassword" type="password" show-password clearable />
				</el-form-item>
			</el-form>
		</div>

		<template #footer>
			<div class="password-drawer__footer">
				<el-button type="primary" @click="submitPasswordForm">提交</el-button>
				<el-button @click="cancelPasswordDrawer">取消</el-button>
			</div>
		</template>
	</BaseDrawer>
</template>

<style scoped lang="scss">
.app-header {
	display: flex;
	align-items: center;
	justify-content: space-between;
	height: 72px;
	padding: 0 24px;
	background: rgba(255, 255, 255, 0.88);
	border-bottom: 1px solid rgba(15, 23, 42, 0.08);
	backdrop-filter: blur(18px);
}

.header-badge {
	display: inline-flex;
	align-items: center;
	padding: 8px 14px;
	font-size: 12px;
	font-weight: 700;
	color: #0f172a;
	letter-spacing: 0.12em;
	text-transform: uppercase;
	background: #dbeafe;
	border-radius: 999px;
}

.header-right {
	display: flex;
	align-items: center;
}

.user-entry {
	display: flex;
	align-items: center;
	gap: 12px;
	padding: 6px 10px;
	cursor: pointer;
	border-radius: 14px;
	transition: background-color 0.2s ease;
	outline: none;

	&:hover {
		background: rgba(15, 23, 42, 0.04);
	}
}

.user-avatar {
	flex-shrink: 0;
}

.user-meta {
	display: flex;
	flex-direction: column;
	align-items: flex-end;

	strong {
		color: var(--app-text-primary);
	}

	span {
		margin-top: 4px;
		font-size: 12px;
		color: var(--app-text-secondary);
	}
}

.user-arrow {
	color: var(--app-text-secondary);
}

.password-drawer__body {
	min-height: calc(100vh - 180px);
	padding-top: 12px;
}

.password-form {
	max-width: 100%;
	padding-right: 20px;
}

.password-drawer__footer {
	display: flex;
	justify-content: flex-start;
	gap: 12px;
	width: 100%;
}

@media (max-width: 960px) {
	.app-header {
		height: auto;
		gap: 12px;
		padding: 16px;
		flex-direction: column;
		align-items: flex-start;
	}

	.header-right {
		width: 100%;
		justify-content: flex-end;
	}

	.user-meta {
		align-items: flex-start;
	}

	.password-form {
		padding-right: 0;
	}
}
</style>

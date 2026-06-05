<script setup>
// 登录页面：负责账号密码登录、表单校验和登录结果处理
import { reactive, ref } from "vue";
import { ElMessage } from "element-plus";
import { useRoute, useRouter } from "vue-router";
import { useUserStore } from "../../store/modules/user";

const route = useRoute();
const router = useRouter();
const userStore = useUserStore();
const loading = ref(false);
const formRef = ref();

const loginForm = reactive({
	username: "admin",
	password: "admin",
});

const loginRules = {
	username: [{ required: true, message: "请输入账号", trigger: "blur" }],
	password: [{ required: true, message: "请输入密码", trigger: "blur" }],
};

async function handleLogin() {
	const valid = await formRef.value.validate().catch(() => false);

	if (!valid) {
		return;
	}

	loading.value = true;

	try {
		await userStore.login(loginForm);
		ElMessage.success("登录成功");
		const redirectPath = route.query.redirect || "/dashboard";
		router.push(redirectPath);
	} catch (error) {
		console.error("登录失败：", error);
	} finally {
		loading.value = false;
	}
}
</script>

<template>
	<!-- 页面主体：左侧说明区，右侧登录表单 -->
	<div class="login-page">
		<!-- 页面说明区：展示系统标题和登录页简介 -->
		<div class="login-intro">
			<p>Enterprise Console</p>
			<h1>Vue 3 商城管理后台</h1>
			<span>已接入路由守卫、登录态管理、Element Plus 和权限示例。</span>
		</div>

		<!-- 登录表单区：承载账号密码输入和提交按钮 -->
		<div class="login-card app-card">
			<!-- 表单标题区：提示默认账号密码 -->
			<div class="card-head">
				<h2>账号登录</h2>
				<span>默认账号 admin / admin</span>
			</div>

			<!-- 登录表单：提交后调用后端登录接口 -->
			<el-form ref="formRef" :model="loginForm" :rules="loginRules" label-position="top" @keyup.enter="handleLogin">
				<el-form-item label="账号" prop="username">
					<el-input v-model="loginForm.username" placeholder="请输入登录账号" />
				</el-form-item>
				<el-form-item label="密码" prop="password">
					<el-input v-model="loginForm.password" type="password" show-password placeholder="请输入登录密码" />
				</el-form-item>
				<el-button class="submit-button" type="primary" :loading="loading" @click="handleLogin"> 进入后台 </el-button>
			</el-form>
		</div>
	</div>
</template>

<style scoped lang="scss">
.login-page {
	display: grid;
	grid-template-columns: 1.2fr 0.9fr;
	gap: 28px;
	align-items: center;
	min-height: 100vh;
	padding: 32px;
}

.login-intro {
	padding: 48px;

	p {
		margin: 0;
		font-size: 13px;
		font-weight: 700;
		color: var(--app-primary);
		letter-spacing: 0.2em;
		text-transform: uppercase;
	}

	h1 {
		max-width: 520px;
		margin: 18px 0 14px;
		font-size: 54px;
		line-height: 1.08;
	}

	span {
		display: block;
		max-width: 520px;
		font-size: 18px;
		line-height: 1.8;
		color: var(--app-text-secondary);
	}
}

.login-card {
	padding: 32px;
}

.card-head {
	margin-bottom: 20px;

	h2 {
		margin: 0 0 8px;
		font-size: 28px;
	}

	span {
		color: var(--app-text-secondary);
	}
}

.submit-button {
	width: 100%;
	margin-top: 12px;
}

@media (max-width: 960px) {
	.login-page {
		grid-template-columns: 1fr;
		padding: 20px;
	}

	.login-intro,
	.login-card {
		padding: 24px;
	}

	.login-intro h1 {
		font-size: 38px;
	}
}
</style>

<script setup>
// 控制台页面：负责加载首页统计数据并渲染核心经营概览卡片
import { onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import { User, ShoppingCart, Document, ChatDotRound, Picture, Bell, Setting, Ticket } from "@element-plus/icons-vue";
import { ElMessage } from "element-plus";
import { getStatistics1Api } from "../../api/modules/auth";

const router = useRouter();
const loading = ref(false);
// 快捷入口数据：固定保留首页 8 个业务入口布局，并配置对应页面路径
const quickEntries = [
	{ title: "用户", icon: User, iconClass: "is-blue", path: "/user" },
	{ title: "商品", icon: ShoppingCart, iconClass: "is-purple", path: "/goods" },
	{ title: "订单", icon: Document, iconClass: "is-pink", path: "/order" },
	{ title: "评价", icon: ChatDotRound, iconClass: "is-cyan", path: "/comment" },
	{ title: "图库", icon: Picture, iconClass: "is-rose", path: "/image" },
	{ title: "公告", icon: Bell, iconClass: "is-green", path: "/notice" },
	{ title: "配置", icon: Setting, iconClass: "is-gray", path: "/setting" },
	{ title: "优惠券", icon: Ticket, iconClass: "is-orange", path: "/coupon" },
];

// 统计卡片数据：用于承接后端首页概览指标
const summaryCards = ref([
	{
		title: "支付订单",
		value: 0,
		tag: "",
		tagTone: "primary",
		label: "总支付订单",
		total: 0,
	},
	{
		title: "订单量",
		value: 0,
		tag: "",
		tagTone: "success",
		label: "总订单量",
		total: 0,
	},
	{
		title: "销售额",
		value: 0,
		tag: "",
		tagTone: "warning",
		label: "总销售额",
		total: 0,
	},
	{
		title: "新增用户",
		value: 0,
		tag: "",
		tagTone: "danger",
		label: "总新增用户",
		total: 0,
	},
]);

// 统计数据拉取：接收后端 panels 并更新首页卡片展示
async function fetchStatistics() {
	loading.value = true;

	try {
		const panels = await getStatistics1Api();
		if (Array.isArray(panels) && panels.length) {
			summaryCards.value = panels;
		}
	} catch (error) {
		ElMessage.error(error?.message || "统计数据加载失败");
	} finally {
		loading.value = false;
	}
}

onMounted(() => {
	fetchStatistics();
});

// 快捷入口跳转：点击常用模块卡片进入对应业务页面
function handleQuickEntry(entry) {
	if (!entry?.path) {
		ElMessage.warning("该快捷入口暂未配置页面路径");
		return;
	}

	router.push(entry.path);
}
</script>

<template>
	<section class="dashboard-page" v-loading="loading">
		<!-- 统计卡片区：对照后台首页展示核心指标概览 -->
		<el-row :gutter="20">
			<el-col v-for="card in summaryCards" :key="card.title" :xs="24" :sm="12" :lg="6">
				<el-card shadow="never" class="summary-card">
					<!-- 卡片头部：展示指标名称和统计周期 -->
					<div class="summary-card__head">
						<h3>{{ card.title }}</h3>
						<el-tag effect="plain" round :type="card.tagTone">{{ card.tag }}</el-tag>
					</div>

					<!-- 卡片主体：展示当前主数值 -->
					<div class="summary-card__body">
						<strong>{{ card.value }}</strong>
					</div>

					<!-- 卡片底部：展示辅助说明和汇总值 -->
					<div class="summary-card__foot">
						<span>{{ card.label }}</span>
						<em>{{ card.total }}</em>
					</div>
				</el-card>
			</el-col>
		</el-row>

		<!-- 快捷入口区：展示后台常用业务模块导航 -->
		<el-row :gutter="20" class="quick-entry-row">
			<el-col v-for="entry in quickEntries" :key="entry.title" :xs="12" :sm="8" :md="6" :lg="3">
				<el-card shadow="never" class="quick-entry-card" @click="handleQuickEntry(entry)">
					<!-- 入口内容：展示图标和模块名称 -->
					<div class="quick-entry-card__inner">
						<div class="quick-entry-card__icon" :class="entry.iconClass">
							<el-icon :size="20">
								<component :is="entry.icon" />
							</el-icon>
						</div>
						<span>{{ entry.title }}</span>
					</div>
				</el-card>
			</el-col>
		</el-row>
	</section>
</template>

<style scoped lang="scss">
.dashboard-page {
	width: 100%;
}

.quick-entry-row {
	margin-top: 20px;
}

.summary-card {
	border: 1px solid #ebeef5;
	border-radius: 6px;
	box-shadow: none;

	:deep(.el-card__body) {
		padding: 0;
	}
}

.summary-card__head {
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: 16px 18px;
	border-bottom: 1px solid #ebeef5;

	h3 {
		margin: 0;
		font-size: 14px;
		font-weight: 500;
		color: #303133;
	}

	:deep(.el-tag) {
		min-width: 34px;
		height: 26px;
		padding: 0 10px;
		font-size: 12px;
		line-height: 24px;
		border-radius: 4px;
	}
}

.summary-card__body {
	padding: 18px;

	strong {
		display: block;
		padding: 0 0 18px;
		font-size: 38px;
		font-weight: 600;
		line-height: 1.1;
		color: #606266;
		border-bottom: 1px solid #ebeef5;
	}
}

.summary-card__foot {
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: 8px 18px 18px;
	font-size: 14px;
	color: #606266;

	em {
		font-style: normal;
	}
}

.quick-entry-card {
	border: 1px solid #ebeef5;
	border-radius: 6px;
	box-shadow: none;
	cursor: pointer;
	transition:
		border-color 0.2s ease,
		transform 0.2s ease,
		box-shadow 0.2s ease;

	:deep(.el-card__body) {
		padding: 0;
	}

	&:hover {
		border-color: #dbe5f1;
		box-shadow: 0 8px 18px rgba(15, 23, 42, 0.06);
		transform: translateY(-2px);
	}
}

.quick-entry-card__inner {
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	height: 84px;
	gap: 10px;

	span {
		font-size: 15px;
		color: #303133;
	}
}

.quick-entry-card__icon {
	display: inline-flex;
	align-items: center;
	justify-content: center;
	line-height: 1;

	&.is-blue {
		color: #409eff;
	}

	&.is-purple {
		color: #7c3aed;
	}

	&.is-pink {
		color: #d946ef;
	}

	&.is-cyan {
		color: #14b8a6;
	}

	&.is-rose {
		color: #fb7185;
	}

	&.is-green {
		color: #10b981;
	}

	&.is-gray {
		color: #4b5563;
	}

	&.is-orange {
		color: #f59e0b;
	}
}

@media (max-width: 1200px) {
	.dashboard-page :deep(.el-col) {
		margin-bottom: 20px;
	}
}

@media (min-width: 1201px) {
	.dashboard-page :deep(.el-col:last-child) .summary-card,
	.dashboard-page :deep(.el-col:not(:last-child)) .summary-card {
		height: 100%;
	}
}
</style>

<script setup>
// 控制台页面：负责加载首页统计、订单图表与快捷入口数据并渲染后台概览
import { nextTick, onBeforeUnmount, onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import { User, ShoppingCart, Document, ChatDotRound, Picture, Bell, Setting, Ticket } from "@element-plus/icons-vue";
import { ElMessage } from "element-plus";
import * as echarts from "echarts";
import { getStatistics1Api, getechartapi, getProductTradingTips } from "../../api/modules/auth";

const router = useRouter();
const loading = ref(false);
const chartRef = ref(null);
const activeTrendKey = ref("week");
const trendChartData = ref({
	xAxis: [],
	series: [],
});
let orderChartInstance = null;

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

// 订单统计维度：用于切换柱状图时间范围
const trendTabs = [
	{ label: "近1个月", value: "month" },
	{ label: "近1周", value: "week" },
	{ label: "近24小时", value: "hour" },
];

// 店铺商品提示：展示商品审核、上架和库存预警信息
const shopTips = ref([
	{ value: 17, label: "审核中" },
	{ value: 17, label: "销售中" },
	{ value: 1, label: "已下架" },
	{ value: 0, label: "库存预警" },
]);

// 交易提示：展示订单待处理状态统计
const tradeTips = ref([
	{ value: 171, label: "待付款" },
	{ value: 16, label: "待发货" },
	{ value: 1, label: "已发货" },
	{ value: 17, label: "退款中" },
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

// 图表数据拉取：根据统计维度获取订单趋势图数据
async function fetchTrendChartData(trendType = activeTrendKey.value) {
	try {
		const data = await getechartapi({
			type: trendType,
		});

		trendChartData.value = {
			xAxis: Array.isArray(data?.x) ? data.x : [],
			series: Array.isArray(data?.y) ? data.y : [],
		};

		updateOrderChart();
	} catch (error) {
		ElMessage.error(error?.message || "图表数据加载失败");
	}
}

// 提示数据拉取：加载店铺商品提示与交易提示统计
async function fetchProductTradingTips() {
	try {
		const data = await getProductTradingTips();

		shopTips.value = Array.isArray(data?.goods) ? data.goods : [];
		tradeTips.value = Array.isArray(data?.order) ? data.order : [];
	} catch (error) {
		ElMessage.error(error?.message || "提示数据加载失败");
	}
}

onMounted(() => {
	fetchStatistics();
	fetchProductTradingTips();
	nextTick(async () => {
		initOrderChart();
		await fetchTrendChartData(activeTrendKey.value);
		window.addEventListener("resize", handleChartResize);
	});
});

onBeforeUnmount(() => {
	window.removeEventListener("resize", handleChartResize);
	if (orderChartInstance) {
		orderChartInstance.dispose();
		orderChartInstance = null;
	}
});

// 快捷入口跳转：点击常用模块卡片进入对应业务页面
function handleQuickEntry(entry) {
	if (!entry?.path) {
		ElMessage.warning("该快捷入口暂未配置页面路径");
		return;
	}

	router.push(entry.path);
}

// 图表初始化：创建订单统计柱状图实例
function initOrderChart() {
	if (!chartRef.value) {
		return;
	}

	orderChartInstance = echarts.init(chartRef.value);
	updateOrderChart();
}

// 图表更新：根据当前接口数据重绘订单统计柱状图
function updateOrderChart() {
	if (!orderChartInstance) {
		return;
	}

	orderChartInstance.setOption({
		grid: {
			top: 24,
			left: 48,
			right: 22,
			bottom: 30,
		},
		tooltip: {
			trigger: "axis",
			axisPointer: {
				type: "shadow",
			},
		},
		xAxis: {
			type: "category",
			data: trendChartData.value.xAxis,
			axisLine: {
				lineStyle: {
					color: "#dcdfe6",
				},
			},
			axisTick: {
				alignWithLabel: true,
			},
			axisLabel: {
				color: "#909399",
			},
		},
		yAxis: {
			type: "value",
			splitLine: {
				lineStyle: {
					color: "#ebeef5",
				},
			},
			axisLabel: {
				color: "#909399",
			},
		},
		series: [
			{
				type: "bar",
				data: trendChartData.value.series,
				barWidth: 28,
				itemStyle: {
					color: "#5470c6",
					borderRadius: [4, 4, 0, 0],
				},
			},
		],
	});
}

// 统计维度切换：点击时间按钮后切换图表展示范围
async function handleTrendChange(trendKey) {
	if (activeTrendKey.value === trendKey) {
		return;
	}

	activeTrendKey.value = trendKey;
	await fetchTrendChartData(trendKey);
}

function handleChartResize() {
	orderChartInstance?.resize();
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

	<!-- 数据看板区：左侧订单统计，右侧店铺与交易提示 -->
	<el-row :gutter="20" class="insight-row">
		<el-col :xs="24" :lg="12">
			<el-card shadow="never" class="insight-card order-chart-card">
				<!-- 订单统计头部：切换图表时间范围 -->
				<div class="insight-card__head">
					<h3>订单统计</h3>
					<div class="trend-actions">
						<el-button
							v-for="tab in trendTabs"
							:key="tab.value"
							size="small"
							:type="activeTrendKey === tab.value ? 'primary' : 'default'"
							plain
							@click="handleTrendChange(tab.value)">
							{{ tab.label }}
						</el-button>
					</div>
				</div>

				<!-- 订单统计图表：使用柱状图展示时间范围内订单走势 -->
				<div ref="chartRef" class="order-chart"></div>
			</el-card>
		</el-col>

		<el-col :xs="24" :lg="12">
			<div class="insight-stack">
				<el-card shadow="never" class="insight-card tip-card">
					<!-- 店铺提示头部：展示店铺及商品提醒标签 -->
					<div class="insight-card__head">
						<h3>店铺及商品提示</h3>
						<el-tag type="danger" effect="plain">店铺及商品提示</el-tag>
					</div>

					<!-- 店铺提示内容：展示审核、上架及库存统计 -->
					<el-row :gutter="18">
						<el-col v-for="item in shopTips" :key="item.label" :span="6">
							<div class="tip-item">
								<strong>{{ item.value }}</strong>
								<span>{{ item.label }}</span>
							</div>
						</el-col>
					</el-row>
				</el-card>

				<el-card shadow="never" class="insight-card tip-card">
					<!-- 交易提示头部：展示待处理交易提醒标签 -->
					<div class="insight-card__head">
						<h3>交易提示</h3>
						<el-tag type="danger" effect="plain">需要立即处理的交易订单</el-tag>
					</div>

					<!-- 交易提示内容：展示交易环节待办状态统计 -->
					<el-row :gutter="18">
						<el-col v-for="item in tradeTips" :key="item.label" :span="6">
							<div class="tip-item">
								<strong>{{ item.value }}</strong>
								<span>{{ item.label }}</span>
							</div>
						</el-col>
					</el-row>
				</el-card>
			</div>
		</el-col>
	</el-row>
</template>

<style scoped lang="scss">
.dashboard-page {
	width: 100%;
}

.insight-row {
	margin-top: 20px;
}

.insight-stack {
	display: flex;
	flex-direction: column;
	gap: 12px;
	height: 100%;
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

.insight-card {
	border: 1px solid #ebeef5;
	border-radius: 6px;
	box-shadow: none;

	:deep(.el-card__body) {
		padding: 0;
	}
}

.insight-card__head {
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: 16px 18px;
	border-bottom: 1px solid #ebeef5;

	h3 {
		margin: 0;
		font-size: 16px;
		font-weight: 500;
		color: #303133;
	}
}

.trend-actions {
	display: flex;
	gap: 10px;

	:deep(.el-button) {
		min-width: 84px;
		margin-left: 0;
	}
}

.order-chart-card {
	height: 100%;
}

.order-chart {
	height: 340px;
	padding: 18px 12px 12px;
}

.tip-card {
	:deep(.el-card__body) {
		padding: 18px;
	}

	:deep(.el-tag) {
		color: #f56c6c;
		border-color: #fbc4c4;
	}
}

.tip-item {
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	height: 92px;
	background: #f7f8fa;
	border-radius: 4px;

	strong {
		font-size: 22px;
		font-weight: 500;
		line-height: 1;
		color: #303133;
	}

	span {
		margin-top: 14px;
		font-size: 14px;
		color: #606266;
	}
}

@media (max-width: 1200px) {
	.dashboard-page :deep(.el-col) {
		margin-bottom: 20px;
	}

	.insight-row :deep(.el-col) {
		margin-bottom: 20px;
	}
}

@media (max-width: 768px) {
	.insight-card__head {
		gap: 12px;
		flex-direction: column;
		align-items: flex-start;
	}

	.trend-actions {
		flex-wrap: wrap;
	}

	.tip-item {
		margin-bottom: 12px;
	}
}

@media (min-width: 1201px) {
	.dashboard-page :deep(.el-col:last-child) .summary-card,
	.dashboard-page :deep(.el-col:not(:last-child)) .summary-card {
		height: 100%;
	}
}
</style>

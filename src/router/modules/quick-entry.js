// 快捷入口路由：负责固定注册首页 8 个业务模块页面
export default [
	{
		path: "/user",
		name: "User",
		component: () => import("../../views/user/index.vue"),
		meta: {
			title: "用户",
		},
	},
	{
		path: "/goods",
		name: "Goods",
		component: () => import("../../views/goods/index.vue"),
		meta: {
			title: "商品",
		},
	},
	{
		path: "/order",
		name: "Order",
		component: () => import("../../views/order/index.vue"),
		meta: {
			title: "订单",
		},
	},
	{
		path: "/comment",
		name: "Comment",
		component: () => import("../../views/comment/index.vue"),
		meta: {
			title: "评价",
		},
	},
	{
		path: "/image",
		name: "Image",
		component: () => import("../../views/image/index.vue"),
		meta: {
			title: "图库",
		},
	},
	{
		path: "/notice",
		name: "Notice",
		component: () => import("../../views/notice/index.vue"),
		meta: {
			title: "公告",
		},
	},
	{
		path: "/setting",
		name: "Setting",
		component: () => import("../../views/setting/index.vue"),
		meta: {
			title: "配置",
		},
	},
	{
		path: "/coupon",
		name: "Coupon",
		component: () => import("../../views/coupon/index.vue"),
		meta: {
			title: "优惠券",
		},
	},
];

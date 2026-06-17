// 多规格工具函数：负责规格项工厂、组合运算和数值清洗等纯逻辑

// 规格设置默认值：为右侧规格设置表格提供空白行结构
export function createEmptyMultiSpecSetting() {
	return {
		sellPrice: "",
		marketPrice: "",
		costPrice: "",
		stock: "",
		volume: "",
		weight: "",
		code: "",
	};
}

// 规格值清洗：限制输入为数字，可按字段控制是否允许小数
export function sanitizeNumericInput(value, allowDecimal = true) {
	const source = String(value ?? "");
	const cleaned = source.replace(allowDecimal ? /[^\d.]/g : /\D/g, "");

	if (!allowDecimal) {
		return cleaned;
	}

	const [integer = "", ...decimalParts] = cleaned.split(".");
	const decimal = decimalParts.join("");
	return decimalParts.length ? `${integer}.${decimal}` : integer;
}

// 规格表头清洗：仅保留已填写规格名称的有效表头
export function normalizeMultiSpecHeaders(options = []) {
	return options
		.map((item) => ({
			...item,
			name: String(item.name || "").trim(),
		}))
		.filter((item) => item.name);
}

// 规格有效项清洗：仅保留同时具备名称和规格值的有效规格项
export function normalizeActiveMultiSpecOptions(options = []) {
	return normalizeMultiSpecHeaders(options)
		.map((item) => ({
			...item,
			values: (Array.isArray(item.values) ? item.values : []).map((value) => String(value || "").trim()).filter(Boolean),
		}))
		.filter((item) => item.values.length);
}

// 规格组合键：按规格项顺序和规格值生成稳定行 key
export function buildMultiSpecRowKey(items = []) {
	return items.map((item) => `${item.optionId}:${item.value}`).join("|");
}

// 笛卡尔组合：根据多规格有效项生成右侧 SKU 组合行
export function buildMultiSpecRows(options = []) {
	const activeOptions = normalizeActiveMultiSpecOptions(options);
	if (!activeOptions.length) {
		return [];
	}

	const rows = activeOptions.reduce(
		(previous, option) =>
			previous.flatMap((row) =>
				option.values.map((value) => ({
					items: [...row.items, { optionId: option.id, name: option.name, value }],
				})),
			),
		[{ items: [] }],
	);

	return rows.map((row) => ({
		key: buildMultiSpecRowKey(row.items),
		specs: row.items,
	}));
}

// 后端多规格项转换：把接口返回的规格卡片结构转成当前页面可编辑的规格选项结构
export function normalizeBackendMultiSpecOptions(cards = []) {
	return (Array.isArray(cards) ? cards : []).map((card, index) => ({
		id: card?.id ?? `backend-spec-${index + 1}`,
		name: String(card?.name || "").trim(),
		values: (Array.isArray(card?.goods_skus_card_value) ? card.goods_skus_card_value : [])
			.map((item) => String(item?.value || item?.name || item?.text || "").trim())
			.filter(Boolean),
	}));
}

// 后端单规格转换：兼容 sku_value 的价格、重量、体积字段回显
export function normalizeSingleSpecFormValue(skuValue = {}) {
	return {
		marketPrice: skuValue?.oprice ?? "",
		sellPrice: skuValue?.pprice ?? "",
		costPrice: skuValue?.cprice ?? "",
		weight: skuValue?.weight ?? "",
		volume: skuValue?.volume ?? "",
	};
}

// 后端多规格设置转换：把 goods_skus 转成右侧设置表格需要的 settingMap
export function normalizeBackendMultiSpecSettingMap(goodsSkus = []) {
	const settingMap = {};

	(Array.isArray(goodsSkus) ? goodsSkus : []).forEach((sku) => {
		const specs = Array.isArray(sku?.skus)
			? sku.skus
			: Array.isArray(sku?.goods_sku_values)
				? sku.goods_sku_values
				: [];

		const keyItems = specs
			.map((item) => {
				const optionId = item?.goods_skus_card_id ?? item?.optionId ?? item?.id;
				const value = String(item?.value || item?.name || "").trim();

				if (optionId === undefined || optionId === null || !value) {
					return null;
				}

				return {
					optionId,
					value,
				};
			})
			.filter(Boolean);

		if (!keyItems.length) {
			return;
		}

		settingMap[buildMultiSpecRowKey(keyItems)] = {
			sellPrice: sku?.pprice ?? "",
			marketPrice: sku?.oprice ?? "",
			costPrice: sku?.cprice ?? "",
			stock: sku?.stock ?? "",
			volume: sku?.volume ?? "",
			weight: sku?.weight ?? "",
			code: sku?.code ?? "",
		};
	});

	return settingMap;
}

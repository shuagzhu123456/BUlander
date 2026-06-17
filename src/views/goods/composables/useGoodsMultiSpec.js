// 多规格组合式函数：负责管理多规格抽屉的状态、联动和交互方法
import { computed, reactive, ref, watch } from "vue";
import { ElMessage } from "element-plus";
import {
	buildMultiSpecRows,
	createEmptyMultiSpecSetting,
	normalizeBackendMultiSpecOptions,
	normalizeBackendMultiSpecSettingMap,
	normalizeActiveMultiSpecOptions,
	normalizeMultiSpecHeaders,
	normalizeSingleSpecFormValue,
	sanitizeNumericInput,
} from "../utils/multiSpec";

export function useGoodsMultiSpec() {
	const goodsSkuFormRef = ref();
	const goodsSkuForm = reactive({
		specType: "single",
		marketPrice: "",
		sellPrice: "",
		costPrice: "",
		weight: "",
		volume: "",
	});
	const multiSpecOptions = ref([]);
	const multiSpecInputState = reactive({});
	const multiSpecSettingMap = reactive({});
	const fieldColumns = [
		{ field: "sellPrice", label: "销售价", placeholder: "销售价" },
		{ field: "marketPrice", label: "市场价", placeholder: "市场价" },
		{ field: "costPrice", label: "成本价", placeholder: "成本价" },
		{ field: "stock", label: "库存", placeholder: "库存", allowDecimal: false },
		{ field: "volume", label: "体积", placeholder: "体积" },
		{ field: "weight", label: "重量", placeholder: "重量" },
		{ field: "code", label: "编码", placeholder: "编码", minWidth: 140, allowDecimal: false },
	];

	let optionSeed = 0;

	// 多规格表头：仅展示已填写名称的规格项
	const multiSpecTableHeaders = computed(() => normalizeMultiSpecHeaders(multiSpecOptions.value));

	// 多规格有效项：用于生成笛卡尔组合结果
	const activeMultiSpecOptions = computed(() => normalizeActiveMultiSpecOptions(multiSpecOptions.value));

	// 多规格组合行：根据规格项和值自动生成 SKU 组合表格行
	const multiSpecRows = computed(() => buildMultiSpecRows(activeMultiSpecOptions.value));

	// 规格项工厂：统一创建空白规格项和动态输入态
	function createEmptyMultiSpecOption(optionData = {}) {
		const customId = optionData?.id;
		const id = customId ?? `multi-spec-${++optionSeed}`;
		multiSpecInputState[id] = {
			visible: false,
			value: "",
		};

		return {
			id,
			name: optionData?.name || "",
			values: Array.isArray(optionData?.values) ? optionData.values : [],
		};
	}

	// 规格设置获取：确保右侧表格行始终有稳定编辑对象
	function getMultiSpecSetting(rowKey) {
		if (!multiSpecSettingMap[rowKey]) {
			multiSpecSettingMap[rowKey] = createEmptyMultiSpecSetting();
		}

		return multiSpecSettingMap[rowKey];
	}

	// 规格表单重置：关闭抽屉时统一恢复规格配置状态
	function resetGoodsSkuForm() {
		goodsSkuForm.specType = "single";
		goodsSkuForm.marketPrice = "";
		goodsSkuForm.sellPrice = "";
		goodsSkuForm.costPrice = "";
		goodsSkuForm.weight = "";
		goodsSkuForm.volume = "";
		multiSpecOptions.value = [];
		Object.keys(multiSpecInputState).forEach((key) => {
			delete multiSpecInputState[key];
		});
		Object.keys(multiSpecSettingMap).forEach((key) => {
			delete multiSpecSettingMap[key];
		});
		goodsSkuFormRef.value?.clearValidate?.();
	}

	// 规格输入态同步：根据当前规格选项重建动态输入框状态，避免回显后缺失输入态对象
	function syncMultiSpecInputState() {
		const activeIds = multiSpecOptions.value.map((item) => item.id);

		activeIds.forEach((optionId) => {
			if (!multiSpecInputState[optionId]) {
				multiSpecInputState[optionId] = {
					visible: false,
					value: "",
				};
			}
		});

		Object.keys(multiSpecInputState).forEach((key) => {
			if (!activeIds.includes(key)) {
				delete multiSpecInputState[key];
			}
		});
	}

	// 规格数据回显：根据商品详情自动回填单规格或多规格配置
	function initializeGoodsSkuForm(goodsData = {}) {
		resetGoodsSkuForm();

		const skuType = Number(goodsData?.sku_type || 0);
		const cards = normalizeBackendMultiSpecOptions(goodsData?.goods_skus_card);
		const hasMultiSpec = skuType === 1 || cards.some((item) => item.values.length);

		if (!hasMultiSpec) {
			const singleSpecValue = normalizeSingleSpecFormValue(goodsData?.sku_value);
			goodsSkuForm.specType = "single";
			goodsSkuForm.marketPrice = String(singleSpecValue.marketPrice ?? "");
			goodsSkuForm.sellPrice = String(singleSpecValue.sellPrice ?? "");
			goodsSkuForm.costPrice = String(singleSpecValue.costPrice ?? "");
			goodsSkuForm.weight = String(singleSpecValue.weight ?? "");
			goodsSkuForm.volume = String(singleSpecValue.volume ?? "");
			return;
		}

		goodsSkuForm.specType = "multiple";
		multiSpecOptions.value = cards;
		syncMultiSpecInputState();

		const backendSettingMap = normalizeBackendMultiSpecSettingMap(goodsData?.goods_skus);
		Object.keys(backendSettingMap).forEach((key) => {
			multiSpecSettingMap[key] = {
				...createEmptyMultiSpecSetting(),
				...backendSettingMap[key],
			};
		});
	}

	// 选择规格入口：当前保留占位提示，后续可接远程规格源
	function handleSelectPresetSpec(option) {
		ElMessage.info(`${option.name || "当前规格"}的选择规格功能待补充`);
	}

	// 添加规格项：在规格选项区追加一个空白规格卡片
	function handleAddMultiSpecOption(optionData) {
		multiSpecOptions.value = [...multiSpecOptions.value, createEmptyMultiSpecOption(optionData)];
	}

	// 规格项上移：调整规格项顺序并同步影响组合顺序
	function handleMoveMultiSpecOptionUp(index) {
		if (index <= 0) {
			return;
		}

		const nextOptions = [...multiSpecOptions.value];
		[nextOptions[index - 1], nextOptions[index]] = [nextOptions[index], nextOptions[index - 1]];
		multiSpecOptions.value = nextOptions;
	}

	// 规格项下移：调整规格项顺序并同步影响组合顺序
	function handleMoveMultiSpecOptionDown(index) {
		if (index >= multiSpecOptions.value.length - 1) {
			return;
		}

		const nextOptions = [...multiSpecOptions.value];
		[nextOptions[index], nextOptions[index + 1]] = [nextOptions[index + 1], nextOptions[index]];
		multiSpecOptions.value = nextOptions;
	}

	// 删除规格项：移除当前规格卡片并清理输入态
	function handleDeleteMultiSpecOption(index) {
		const option = multiSpecOptions.value[index];
		if (!option) {
			return;
		}

		const nextOptions = [...multiSpecOptions.value];
		nextOptions.splice(index, 1);
		multiSpecOptions.value = nextOptions;
		delete multiSpecInputState[option.id];
	}

	// 规格值输入展开：显示指定规格项的动态输入框
	function showMultiSpecValueInput(optionId) {
		if (!multiSpecInputState[optionId]) {
			multiSpecInputState[optionId] = {
				visible: false,
				value: "",
			};
		}

		multiSpecInputState[optionId].visible = true;
	}

	// 规格值确认：把输入框内容转成规格值标签
	function handleConfirmMultiSpecValue(option) {
		const inputState = multiSpecInputState[option.id];
		if (!inputState) {
			return;
		}

		const value = String(inputState.value || "").trim();
		if (value && !option.values.includes(value)) {
			option.values = [...option.values, value];
		}

		inputState.visible = false;
		inputState.value = "";
	}

	// 规格值移除：删除指定规格项中的单个标签值
	function handleRemoveMultiSpecValue(option, value) {
		option.values = option.values.filter((item) => item !== value);
	}

	// 规格设置输入：同步右侧输入框内容并做数字清洗
	function handleMultiSpecSettingInput(rowKey, field, value, allowDecimal = true) {
		const target = getMultiSpecSetting(rowKey);
		target[field] = sanitizeNumericInput(value, allowDecimal);
	}

	// 多规格模式初始化：首次切换到多规格时自动补一张空规格卡片
	watch(
		() => goodsSkuForm.specType,
		(value) => {
			if (value === "multiple" && !multiSpecOptions.value.length) {
				handleAddMultiSpecOption();
			}
		},
	);

	// 规格设置同步：组合变化后尽量保留已填写的规格设置数据
	watch(
		multiSpecRows,
		(rows) => {
			const validKeys = rows.map((row) => row.key);
			rows.forEach((row) => {
				if (!multiSpecSettingMap[row.key]) {
					multiSpecSettingMap[row.key] = createEmptyMultiSpecSetting();
				}
			});

			Object.keys(multiSpecSettingMap).forEach((key) => {
				if (!validKeys.includes(key)) {
					delete multiSpecSettingMap[key];
				}
			});
		},
		{ immediate: true },
	);

	return {
		goodsSkuFormRef,
		goodsSkuForm,
		multiSpecOptions,
		multiSpecInputState,
		multiSpecSettingMap,
		multiSpecTableHeaders,
		multiSpecRows,
		multiSpecFieldColumns: fieldColumns,
		getMultiSpecSetting,
		initializeGoodsSkuForm,
		resetGoodsSkuForm,
		handleSelectPresetSpec,
		handleAddMultiSpecOption,
		handleMoveMultiSpecOptionUp,
		handleMoveMultiSpecOptionDown,
		handleDeleteMultiSpecOption,
		showMultiSpecValueInput,
		handleConfirmMultiSpecValue,
		handleRemoveMultiSpecValue,
		handleMultiSpecSettingInput,
	};
}

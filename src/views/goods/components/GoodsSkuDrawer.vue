<script setup>
// 商品规格抽屉：负责承载单规格表单、多规格配置与规格项新增接口接入
import { computed, ref, watch } from "vue";
import { ElMessage } from "element-plus";
import BaseDrawer from "../../../components/BaseDrawer.vue";
import Specificationxx from "../../../components/Specificationxx.vue";
import Specificationss from "../../../components/Specificationss.vue";
import {
	addGoodsSpecificationApi,
	addGoodsSpecificationValueApi,
	deleteGoodsSpecificationApi,
	deleteGoodsSpecificationValueApi,
	modifyGoodsSpecificationApi,
} from "../../../api/modules/auth";
import { useGoodsMultiSpec } from "../composables/useGoodsMultiSpec";

const props = defineProps({
	modelValue: {
		type: Boolean,
		default: false,
	},
	goodsData: {
		type: Object,
		default: () => null,
	},
});

const emit = defineEmits(["update:modelValue"]);

const addSpecSubmitting = ref(false);
const addingSpecValueIds = ref([]);
const updatingSpecIds = ref([]);
const deletingSpecIds = ref([]);
const deletingSpecValueIds = ref([]);

const {
	goodsSkuFormRef,
	goodsSkuForm,
	multiSpecOptions,
	multiSpecInputState,
	multiSpecSettingMap,
	multiSpecTableHeaders,
	multiSpecRows,
	multiSpecFieldColumns,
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
} = useGoodsMultiSpec();

// 抽屉显隐代理：优先支持 v-model 双向绑定
const drawerVisible = computed({
	get() {
		return props.modelValue;
	},
	set(value) {
		emit("update:modelValue", value);
	},
});

// 抽屉关闭前：先重置规格表单，再继续关闭流程
function handleBeforeClose(done) {
	resetGoodsSkuForm();
	done();
}

// 抽屉取消：手动关闭并统一清空规格状态
function handleCancel() {
	drawerVisible.value = false;
	resetGoodsSkuForm();
}

// 规格名称修改：输入框失焦后调用修改接口，并同步当前商品源数据
async function handleUpdateGoodsSpecification(option, index) {
	const specId = Number(option?.id || 0);
	const goodsId = Number(props.goodsData?.id || 0);
	const specName = String(option?.name || "").trim();

	if (!specId || !goodsId || !specName) {
		return;
	}

	if (updatingSpecIds.value.includes(specId)) {
		return;
	}

	updatingSpecIds.value = [...updatingSpecIds.value, specId];

	try {
		await modifyGoodsSpecificationApi(specId, {
			goods_id: goodsId,
			name: specName,
			order: 50,
			type: 0,
		});

		if (Array.isArray(props.goodsData?.goods_skus_card)) {
			const target = props.goodsData.goods_skus_card.find((item) => Number(item?.id) === specId);
			if (target) {
				target.name = specName;
			}
		}

		if (Array.isArray(multiSpecOptions.value) && multiSpecOptions.value[index]) {
			multiSpecOptions.value[index].name = specName;
		}

		ElMessage.success("规格名称修改成功");
	} catch (error) {
		ElMessage.error(error?.message || "规格名称修改失败");
	} finally {
		updatingSpecIds.value = updatingSpecIds.value.filter((id) => id !== specId);
	}
}

// 规格删除：优先调用删除接口，成功后同步移除本地列表和当前商品源数据
async function handleDeleteGoodsSpecification(index) {
	const option = multiSpecOptions.value[index];
	if (!option) {
		return;
	}

	const specId = Number(option?.id || 0);
	const isPersistedSpec = Number.isFinite(specId) && specId > 0;

	if (!isPersistedSpec) {
		handleDeleteMultiSpecOption(index);
		return;
	}

	if (deletingSpecIds.value.includes(specId)) {
		return;
	}

	deletingSpecIds.value = [...deletingSpecIds.value, specId];

	try {
		await deleteGoodsSpecificationApi(specId);

		if (Array.isArray(props.goodsData?.goods_skus_card)) {
			props.goodsData.goods_skus_card = props.goodsData.goods_skus_card.filter(
				(item) => Number(item?.id) !== specId,
			);
		}

		handleDeleteMultiSpecOption(index);
		ElMessage.success("规格项删除成功");
	} catch (error) {
		ElMessage.error(error?.message || "规格项删除失败");
	} finally {
		deletingSpecIds.value = deletingSpecIds.value.filter((id) => id !== specId);
	}
}

// 新增规格项：先创建后端规格卡片，再回填到左侧规格列表
async function handleAddGoodsSpecification() {
	const goodsId = Number(props.goodsData?.id || 0);
	if (!goodsId) {
		ElMessage.warning("未获取到当前商品ID");
		return;
	}

	addSpecSubmitting.value = true;

	try {
		const data = await addGoodsSpecificationApi({
			goods_id: goodsId,
			name: "规格名称",
			order: 50,
			type: 0,
		});

		// 规格源数据同步：写回当前商品的规格卡片数组，确保关闭后再次打开仍能正确回显
		if (!Array.isArray(props.goodsData.goods_skus_card)) {
			props.goodsData.goods_skus_card = [];
		}
		props.goodsData.goods_skus_card.push({
			...data,
			goods_skus_card_value: Array.isArray(data?.goods_skus_card_value) ? data.goods_skus_card_value : [],
		});

		handleAddMultiSpecOption({
			id: data?.id,
			name: data?.name || "",
			values: [],
		});

		ElMessage.success("规格项新增成功");
	} catch (error) {
		ElMessage.error(error?.message || "规格项新增失败");
	} finally {
		addSpecSubmitting.value = false;
	}
}

// 新增规格值：在输入框确认时先调用接口，成功后再同步本地值和当前商品源数据
async function handleAddGoodsSpecificationValue(option) {
	const specId = Number(option?.id || 0);
	const inputState = multiSpecInputState[option?.id];
	const value = String(inputState?.value || "").trim();

	if (!specId || !value) {
		handleConfirmMultiSpecValue(option);
		return;
	}

	if (addingSpecValueIds.value.includes(specId)) {
		return;
	}

	if (Array.isArray(option?.values) && option.values.includes(value)) {
		handleConfirmMultiSpecValue(option);
		return;
	}

	addingSpecValueIds.value = [...addingSpecValueIds.value, specId];

	try {
		const data = await addGoodsSpecificationValueApi({
			goods_skus_card_id: specId,
			name: value,
			value,
			order: 50,
		});

		handleConfirmMultiSpecValue(option);

		if (Array.isArray(props.goodsData?.goods_skus_card)) {
			const target = props.goodsData.goods_skus_card.find((item) => Number(item?.id) === specId);
			if (target) {
				if (!Array.isArray(target.goods_skus_card_value)) {
					target.goods_skus_card_value = [];
				}

				target.goods_skus_card_value.push({
					...data,
					value: data?.value || value,
				});
			}
		}

		ElMessage.success("规格值新增成功");
	} catch (error) {
		ElMessage.error(error?.message || "规格值新增失败");
	}
	finally {
		addingSpecValueIds.value = addingSpecValueIds.value.filter((id) => id !== specId);
	}
}

// 删除规格值：优先删除后端规格值记录，成功后再同步移除本地标签和源数据
async function handleDeleteGoodsSpecificationValue(option, value) {
	const specId = Number(option?.id || 0);
	if (!specId) {
		handleRemoveMultiSpecValue(option, value);
		return;
	}

	const targetSpec = Array.isArray(props.goodsData?.goods_skus_card)
		? props.goodsData.goods_skus_card.find((item) => Number(item?.id) === specId)
		: null;
	const targetValue = Array.isArray(targetSpec?.goods_skus_card_value)
		? targetSpec.goods_skus_card_value.find((item) => String(item?.value || item?.name || "") === String(value))
		: null;
	const valueId = Number(targetValue?.id || 0);

	if (!valueId) {
		handleRemoveMultiSpecValue(option, value);
		return;
	}

	if (deletingSpecValueIds.value.includes(valueId)) {
		return;
	}

	deletingSpecValueIds.value = [...deletingSpecValueIds.value, valueId];

	try {
		await deleteGoodsSpecificationValueApi(valueId);

		if (targetSpec && Array.isArray(targetSpec.goods_skus_card_value)) {
			targetSpec.goods_skus_card_value = targetSpec.goods_skus_card_value.filter(
				(item) => Number(item?.id) !== valueId,
			);
		}

		handleRemoveMultiSpecValue(option, value);
		ElMessage.success("规格值删除成功");
	} catch (error) {
		ElMessage.error(error?.message || "规格值删除失败");
	} finally {
		deletingSpecValueIds.value = deletingSpecValueIds.value.filter((id) => id !== valueId);
	}
}

// 规格回显：抽屉打开后根据当前商品初始化单规格或多规格数据
watch(
	() => [props.modelValue, props.goodsData],
	([visible, goodsData]) => {
		if (!visible) {
			return;
		}

		initializeGoodsSkuForm(goodsData || {});
	},
	{ immediate: true },
);
</script>

<template>
	<BaseDrawer v-model="drawerVisible" title="商品规格" size="1200px" destroy-on-close :before-close="handleBeforeClose">
		<el-form ref="goodsSkuFormRef" :model="goodsSkuForm" label-width="88px" class="goods-sku-form">
			<!-- 规格模式：切换单规格和多规格表单内容 -->
			<el-form-item label="商品规格">
				<el-radio-group v-model="goodsSkuForm.specType">
					<el-radio-button label="single">单规格</el-radio-button>
					<el-radio-button label="multiple">多规格</el-radio-button>
				</el-radio-group>
			</el-form-item>

			<!-- 单规格表单：录入单规格基础价格与物流属性 -->
			<template v-if="goodsSkuForm.specType === 'single'">
				<el-form-item label="市场价格">
					<el-input v-model="goodsSkuForm.marketPrice" placeholder="请输入市场价格" clearable>
						<template #append>元</template>
					</el-input>
				</el-form-item>

				<el-form-item label="销售价格">
					<el-input v-model="goodsSkuForm.sellPrice" placeholder="请输入销售价格" clearable>
						<template #append>元</template>
					</el-input>
				</el-form-item>

				<el-form-item label="成本价格">
					<el-input v-model="goodsSkuForm.costPrice" placeholder="请输入成本价格" clearable>
						<template #append>元</template>
					</el-input>
				</el-form-item>

				<el-form-item label="商品重量">
					<el-input v-model="goodsSkuForm.weight" placeholder="请输入商品重量" clearable>
						<template #append>公斤</template>
					</el-input>
				</el-form-item>

				<el-form-item label="商品体积">
					<el-input v-model="goodsSkuForm.volume" placeholder="请输入商品体积" clearable>
						<template #append>立方米</template>
					</el-input>
				</el-form-item>
			</template>

			<!-- 多规格区域：联动展示规格选项与规格设置 -->
			<div v-else class="goods-multi-spec">
				<Specificationxx
					v-model="multiSpecOptions"
					:input-state="multiSpecInputState"
					@select-spec="handleSelectPresetSpec"
					@update-name="handleUpdateGoodsSpecification"
					@move-up="handleMoveMultiSpecOptionUp"
					@move-down="handleMoveMultiSpecOptionDown"
					@delete-option="handleDeleteGoodsSpecification"
					@remove-value="handleDeleteGoodsSpecificationValue"
					@show-value-input="showMultiSpecValueInput"
					@confirm-value="handleAddGoodsSpecificationValue"
					@add-option="handleAddGoodsSpecification" />

				<Specificationss
					:rows="multiSpecRows"
					:headers="multiSpecTableHeaders"
					:setting-map="multiSpecSettingMap"
					:field-columns="multiSpecFieldColumns"
					@input-change="handleMultiSpecSettingInput" />
			</div>
		</el-form>

		<template #footer>
			<div class="goods-sku-drawer__footer">
				<el-button @click="handleCancel">取消</el-button>
				<el-button type="primary" :loading="addSpecSubmitting" @click="handleCancel">确定</el-button>
			</div>
		</template>
	</BaseDrawer>
</template>

<style lang="scss" scoped>
// 抽屉表单：统一规格抽屉的右侧留白
.goods-sku-form {
	padding-right: 12px;
}

// 多规格区块：控制规格选项与规格设置纵向间距
.goods-multi-spec {
	display: flex;
	flex-direction: column;
	gap: 16px;
}

// 抽屉底部：统一取消和确定按钮布局
.goods-sku-drawer__footer {
	display: flex;
	justify-content: flex-end;
	gap: 12px;
	width: 100%;
}
</style>

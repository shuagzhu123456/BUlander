<template>
	<el-upload
		v-model:file-list="uploadFileList"
		class="upload-dragger"
		:action="action"
		:headers="headers"
		:data="data"
		:name="name"
		:accept="accept"
		:limit="limit"
		:multiple="multiple"
		:drag="drag"
		:disabled="disabled"
		:auto-upload="autoUpload"
		:show-file-list="showFileList"
		:with-credentials="withCredentials"
		:list-type="listType"
		:before-upload="beforeUpload"
		:http-request="httpRequest"
		@change="handleChange"
		@remove="handleRemove"
		@preview="handlePreview"
		@success="handleSuccess"
		@error="handleError"
		@exceed="handleExceed">
		<!-- 上传内容区：用于展示拖拽图标和提示文案 -->
		<slot name="trigger">
			<el-icon class="upload-dragger__icon"><UploadFilled /></el-icon>
			<div class="upload-dragger__text">
				{{ title }}
				<em v-if="highlightText">{{ highlightText }}</em>
			</div>
			<div v-if="description" class="upload-dragger__description">{{ description }}</div>
		</slot>

		<!-- 提示区：用于展示文件格式、数量等说明 -->
		<template v-if="$slots.tip || tip" #tip>
			<slot name="tip">
				<div class="upload-dragger__tip">{{ tip }}</div>
			</slot>
		</template>
	</el-upload>
</template>

<script setup>
// 通用拖拽上传组件：负责封装 Element Plus 上传能力并对外暴露通用配置与事件
import { computed } from "vue";
import { UploadFilled } from "@element-plus/icons-vue";

const props = defineProps({
	fileList: {
		type: Array,
		default: () => [],
	},
	action: {
		type: String,
		default: "",
	},
	headers: {
		type: Object,
		default: () => ({}),
	},
	data: {
		type: Object,
		default: () => ({}),
	},
	name: {
		type: String,
		default: "file",
	},
	accept: {
		type: String,
		default: "",
	},
	limit: {
		type: Number,
		default: 0,
	},
	multiple: {
		type: Boolean,
		default: false,
	},
	drag: {
		type: Boolean,
		default: true,
	},
	disabled: {
		type: Boolean,
		default: false,
	},
	autoUpload: {
		type: Boolean,
		default: true,
	},
	showFileList: {
		type: Boolean,
		default: true,
	},
	withCredentials: {
		type: Boolean,
		default: false,
	},
	listType: {
		type: String,
		default: "text",
	},
	title: {
		type: String,
		default: "将文件拖到此处，或",
	},
	highlightText: {
		type: String,
		default: "点击上传",
	},
	description: {
		type: String,
		default: "",
	},
	tip: {
		type: String,
		default: "",
	},
	beforeUpload: {
		type: Function,
		default: undefined,
	},
	httpRequest: {
		type: Function,
		default: undefined,
	},
});

const emit = defineEmits(["update:fileList", "change", "remove", "preview", "success", "error", "exceed"]);

// 文件列表代理：优先支持 v-model:fileList 双向绑定
const uploadFileList = computed({
	get() {
		return props.fileList;
	},
	set(value) {
		emit("update:fileList", value);
	},
});

// 变更事件：同步文件列表并向外抛出上传变更
function handleChange(file, fileList) {
	uploadFileList.value = fileList;
	emit("change", file, fileList);
}

// 删除事件：同步文件列表并向外抛出删除结果
function handleRemove(file, fileList) {
	uploadFileList.value = fileList;
	emit("remove", file, fileList);
}

// 预览事件：向外抛出当前预览文件
function handlePreview(file) {
	emit("preview", file);
}

// 成功事件：同步文件列表并向外抛出上传成功结果
function handleSuccess(response, file, fileList) {
	uploadFileList.value = fileList;
	emit("success", response, file, fileList);
}

// 失败事件：向外抛出上传失败结果
function handleError(error, file, fileList) {
	emit("error", error, file, fileList);
}

// 超限事件：向外抛出文件超限信息
function handleExceed(files, fileList) {
	emit("exceed", files, fileList);
}
</script>

<style lang="scss" scoped>
.upload-dragger {
	width: 100%;
}

.upload-dragger__icon {
	margin-bottom: 12px;
	font-size: 48px;
	color: #409eff;
}

.upload-dragger__text {
	font-size: 14px;
	color: #606266;

	em {
		margin-left: 4px;
		font-style: normal;
		color: #409eff;
	}
}

.upload-dragger__description,
.upload-dragger__tip {
	margin-top: 8px;
	font-size: 12px;
	line-height: 1.6;
	color: #909399;
}

:deep(.el-upload),
:deep(.el-upload-dragger) {
	width: 100%;
}
</style>

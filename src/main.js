// 应用入口：负责注册路由、状态管理、组件库和全局指令
import { createApp } from 'vue'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import App from './App.vue'
import router from './router'
import pinia from './store'
import permissionDirective from './directives/permission'
import './styles/index.scss'

const app = createApp(App)

app.use(pinia)
app.use(router)
app.use(ElementPlus)
app.directive('permission', permissionDirective)
app.mount('#app')

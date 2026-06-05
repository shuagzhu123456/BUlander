// 请求工具：负责 axios 实例、鉴权注入和统一响应处理
import axios from 'axios'
import { ElMessage } from 'element-plus'
import { clearAuthStorage, getToken } from './auth'

const request = axios.create({
  // 接口基础地址：开发环境默认走本地代理，避免浏览器直接跨域访问后端
  baseURL: import.meta.env.VITE_APP_BASE_API || '/admin',
  timeout: 10000
})

request.interceptors.request.use(
  (config) => {
    const token = getToken()

    if (token) {
      // 该后端使用自定义 token 请求头，不使用 Bearer 鉴权格式
      config.headers.token = token
    }

    return config
  },
  (error) => Promise.reject(error)
)

request.interceptors.response.use(
  (response) => {
    const payload = response.data || {}
    const { code, message, msg, data } = payload

    if (typeof code === 'number') {
      if (code !== 200) {
        ElMessage.error(message || '请求失败')

        if (code === 401) {
          clearAuthStorage()
        }

        return Promise.reject(new Error(message || '请求失败'))
      }

      return data
    }

    if (msg && msg !== 'ok') {
      ElMessage.error(msg || '请求失败')
      return Promise.reject(new Error(msg || '请求失败'))
    }

    return data
  },
  (error) => {
    const errorMessage = error.message === 'Network Error'
      ? '网络异常，请检查本地代理或后端服务'
      : (error.message || '请求异常，请稍后重试')

    ElMessage.error(errorMessage)
    return Promise.reject(error)
  }
)

export default request

import axios from 'axios'
import { messageHolder } from '../utils/messageHolder'

// 拦截器中的 message 代理：优先用 holder（持有 App 内 message 实例），降级到 console
const safeMessage = {
  error: (msg) => {
    if (messageHolder.message) messageHolder.message.error(msg)
    else console.error('[API]', msg)
  },
  success: (msg) => {
    if (messageHolder.message) messageHolder.message.success(msg)
    else console.log('[API]', msg)
  },
  warning: (msg) => {
    if (messageHolder.message) messageHolder.message.warning(msg)
    else console.warn('[API]', msg)
  },
  info: (msg) => {
    if (messageHolder.message) messageHolder.message.info(msg)
    else console.info('[API]', msg)
  },
  loading: (msg) => {
    if (messageHolder.message) return messageHolder.message.loading(msg, 0)
    return () => {}
  },
}

const safeModal = {
  confirm: (opts) => {
    if (messageHolder.modal) messageHolder.modal.confirm(opts)
    else if (window.confirm(opts.title || '确认操作？')) opts.onOk?.()
  },
}

const api = axios.create({
  baseURL: '/api',
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
})

// ============ 请求拦截器 ============
api.interceptors.request.use(
  (config) => {
    return config
  },
  (error) => Promise.reject(error)
)

// ============ 响应拦截器 ============
api.interceptors.response.use(
  (response) => {
    const data = response.data
    if (data && typeof data === 'object' && 'code' in data && 'message' in data) {
      if (data.code !== 0) {
        safeMessage.error(data.message || '请求失败')
        return Promise.reject(new Error(data.message || '请求失败'))
      }
      return { ...response, data: data.data }
    }
    return response
  },
  (error) => {
    const { response } = error
    let errMsg = '网络异常，请稍后重试'

    if (response) {
      const { status, data } = response
      if (data && data.message) {
        errMsg = data.message
      } else {
        switch (status) {
          case 400: errMsg = '请求参数错误'; break
          case 401: errMsg = '未授权，请重新登录'; break
          case 403: errMsg = '拒绝访问'; break
          case 404: errMsg = '资源不存在'; break
          case 422: errMsg = '参数校验失败'; break
          case 500: errMsg = '服务器内部错误'; break
          case 502: errMsg = '网关错误'; break
          case 503: errMsg = '服务不可用'; break
          case 504: errMsg = '网关超时'; break
          default: errMsg = `请求失败 (${status})`
        }
      }

      if (status === 401) {
        safeModal.confirm({
          title: '登录已过期',
          content: '是否重新登录？',
          onOk: () => {
            window.location.href = '/login'
          },
        })
      } else {
        safeMessage.error(errMsg)
      }
    } else if (error.code === 'ECONNABORTED') {
      errMsg = '请求超时，请稍后重试'
      safeMessage.error(errMsg)
    } else if (!navigator.onLine) {
      errMsg = '网络已断开'
      safeMessage.error(errMsg)
    } else {
      safeMessage.error(errMsg)
    }

    return Promise.reject(error)
  }
)

// ============ 业务 API ============

// ── Dashboard ──
export const getDashboardStats = () => api.get('/dashboard/stats')
export const getLogTrend = (days = 7) => api.get('/logs/trend', { params: { days } })
export const getLogStats = () => api.get('/logs/stats')

// ── Bots ──
export const getBots = (params = {}) => api.get('/bots/', { params })
export const getBot = (id) => api.get(`/bots/${id}`)
export const createBot = (payload) => api.post('/bots/', payload)
export const updateBot = (id, payload) => api.put(`/bots/${id}`, payload)
export const deleteBot = (id) => api.delete(`/bots/${id}`)
export const toggleBot = (id) => api.post(`/bots/${id}/toggle`)
export const runBotNow = (id) => api.post(`/bots/${id}/run`)
export const duplicateBot = (id) => api.post(`/bots/${id}/duplicate`)
export const batchToggleBots = (ids, active) => api.post('/bots/batch/toggle', { ids, active })
export const batchDeleteBots = (ids) => api.post('/bots/batch/delete', { ids })

// ── DataSources ──
export const getDataSources = () => api.get('/datasources/')
export const createDataSource = (payload) => api.post('/datasources/', payload)
export const updateDataSource = (id, payload) => api.put(`/datasources/${id}`, payload)
export const deleteDataSource = (id) => api.delete(`/datasources/${id}`)
export const testDataSource = (id) => api.post(`/datasources/${id}/test`)

// ── Templates ──
export const getTemplates = () => api.get('/templates/')
export const createTemplate = (payload) => api.post('/templates/', payload)
export const updateTemplate = (id, payload) => api.put(`/templates/${id}`, payload)
export const deleteTemplate = (id) => api.delete(`/templates/${id}`)
export const previewTemplate = (payload) => api.post('/templates/preview', payload)

// ── Logs ──
export const getLogs = (params = {}) => api.get('/logs/', { params })
export const getLogDetail = (id) => api.get(`/logs/${id}`)
export const getBotTimeline = (botId) => api.get(`/logs/timeline/${botId}`)

// ── Mask Rules ──
export const getMaskRules = () => api.get('/mask/rules')
export const createMaskRule = (payload) => api.post('/mask/rules', payload)
export const deleteMaskRule = (id) => api.delete(`/mask/rules/${id}`)
export const testMaskRule = (payload) => api.post('/mask/test', payload)
export const getMaskPolicies = () => api.get('/mask/policies')

// ── Notifications ──
export const sendTestNotification = (payload) => api.post('/notifications/test', payload)

// ── Bitable (后台数据) ──
export const getBitableTables = () => api.get('/bitable/tables')
export const getBitableTable = (id) => api.get(`/bitable/tables/${id}`)
export const createBitableTable = (payload) => api.post('/bitable/tables', payload)
export const updateBitableTable = (id, payload) => api.put(`/bitable/tables/${id}`, payload)
export const deleteBitableTable = (id) => api.delete(`/bitable/tables/${id}`)
export const getBitableFields = (tableId) => api.get(`/bitable/tables/${tableId}/fields`)
export const createBitableField = (tableId, payload) => api.post(`/bitable/tables/${tableId}/fields`, payload)
export const deleteBitableField = (id) => api.delete(`/bitable/fields/${id}`)
export const getFieldMappings = (params = {}) => api.get('/bitable/mappings', { params })
export const createFieldMapping = (payload) => api.post('/bitable/mappings', payload)
export const deleteFieldMapping = (id) => api.delete(`/bitable/mappings/${id}`)
export const batchCreateMappings = (payload) => api.post('/bitable/mappings/batch', payload)
export const getModuleFieldOverview = (moduleCode) => api.get(`/bitable/modules/${moduleCode}/overview`)

export default api


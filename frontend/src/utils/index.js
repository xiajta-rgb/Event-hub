/**
 * 通用工具函数库
 */
import dayjs from 'dayjs'
import relativeTime from 'dayjs/plugin/relativeTime'
import 'dayjs/locale/zh-cn'
import { BOT_STATUS, LOG_STATUS, LOG_LEVEL, MODULE_INFO, MASK_POLICIES, MODULE_POLICY_BINDING, NOTICE_PRIORITY, CONDITION_OPERATORS } from '../constants'

dayjs.extend(relativeTime)
dayjs.locale('zh-cn')

// ============ 时间格式化 ============

/** 标准日期时间格式 */
export const fmtDateTime = (v, fmt = 'YYYY-MM-DD HH:mm:ss') => {
  if (!v) return '-'
  return dayjs(v).format(fmt)
}

// 别名 - 兼容组件中使用 formatDateTime
export const formatDateTime = fmtDateTime

/** 获取状态颜色（用于Tag） */
export const getStatusColor = (status) => {
  const map = {
    success: 'green',
    failed: 'red',
    error: 'red',
    partial: 'orange',
    running: 'blue',
    active: 'green',
    paused: 'default',
    pending: 'default',
  }
  return map[status] || 'default'
}

/** 仅日期 */
export const fmtDate = (v) => fmtDateTime(v, 'YYYY-MM-DD')

/** 相对时间（如"3小时前"） */
export const fmtFromNow = (v) => {
  if (!v) return '-'
  return dayjs(v).fromNow()
}

/** 耗时格式化（ms → 友好显示） */
export const fmtDuration = (ms) => {
  if (ms == null) return '-'
  if (ms < 1000) return `${Math.round(ms)}ms`
  if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`
  return `${(ms / 60000).toFixed(1)}min`
}

// ============ 业务映射 ============

/** 获取Bot状态信息 */
export const getBotStatusInfo = (status, isActive) => {
  if (status === 'error') return BOT_STATUS.error
  if (isActive) return BOT_STATUS.active
  return BOT_STATUS.paused
}

/** 获取模块信息 */
export const getModuleInfo = (code) => MODULE_INFO[code] || { name: '未分类', icon: 'inbox', color: '#86909C' }

/** 获取脱敏策略 */
export const getMaskPolicy = (code) => MASK_POLICIES[code] || MASK_POLICIES.operation_safe

/** 根据模块获取绑定策略 */
export const getPolicyByModule = (moduleCode) => {
  const policyCode = MODULE_POLICY_BINDING[moduleCode] || 'operation_safe'
  return { code: policyCode, ...getMaskPolicy(policyCode) }
}

/** 获取日志状态信息 */
export const getLogStatusInfo = (status) => LOG_STATUS[status] || { label: status, color: 'default' }

/** 获取日志级别信息 */
export const getLogLevelInfo = (level) => LOG_LEVEL[level] || { label: level, color: 'default' }

/** 获取通知优先级 */
export const getPriorityInfo = (priority) => NOTICE_PRIORITY[priority] || NOTICE_PRIORITY.normal

/** 获取条件操作符信息 */
export const getOperatorInfo = (op) => CONDITION_OPERATORS[op] || { label: op, symbol: op }

// ============ 数据处理 ============

/** 计算成功率 */
export const calcSuccessRate = (success, total) => {
  if (!total) return 100
  return Math.round((success / total) * 1000) / 10
}

/** 安全获取列表长度 */
export const safeLen = (arr) => (Array.isArray(arr) ? arr.length : 0)

/** 安全JSON解析 */
export const safeJsonParse = (str, fallback = null) => {
  if (!str) return fallback
  if (typeof str !== 'string') return str
  try {
    return JSON.parse(str)
  } catch {
    return fallback
  }
}

/** 防抖 */
export const debounce = (fn, wait = 300) => {
  let timer
  return (...args) => {
    clearTimeout(timer)
    timer = setTimeout(() => fn(...args), wait)
  }
}

/** 节流 */
export const throttle = (fn, wait = 300) => {
  let last = 0
  return (...args) => {
    const now = Date.now()
    if (now - last >= wait) {
      last = now
      fn(...args)
    }
  }
}

/** 复制文本到剪贴板 */
export const copyToClipboard = async (text) => {
  try {
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(text)
      return true
    }
    // 兜底
    const ta = document.createElement('textarea')
    ta.value = text
    document.body.appendChild(ta)
    ta.select()
    document.execCommand('copy')
    document.body.removeChild(ta)
    return true
  } catch {
    return false
  }
}

/** 下载文本文件 */
export const downloadText = (filename, text, mime = 'text/plain') => {
  const blob = new Blob([text], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

/** 截断字符串 */
export const truncate = (str, len = 30) => {
  if (!str) return ''
  return str.length > len ? str.slice(0, len) + '...' : str
}

/** 生成随机ID */
export const genId = (prefix = 'id') => `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`

// ============ 颜色工具 ============

/** 根据值获取状态色（用于成功率等指标） */
export const getHealthColor = (rate) => {
  if (rate >= 95) return '#10B981'
  if (rate >= 80) return '#F5A623'
  return '#EF4444'
}

/** hex 转 rgba */
export const hexToRgba = (hex, alpha = 1) => {
  if (!hex) return `rgba(94,106,210,${alpha})`
  const h = hex.replace('#', '')
  const r = parseInt(h.substring(0, 2), 16)
  const g = parseInt(h.substring(2, 4), 16)
  const b = parseInt(h.substring(4, 6), 16)
  return `rgba(${r},${g},${b},${alpha})`
}

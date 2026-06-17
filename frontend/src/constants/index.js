/**
 * 全局常量定义 - 集中管理避免散落
 */

// 业务模块映射（与后端 platform modules 保持一致）
export const MODULE_INFO = {
  production_progress: { name: '生产进度', icon: 'bar-chart', color: '#5E6AD2' },
  product_plan: { name: '货盘研发规划', icon: 'rise', color: '#0DA694' },
  product_performance: { name: '产品表现分析', icon: 'fund', color: '#F5A623' },
  style_detail: { name: '款式表现明细', icon: 'skin', color: '#FF6B6B' },
  standard_bom: { name: '标准BOM管理', icon: 'file-text', color: '#9B59B6' },
  fabric_bom: { name: '面料BOM管理', icon: 'scissor', color: '#E67E22' },
  operation_launch: { name: '运营上架通知', icon: 'rocket', color: '#3498DB' },
  material_notice: { name: '面辅料通知', icon: 'inbox', color: '#27AE60' },
}

// 脱敏策略
export const MASK_POLICIES = {
  strict_customer_privacy: { name: '严格客户隐私', desc: '手机号/邮箱/姓名脱敏', color: '#EF4444' },
  supplier_protection: { name: '供应商保护', desc: '供应商/成本价隐藏', color: '#F5A623' },
  operation_safe: { name: '运营安全', desc: '成本价隐藏', color: '#5E6AD2' },
  internal_only: { name: '内部数据', desc: '不脱敏，全透传', color: '#10B981' },
}

// 模块-策略绑定关系
export const MODULE_POLICY_BINDING = {
  production_progress: 'supplier_protection',
  product_plan: 'internal_only',
  product_performance: 'operation_safe',
  style_detail: 'operation_safe',
  standard_bom: 'supplier_protection',
  fabric_bom: 'supplier_protection',
  operation_launch: 'operation_safe',
  material_notice: 'supplier_protection',
}

// Bot 状态
export const BOT_STATUS = {
  active: { label: '运行中', color: 'success', dotClass: 'status-active' },
  paused: { label: '已暂停', color: 'default', dotClass: 'status-paused' },
  error: { label: '异常', color: 'error', dotClass: 'status-error' },
}

// 调度类型
export const SCHEDULE_TYPE = {
  cron: { label: 'Cron', desc: 'Cron表达式定时' },
  interval: { label: '间隔', desc: '固定间隔触发' },
  once: { label: '单次', desc: '手动触发' },
}

// 输出方式
export const OUTPUT_TYPE = {
  feishu_cli: { label: '飞书CLI', desc: '通过CLI推送（推荐）' },
  feishu_webhook: { label: 'Webhook', desc: '群机器人Webhook' },
}

// 日志状态
export const LOG_STATUS = {
  success: { label: '成功', color: 'success' },
  failed: { label: '失败', color: 'error' },
  running: { label: '运行中', color: 'processing' },
  partial: { label: '部分成功', color: 'warning' },
  timeout: { label: '超时', color: 'error' },
}

// 日志级别
export const LOG_LEVEL = {
  info: { label: 'Info', color: 'default' },
  warning: { label: 'Warning', color: 'warning' },
  error: { label: 'Error', color: 'error' },
}

// 通知优先级
export const NOTICE_PRIORITY = {
  urgent: { label: '紧急', color: 'red', value: 4 },
  high: { label: '高', color: 'orange', value: 3 },
  normal: { label: '普通', color: 'blue', value: 2 },
  low: { label: '低', color: 'default', value: 1 },
}

// 触发条件操作符
export const CONDITION_OPERATORS = {
  gt: { label: '大于', symbol: '>' },
  gte: { label: '大于等于', symbol: '≥' },
  lt: { label: '小于', symbol: '<' },
  lte: { label: '小于等于', symbol: '≤' },
  eq: { label: '等于', symbol: '=' },
  neq: { label: '不等于', symbol: '≠' },
  contains: { label: '包含', symbol: '⊃' },
  not_empty: { label: '非空', symbol: '∃' },
}

// 多维表格字段类型
export const FIELD_TYPE_MAP = {
  text: { label: '文本', color: 'blue' },
  number: { label: '数字', color: 'green' },
  date: { label: '日期', color: 'orange' },
  select: { label: '单选', color: 'purple' },
  multi_select: { label: '多选', color: 'purple' },
  link: { label: '关联', color: 'cyan' },
  lookup: { label: '引用', color: 'cyan' },
  formula: { label: '公式', color: 'gold' },
  checkbox: { label: '复选框', color: 'lime' },
  phone: { label: '电话', color: 'geekblue' },
  email: { label: '邮箱', color: 'geekblue' },
  url: { label: '链接', color: 'blue' },
  currency: { label: '货币', color: 'green' },
  percent: { label: '百分比', color: 'green' },
}

// 字段映射转换规则
export const TRANSFORM_RULE_MAP = {
  direct: '直接映射',
  format: '格式转换',
  lookup: '查找引用',
  compute: '计算派生',
}

// 消息模板类型
export const TEMPLATE_TYPE = {
  interactive: { label: '卡片消息', color: 'blue' },
  text: { label: '文本消息', color: 'default' },
  rich_text: { label: '富文本', color: 'purple' },
}

// 通用分页配置
export const PAGINATION = {
  defaultPageSize: 15,
  pageSizeOptions: [10, 15, 20, 50, 100],
}

// 路由路径
export const ROUTES = {
  DASHBOARD: '/dashboard',
  BOTS: '/bots',
  BOT_DETAIL: (id) => `/bots/${id}`,
  DATASOURCES: '/datasources',
  BITABLE: '/bitable',
  TEMPLATES: '/templates',
  MASK_POLICIES: '/mask-policies',
  LOGS: '/logs',
}
